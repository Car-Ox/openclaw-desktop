import { readFile, writeFile, readdir, stat, mkdir, rm, rename } from 'fs/promises'
import { join, basename, resolve, normalize } from 'path'
import { createReadStream } from 'fs'
import { createInterface } from 'readline'

const HOME = process.env.USERPROFILE || process.env.HOME || ''
const OPENCLAW_DIR = join(HOME, '.openclaw')
const WORKSPACE_DIR = join(OPENCLAW_DIR, 'workspace')
const SESSIONS_DIR = join(OPENCLAW_DIR, 'agents', 'main', 'sessions')
const CONFIG_PATH = join(OPENCLAW_DIR, 'openclaw.json')

export interface SessionMeta {
  id: string
  title: string
  createdAt: string
  updatedAt: string
  channel?: string
  model?: string
  messageCount?: number
}

export interface WorkspaceFile {
  name: string
  path: string
  size: number
  isDirectory: boolean
  children?: WorkspaceFile[]
}

// ── Device Identity ─────────────────────────────────────

export interface DeviceIdentity {
  deviceId: string
  publicKeyPem: string
  privateKeyPem: string
}

export interface DeviceAuth {
  deviceId: string
  tokens: Record<string, { token: string; role: string; scopes: string[] }>
}

export async function loadDeviceIdentity(): Promise<DeviceIdentity | null> {
  try {
    const raw = await readFile(join(OPENCLAW_DIR, 'identity', 'device.json'), 'utf-8')
    return JSON.parse(raw)
  } catch {
    return null
  }
}

export async function loadDeviceAuth(): Promise<DeviceAuth | null> {
  try {
    const raw = await readFile(join(OPENCLAW_DIR, 'identity', 'device-auth.json'), 'utf-8')
    return JSON.parse(raw)
  } catch {
    return null
  }
}

// ── Config ──────────────────────────────────────────────

export async function readConfig(): Promise<Record<string, unknown> | null> {
  try {
    const data = await readFile(CONFIG_PATH, 'utf-8')
    return JSON.parse(data)
  } catch {
    return null
  }
}

export async function saveConfig(config: Record<string, unknown>): Promise<boolean> {
  try {
    await writeFile(CONFIG_PATH, JSON.stringify(config, null, 2), 'utf-8')
    return true
  } catch {
    return false
  }
}

// ── Sessions ────────────────────────────────────────────

interface SessionsIndex {
  [routeKey: string]: {
    sessionId: string
    updatedAt: number
    sessionStartedAt?: number
    lastChannel?: string
    lastTo?: string
    chatType?: string
    sessionFile?: string
    route?: { channel?: string; target?: { to?: string } }
    deliveryContext?: { channel?: string; to?: string }
    systemSent?: boolean
    compactionCount?: number
  }
}

const SESSIONS_INDEX_PATH = join(SESSIONS_DIR, 'sessions.json')

function epochToISO(epoch: number): string {
  // sessions.json uses milliseconds since epoch
  return new Date(epoch).toISOString()
}

async function readSessionsIndex(): Promise<SessionsIndex> {
  try {
    const raw = await readFile(SESSIONS_INDEX_PATH, 'utf-8')
    return JSON.parse(raw)
  } catch {
    return {}
  }
}

async function writeSessionsIndex(index: SessionsIndex): Promise<void> {
  // Atomic write: write to temp file first, then rename to avoid corruption on crash
  const tmpPath = SESSIONS_INDEX_PATH + '.tmp'
  await writeFile(tmpPath, JSON.stringify(index, null, 2), 'utf-8')
  await rename(tmpPath, SESSIONS_INDEX_PATH)
}

function deriveTitle(entry: SessionsIndex[string]): string {
  const to = entry.lastTo || entry.deliveryContext?.to || ''
  const channel = entry.lastChannel || entry.deliveryContext?.channel || ''
  const chatType = entry.chatType || ''

  // Remove provider prefix for display
  const target = to.replace(/^(user|chat|channel):/i, '')
  if (channel && target) return `${channel} · ${target}`
  if (target) return target
  return entry.sessionId.slice(0, 8)
}

export async function listSessions(): Promise<SessionMeta[]> {
  const index = await readSessionsIndex()
  const sessions: SessionMeta[] = []

  for (const [, entry] of Object.entries(index)) {
    if (!entry.sessionId) continue

    // Count messages from the JSONL file if it exists
    let messageCount = 0
    const sessionFile = entry.sessionFile || join(SESSIONS_DIR, `${entry.sessionId}.jsonl`)

    try {
      const transcriptRaw = await readFile(sessionFile, 'utf-8')
      const lines = transcriptRaw.split('\n')
      for (const line of lines) {
        const trimmed = line.trim()
        if (!trimmed) continue
        try {
          const parsed = JSON.parse(trimmed)
          if (parsed.type === 'message') messageCount++
        } catch { /* skip malformed */ }
      }
    } catch { /* file missing */ }

    sessions.push({
      id: entry.sessionId,
      title: deriveTitle(entry),
      createdAt: epochToISO(entry.sessionStartedAt || entry.updatedAt),
      updatedAt: epochToISO(entry.updatedAt),
      channel: entry.lastChannel || entry.deliveryContext?.channel,
      messageCount
    })
  }

  // Sort by updatedAt descending
  return sessions.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
}

