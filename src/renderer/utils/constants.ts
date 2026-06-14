export const DEFAULT_PORT = 18789
export const SIDEBAR_MIN_WIDTH = 200
export const SIDEBAR_MAX_WIDTH = 400
export const SIDEBAR_DEFAULT_WIDTH = 280
export const RIGHT_PANEL_MIN_WIDTH = 240
export const RIGHT_PANEL_MAX_WIDTH = 480
export const RIGHT_PANEL_DEFAULT_WIDTH = 320

export const SLASH_COMMANDS = [
  { name: 'clear', description: 'Clear current conversation', action: 'clear' },
  { name: 'model', description: 'Switch AI model', action: 'model' },
  { name: 'skills', description: 'Manage skills', action: 'skills' },
  { name: 'config', description: 'Open configuration', action: 'config' },
  { name: 'help', description: 'Show help', action: 'help' },
  { name: 'status', description: 'Show gateway status', action: 'status' },
  { name: 'compact', description: 'Compact conversation context', action: 'compact' },
  { name: 'reset', description: 'Reset session', action: 'reset' },
] as const

export const CONTEXT_FILES = [
  'AGENTS.md',
  'SOUL.md',
  'IDENTITY.md',
  'USER.md',
  'TOOLS.md',
  'HEARTBEAT.md',
  'MEMORY.md'
]

export const MAX_TITLE_LENGTH = 60
