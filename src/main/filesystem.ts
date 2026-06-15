import { readFile, writeFile, readdir, stat, mkdir, rm, rename } from 'fs/promises'
import { join, basename, resolve, normalize } from 'path'
import { createReadStream } from 'fs'
import { createInterface } from 'readline'
import type { JsonlLine, ChatMessage, ToolCallBlock } from '../shared/message-types'
import {
  isJsonlMessageLine,
  isJsonlModelChangeLine,
  isJsonlThinkingChangeLine,
  isJsonlSessionLine,
  isJsonlCustomLine
} from '../shared/message-types'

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
    messageCount?: number
    _displayTitle?: string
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
  // Check custom display title first (set by renameSession)
  const customTitle = (entry as Record<string, unknown>)._displayTitle
  if (typeof customTitle === 'string' && customTitle.trim()) return customTitle.trim()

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

    // Use cached messageCount when available (avoid N+1 file reads)
    let messageCount = entry.messageCount ?? -1

    if (messageCount < 0) {
      // Fallback: count from JSONL file (legacy entries without cached count)
      const sessionFile = entry.sessionFile || join(SESSIONS_DIR, `${entry.sessionId}.jsonl`)
      messageCount = 0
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
    }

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

function transformJsonlLine(line: JsonlLine, idx: number): ChatMessage {
  if (isJsonlMessageLine(line)) {
    const msg = line.message
    const role = msg?.role || 'user'

    if (role === 'toolResult') {
      return {
        id: line.id || `toolresult-${idx}`,
        role: 'tool',
        content: extractContentBlocks(msg ?? {}).textContent,
        toolCallId: msg?.toolCallId,
        toolName: msg?.toolName,
        isError: msg?.isError || false,
        timestamp: line.timestamp || ''
      }
    }

    const { textContent, toolCalls, thinking } = extractContentBlocks(msg ?? {})
    return {
      id: line.id || `msg-${idx}`,
      role: role as ChatMessage['role'],
      content: textContent,
      toolCalls: toolCalls.length > 0 ? toolCalls as unknown as ToolCallBlock[] : undefined,
      thinking: thinking || undefined,
      timestamp: line.timestamp || '',
      usage: msg?.usage ? { input: msg.usage.inputTokens, output: msg.usage.outputTokens } : undefined
    }
  }

  if (isJsonlModelChangeLine(line)) {
    return {
      id: line.id || `model-${idx}`,
      role: 'system',
      content: '',
      timestamp: line.timestamp || '',
      modelChange: { from: '', to: line.modelId || '' }
    }
  }

  if (isJsonlThinkingChangeLine(line)) {
    return {
      id: line.id || `think-${idx}`,
      role: 'system',
      content: `Thinking level: ${line.thinkingLevel}`,
      timestamp: line.timestamp || ''
    }
  }

  if (isJsonlSessionLine(line)) {
    return {
      id: line.id || `session-${idx}`,
      role: 'system',
      content: '',
      timestamp: line.timestamp || ''
    }
  }

  if (isJsonlCustomLine(line)) {
    return {
      id: line.id || `custom-${idx}`,
      role: 'system',
      content: '',
      timestamp: line.timestamp || ''
    }
  }

  // Fallback for unknown types (unreachable after all type guards, kept as safety net)
  const fallback = line as Record<string, unknown>
  return {
    id: (fallback.id as string) || `unknown-${idx}`,
    role: 'system',
    content: '',
    timestamp: (fallback.timestamp as string) || ''
  }
}

export async function loadSession(sessionId: string): Promise<ChatMessage[]> {
  const transcriptPath = join(SESSIONS_DIR, `${sessionId}.jsonl`)
  const messages: ChatMessage[] = []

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
        const parsed = JSON.parse(trimmed) as JsonlLine
        messages.push(transformJsonlLine(parsed, idx++))
      } catch {
        console.debug('[filesystem] Skipping malformed JSONL line at index', idx)
      }
    }
  } catch {
    console.debug('[filesystem] Session transcript not found:', transcriptPath)
  }

  return messages
}

// Simple in-memory mutex to serialize index read/write operations
// and prevent race conditions in create/delete/rename operations
let indexLock: Promise<void> = Promise.resolve()
function withIndexLock<T>(fn: () => Promise<T>): Promise<T> {
  const result = indexLock.then(fn)
  indexLock = result.then(() => {}).catch((err) => { console.error('[filesystem] IndexLock error:', err) })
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

    // Also delete .jsonl.reset.* backup files (exact prefix match with delimiter)
    try {
      const entries = await readdir(SESSIONS_DIR)
      const prefix = sessionId + '.'
      for (const entry of entries) {
        if (entry.startsWith(prefix)) {
          await rm(join(SESSIONS_DIR, entry), { force: true })
        }
      }
    } catch { /* ignore */ }

    return true
  } catch (err) {
    console.error('[filesystem] deleteSession failed:', err)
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
  } catch (err) {
    console.error('[filesystem] renameSession failed:', err)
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
    // Resolve relative paths against WORKSPACE_DIR, not cwd
    const workspace = normalize(WORKSPACE_DIR)
    const resolved = normalize(resolve(workspace, filePath))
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
