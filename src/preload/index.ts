import { contextBridge, ipcRenderer } from 'electron'
import { IPC } from '../shared/ipc-channels'

const api = {
  // Config
  loadConfig: () => ipcRenderer.invoke(IPC.CONFIG_LOAD),
  saveConfig: (config: Record<string, unknown>) => ipcRenderer.invoke(IPC.CONFIG_SAVE, config),

  // Sessions
  listSessions: () => ipcRenderer.invoke(IPC.SESSIONS_LIST),
  loadSession: (id: string) => ipcRenderer.invoke(IPC.SESSION_LOAD, id),
  createSession: () => ipcRenderer.invoke(IPC.SESSION_CREATE),
  deleteSession: (id: string) => ipcRenderer.invoke(IPC.SESSION_DELETE, id),
  renameSession: (id: string, title: string) => ipcRenderer.invoke(IPC.SESSION_RENAME, id, title),

  // Workspace
  listWorkspace: () => ipcRenderer.invoke(IPC.WORKSPACE_LIST),
  readWorkspaceFile: (path: string) => ipcRenderer.invoke(IPC.WORKSPACE_READ_FILE, path),

  // Gateway events (main -> renderer)
  onGatewayEvent: (cb: (event: unknown) => void) => {
    const handler = (_: unknown, event: unknown) => cb(event)
    ipcRenderer.on(IPC.GATEWAY_EVENT, handler)
    return () => { ipcRenderer.removeListener(IPC.GATEWAY_EVENT, handler) }
  },
  onGatewayStatus: (cb: (status: string) => void) => {
    const handler = (_: unknown, status: string) => cb(status)
    ipcRenderer.on(IPC.GATEWAY_STATUS, handler)
    return () => { ipcRenderer.removeListener(IPC.GATEWAY_STATUS, handler) }
  },
  gatewayConnect: (port: number) => ipcRenderer.invoke(IPC.GATEWAY_CONNECT, port),
  gatewayDisconnect: () => ipcRenderer.invoke(IPC.GATEWAY_DISCONNECT),
  gatewaySend: (data: Record<string, unknown>) => ipcRenderer.invoke(IPC.GATEWAY_SEND, data),
  gatewaySendChat: (sessionId: string, text: string) => ipcRenderer.invoke(IPC.GATEWAY_SEND_CHAT, sessionId, text),
  gatewayAbortChat: (sessionId: string) => ipcRenderer.invoke(IPC.GATEWAY_ABORT_CHAT, sessionId),
  gatewayHealth: (port?: number) => ipcRenderer.invoke(IPC.GATEWAY_HEALTH, port),

  // CLI
  runCli: (args: string[]) => ipcRenderer.invoke(IPC.CLI_RUN, args),

  // Window controls
  minimizeWindow: () => ipcRenderer.invoke(IPC.WINDOW_MINIMIZE),
  maximizeWindow: () => ipcRenderer.invoke(IPC.WINDOW_MAXIMIZE),
  closeWindow: () => ipcRenderer.invoke(IPC.WINDOW_CLOSE),
  isMaximized: () => ipcRenderer.invoke(IPC.WINDOW_IS_MAXIMIZED),
  onMaximizeChange: (cb: (maximized: boolean) => void) => {
    const handler = (_: unknown, maximized: boolean) => cb(maximized)
    ipcRenderer.on('window:maximized', handler)
    return () => { ipcRenderer.removeListener('window:maximized', handler) }
  },

  // Device identity
  loadDeviceIdentity: () => ipcRenderer.invoke(IPC.DEVICE_IDENTITY_LOAD),

  // App info
  getPaths: () => ipcRenderer.invoke(IPC.APP_GET_PATHS),
  getVersions: () => ipcRenderer.invoke(IPC.APP_GET_VERSIONS)
}

contextBridge.exposeInMainWorld('openclaw', api)

export type OpenClawAPI = typeof api
