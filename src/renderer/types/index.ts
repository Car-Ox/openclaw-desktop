// Session types
export interface SessionMeta {
  id: string
  title: string
  createdAt: string
  updatedAt: string
  channel?: string
  model?: string
  messageCount?: number
}

export type MessageRole = 'user' | 'assistant' | 'system' | 'tool'

export interface ChatMessage {
  id: string
  role: MessageRole
  content: string
  timestamp: string
  toolCalls?: ToolCall[]
  thinking?: string
  modelChange?: ModelSwitch
  toolCallId?: string
  toolName?: string
  isError?: boolean
  usage?: {
    input: number
    output: number
    total: number
    cost?: { total: number }
  }
}

export interface ToolCall {
  id?: string
  name: string
  params: Record<string, unknown>
  result?: string
  error?: string
  startedAt?: string
  completedAt?: string
}

export interface ModelSwitch {
  from: string
  to: string
}

// Gateway types
export type GatewayStatus = 'connected' | 'connecting' | 'disconnected' | 'error'

export interface GatewayEvent {
  type: 'text' | 'thinking' | 'tool_call' | 'done' | 'error'
  data?: unknown
  delta?: string
  error?: string
}

// Config types
export interface ModelConfig {
  id: string
  name: string
  provider: string
  model: string
  alias?: string
}

export interface OpenClawConfig {
  agents?: {
    defaults?: {
      model?: {
        primary?: string
        fallback?: string
      }
      models?: Record<string, { alias?: string }>
    }
    list?: Array<{
      id: string
      name?: string
      workspace?: string
    }>
  }
  gateway?: {
    mode?: string
    port?: number
    bind?: string
    auth?: {
      mode?: string
      token?: string
    }
  }
  models?: {
    providers?: Record<string, {
      baseUrl?: string
      apiKey?: string
      models?: Array<{
        id: string
        name?: string
      }>
    }>
  }
  channels?: Record<string, unknown>
  plugins?: {
    entries?: Record<string, { enabled?: boolean }>
  }
  skills?: Record<string, unknown>
}

// Workspace types
export interface WorkspaceFile {
  name: string
  path: string
  size: number
  isDirectory: boolean
  children?: WorkspaceFile[]
}

// Composer types
export interface ContextAttachment {
  type: 'file' | 'skill'
  name: string
  path?: string
}

export interface SlashCommand {
  name: string
  description: string
  action: () => void
}
