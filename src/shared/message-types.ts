/**
 * Shared message type definitions used across main process (filesystem.ts) and
 * renderer process (session-store.ts).  Types are kept compatible with
 * src/renderer/types/index.ts so no double-mapping pass is needed.
 */

// ── ToolCall (matches renderer/types ToolCall) ────────────

export interface ToolCallBlock {
  id?: string
  name: string
  params: Record<string, unknown>
  result?: string
  error?: string
  startedAt?: string
  completedAt?: string
}

// ── Model change ─────────────────────────────────────────

export interface ModelChange {
  from: string
  to: string
}

// ── ChatMessage (renderer-facing, compatible with types/index.ts) ─

export interface ChatMessage {
  id: string
  role: 'user' | 'assistant' | 'system' | 'tool'
  content: string
  timestamp: string
  toolCalls?: ToolCallBlock[]
  thinking?: string
  modelChange?: ModelChange
  toolCallId?: string
  toolName?: string
  isError?: boolean
  usage?: {
    input?: number
    output?: number
    total?: number
    cost?: { total: number }
  }
}

// ── JSONL raw line types ──────────────────────────────────

export interface JsonlMessageLine {
  type: 'message'
  id?: string
  message?: {
    role: string
    content: string | Array<{
      type: string
      text?: string
      thinking?: string
      name?: string
      id?: string
      arguments?: Record<string, unknown>
    }>
    toolCallId?: string
    toolName?: string
    isError?: boolean
    usage?: { inputTokens?: number; outputTokens?: number }
  }
  timestamp?: string
  parentId?: string
}

export interface JsonlModelChangeLine {
  type: 'model_change'
  id?: string
  provider?: string
  modelId?: string
  timestamp?: string
}

export interface JsonlThinkingChangeLine {
  type: 'thinking_level_change'
  id?: string
  thinkingLevel?: string
  timestamp?: string
}

export interface JsonlSessionLine {
  type: 'session'
  id?: string
  version?: number
  cwd?: string
  timestamp?: string
}

export interface JsonlCustomLine {
  type: 'custom'
  id?: string
  customType?: string
  data?: unknown
  timestamp?: string
}

export type JsonlLine =
  | JsonlMessageLine
  | JsonlModelChangeLine
  | JsonlThinkingChangeLine
  | JsonlSessionLine
  | JsonlCustomLine

// ── Type guards ───────────────────────────────────────────

export function isJsonlMessageLine(line: JsonlLine): line is JsonlMessageLine {
  return line.type === 'message'
}

export function isJsonlModelChangeLine(line: JsonlLine): line is JsonlModelChangeLine {
  return line.type === 'model_change'
}

export function isJsonlThinkingChangeLine(line: JsonlLine): line is JsonlThinkingChangeLine {
  return line.type === 'thinking_level_change'
}

export function isJsonlSessionLine(line: JsonlLine): line is JsonlSessionLine {
  return line.type === 'session'
}

export function isJsonlCustomLine(line: JsonlLine): line is JsonlCustomLine {
  return line.type === 'custom'
}