function extractContentBlocks(msg: Record<string, unknown>): {
  textContent: string
  toolCalls: Record<string, unknown>[]
  thinking: string
} {
  const content = msg?.content
  if (!content) return { textContent: '', toolCalls: [], thinking: '' }

  // Content is a string (user messages)
  if (typeof content === 'string') {
    return { textContent: content, toolCalls: [], thinking: '' }
  }

  // Content is an array of blocks (assistant messages)
  if (Array.isArray(content)) {
    let textContent = ''
    const toolCalls: Record<string, unknown>[] = []
    let thinking = ''

    for (const block of content) {
      if (typeof block !== 'object' || !block) continue
      const b = block as Record<string, unknown>
      switch (b.type) {
        case 'text':
          textContent += (textContent ? '\n' : '') + (b.text || '')
          break
        case 'toolCall':
          toolCalls.push({
            id: b.id,
            name: b.name,
            params: b.arguments  // JSONL uses "arguments", UI expects "params"
          })
          break
        case 'thinking':
          thinking += (thinking ? '\n' : '') + (b.thinking || '')
          break
      }
    }
    return { textContent, toolCalls, thinking }
  }

  return { textContent: '', toolCalls: [], thinking: '' }
}

function transformJsonlLine(line: Record<string, unknown>, idx: number): Record<string, unknown> {
  switch (line.type) {
    case 'message': {
      const msg = line.message as Record<string, unknown> | undefined
      const role = msg?.role || 'user'

      if (role === 'toolResult') {
        return {
          id: line.id || `toolresult-${idx}`,
          role: 'tool',
          content: extractContentBlocks(msg ?? {}).textContent,
          toolCallId: msg?.toolCallId,
          toolName: msg?.toolName,
          isError: msg?.isError || ((msg as Record<string, unknown>)?.details as Record<string, unknown>)?.isError,
          timestamp: line.timestamp || ''
        }
      }

      const { textContent, toolCalls, thinking } = extractContentBlocks(msg!)
      return {
        id: line.id || `msg-${idx}`,
        role,
        content: textContent,
        toolCalls: toolCalls.length > 0 ? toolCalls : undefined,
        thinking: thinking || undefined,
        timestamp: line.timestamp || '',
        parentId: line.parentId,
        usage: msg?.usage
      }
    }
    case 'model_change':
      return {
        id: line.id || `model-${idx}`,
        type: 'model_change',
        provider: line.provider,
        modelId: line.modelId,
        timestamp: line.timestamp || ''
      }
    case 'thinking_level_change':
      return {
        id: line.id || `think-${idx}`,
        type: 'thinking_level_change',
        thinkingLevel: line.thinkingLevel,
        timestamp: line.timestamp || ''
      }
    case 'session':
      return {
        id: line.id || `session-${idx}`,
        type: 'session',
        version: line.version,
        cwd: line.cwd,
        timestamp: line.timestamp || ''
      }
    case 'custom':
      return {
        id: line.id || `custom-${idx}`,
        type: 'custom',
        customType: line.customType,
        data: line.data,
        timestamp: line.timestamp || ''
      }
    default:
      return {
        id: line.id || `unknown-${idx}`,
        type: line.type || 'unknown',
        timestamp: line.timestamp || '',
        ...line
      }
  }
}

export async function loadSession(sessionId: string) {
  const transcriptPath = join(SESSIONS_DIR, `${sessionId}.jsonl`)
  const messages: Record<string, unknown>[] = []

  try {
    const rl = createInterface({
      input: createReadStream(transcriptPath, 'utf-8'),
      crlfDelay: Infinity
    })

    let idx = 0
    for await (const line of rl) {
      const trimmed = line.trim()
      if (!trimmed) continue
      try {
        const parsed = JSON.parse(trimmed)
        messages.push(transformJsonlLine(parsed, idx++))
      } catch {
        // skip malformed lines
      }
    }
  } catch {
    // session file doesn't exist yet
  }

  return messages
}

// Simple in-memory mutex to serialize index read/write operations
// and prevent race conditions in create/delete/rename operations
let indexLock: Promise<void> = Promise.resolve()
function withIndexLock<T>(fn: () => Promise<T>): Promise<T> {
  const result = indexLock.then(fn)
  indexLock = result.then(() => {}).catch(() => {})
  return result
}

