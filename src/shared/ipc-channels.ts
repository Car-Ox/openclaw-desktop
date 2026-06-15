// IPC channel name constants
export const IPC = {
  // Config
  CONFIG_LOAD: 'config:load',
  CONFIG_SAVE: 'config:save',

  // Sessions
  SESSIONS_LIST: 'sessions:list',
  SESSION_LOAD: 'session:load',
  SESSION_CREATE: 'session:create',
  SESSION_DELETE: 'session:delete',
  SESSION_RENAME: 'session:rename',

  // Workspace
  WORKSPACE_LIST: 'workspace:list',
  WORKSPACE_READ_FILE: 'workspace:read-file',

  // Gateway
  GATEWAY_CONNECT: 'gateway:connect',
  GATEWAY_DISCONNECT: 'gateway:disconnect',
  GATEWAY_SEND: 'gateway:send',
  GATEWAY_SEND_CHAT: 'gateway:send-chat',
  GATEWAY_ABORT_CHAT: 'gateway:abort-chat',
  GATEWAY_HEALTH: 'gateway:health',
  GATEWAY_EVENT: 'gateway:event',
  GATEWAY_STATUS: 'gateway:status',

  // CLI
  CLI_RUN: 'cli:run',

  // Window
  WINDOW_MINIMIZE: 'window:minimize',
  WINDOW_MAXIMIZE: 'window:maximize',
  WINDOW_CLOSE: 'window:close',
  WINDOW_IS_MAXIMIZED: 'window:is-maximized',

  // Device
  DEVICE_IDENTITY_LOAD: 'device:identity-load',

  // App
  APP_GET_PATHS: 'app:get-paths',
  APP_GET_VERSIONS: 'app:get-versions'
} as const