export async function createSession(): Promise<SessionMeta> {
  const id = crypto.randomUUID()
  const now = Date.now()
  const sessionFile = join(SESSIONS_DIR, `${id}.jsonl`)

  // Create empty transcript file
  await writeFile(sessionFile, '', 'utf-8')

  // Add initial session event
  const sessionEvent = JSON.stringify({
    type: 'session',
    version: 3,
    id,
    timestamp: new Date().toISOString(),
    cwd: WORKSPACE_DIR
  }) + '\n'
  await writeFile(sessionFile, sessionEvent, 'utf-8')

  // Add to sessions index (with lock to prevent concurrent modification)
  await withIndexLock(async () => {
    const index = await readSessionsIndex()
    index[`agent:main:desktop:${id}`] = {
      sessionId: id,
      updatedAt: now,
      sessionStartedAt: now,
      lastChannel: 'desktop',
      chatType: 'direct',
      sessionFile
    }
    await writeSessionsIndex(index)
  })

  return {
    id,
    title: 'New Session',
    createdAt: new Date(now).toISOString(),
    updatedAt: new Date(now).toISOString(),
    messageCount: 0,
    channel: 'desktop'
  }
}

export async function deleteSession(sessionId: string): Promise<boolean> {
  try {
    // Remove from sessions index (with lock)
    await withIndexLock(async () => {
      const index = await readSessionsIndex()
      let found = false
      for (const [key, entry] of Object.entries(index)) {
        if (entry.sessionId === sessionId) {
          delete index[key]
          found = true
        }
      }
      if (found) {
        await writeSessionsIndex(index)
      }
    })

    // Delete session files (may throw if some don't exist)
    const base = join(SESSIONS_DIR, sessionId)
    for (const ext of ['.jsonl', '.trajectory.jsonl', '.trajectory-path.json']) {
      try { await rm(base + ext, { force: true }) } catch { /* ignore */ }
    }

    // Also delete .jsonl.reset.* backup files
    try {
      const entries = await readdir(SESSIONS_DIR)
      for (const entry of entries) {
        if (entry.startsWith(sessionId)) {
          await rm(join(SESSIONS_DIR, entry), { force: true })
        }
      }
    } catch { /* ignore */ }

    return true
  } catch {
    return false
  }
}

export async function renameSession(sessionId: string, _title: string): Promise<boolean> {
  // OpenClaw sessions don't have a title field — we store metadata in sessions.json
  // For now, update the display name by modifying the route key's label
  try {
    await withIndexLock(async () => {
      const index = await readSessionsIndex()
      for (const [key, entry] of Object.entries(index)) {
        if (entry.sessionId === sessionId) {
          // Store a custom title as metadata
          ;(entry as Record<string, unknown>)._displayTitle = _title
          entry.updatedAt = Date.now()
          await writeSessionsIndex(index)
          return
        }
      }
    })
    return true
  } catch {
    return false
  }
}

// ── Workspace ───────────────────────────────────────────

export async function listWorkspace(dir: string = WORKSPACE_DIR, depth = 0): Promise<WorkspaceFile[]> {
  if (depth > 4) return []

  try {
    const entries = await readdir(dir, { withFileTypes: true })
    const files: WorkspaceFile[] = []

    for (const entry of entries) {
      if (entry.name.startsWith('.')) continue
      const fullPath = join(dir, entry.name)
      try {
        const s = await stat(fullPath)
        const file: WorkspaceFile = {
          name: entry.name,
          path: fullPath,
          size: s.size,
          isDirectory: entry.isDirectory()
        }
        if (entry.isDirectory() && depth < 3) {
          file.children = await listWorkspace(fullPath, depth + 1)
        }
        files.push(file)
      } catch {
        // skip inaccessible files
      }
    }

    return files.sort((a, b) => {
      if (a.isDirectory !== b.isDirectory) return a.isDirectory ? -1 : 1
      return a.name.localeCompare(b.name)
    })
  } catch {
    return []
  }
}

export async function readWorkspaceFile(filePath: string): Promise<string | null> {
  try {
    // Resolve and normalize to prevent path traversal
    const workspace = normalize(WORKSPACE_DIR)
    const resolved = normalize(resolve(filePath))
    // On Windows, paths are case-insensitive — normalize to lowercase for comparison
    if (process.platform === 'win32') {
      if (!resolved.toLowerCase().startsWith(workspace.toLowerCase())) {
        return null
      }
    } else {
      if (!resolved.startsWith(workspace)) {
        return null
      }
    }
    return await readFile(filePath, 'utf-8')
  } catch {
    return null
  }
}
