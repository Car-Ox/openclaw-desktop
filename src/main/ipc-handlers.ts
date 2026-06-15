import { ipcMain, BrowserWindow } from 'electron'
import http from 'http'
import { ChildProcess } from 'child_process'
import { IPC } from '../shared/ipc-channels'
import { readConfig, saveConfig, loadDeviceIdentity, loadDeviceAuth } from './filesystem'
import { listSessions, loadSession, createSession, deleteSession, renameSession } from './filesystem'
import { listWorkspace, readWorkspaceFile } from './filesystem'
import { runCli, sendChatViaCli } from './cli-bridge'
import { gatewayClient } from './gateway-client'

export function registerIpcHandlers() {
  // Track gateway listener cleanups to prevent listener leaks on reconnect
  let unsubStatus: (() => void) | null = null
  let unsubEvent: (() => void) | null = null

  // Track active CLI children to prevent orphan processes
  const activeChildren = new Map<string, ChildProcess>()

  // Window controls
  ipcMain.handle(IPC.WINDOW_MINIMIZE, () => {
    BrowserWindow.getFocusedWindow()?.minimize()
  })

  ipcMain.handle(IPC.WINDOW_MAXIMIZE, () => {
    const win = BrowserWindow.getFocusedWindow()
    if (win?.isMaximized()) {
      win.unmaximize()
    } else {
      win?.maximize()
    }
  })

  ipcMain.handle(IPC.WINDOW_CLOSE, () => {
    BrowserWindow.getFocusedWindow()?.close()
  })

  ipcMain.handle(IPC.WINDOW_IS_MAXIMIZED, () => {
    return BrowserWindow.getFocusedWindow()?.isMaximized() ?? false
  })

  // Config
  ipcMain.handle(IPC.CONFIG_LOAD, async () => {
    return readConfig()
  })

  ipcMain.handle(IPC.CONFIG_SAVE, async (_, config) => {
    return saveConfig(config)
  })

  // Sessions
  ipcMain.handle(IPC.SESSIONS_LIST, async () => {
    return listSessions()
  })

  ipcMain.handle(IPC.SESSION_LOAD, async (_, sessionId: string) => {
    return loadSession(sessionId)
  })

  ipcMain.handle(IPC.SESSION_CREATE, async () => {
    return createSession()
  })

  ipcMain.handle(IPC.SESSION_DELETE, async (_, sessionId: string) => {
    return deleteSession(sessionId)
  })

  ipcMain.handle(IPC.SESSION_RENAME, async (_, sessionId: string, title: string) => {
    return renameSession(sessionId, title)
  })

  // Workspace
  ipcMain.handle(IPC.WORKSPACE_LIST, async () => {
    return listWorkspace()
  })

  ipcMain.handle(IPC.WORKSPACE_READ_FILE, async (_, filePath: string) => {
    return readWorkspaceFile(filePath)
  })

  // CLI
  ipcMain.handle(IPC.CLI_RUN, async (_, args: string[]) => {
    return runCli(args)
  })

  // Gateway
  ipcMain.handle(IPC.GATEWAY_CONNECT, async (_, port: number) => {
    // Read token from main process filesystem (never expose to renderer)
    const auth = await loadDeviceAuth()
    const token = (auth as { token?: string } | null)?.token || ''

    // Clean up old listeners before registering new ones to prevent leaks
    if (unsubStatus) { unsubStatus(); unsubStatus = null }
    if (unsubEvent) { unsubEvent(); unsubEvent = null }

    gatewayClient.configure(token, port)
    gatewayClient.connect()
    // Forward status changes to renderer
    unsubStatus = gatewayClient.onStatusChange((status) => {
      BrowserWindow.getAllWindows().forEach((win) => {
        win.webContents.send(IPC.GATEWAY_STATUS, status)
      })
    })
    // Forward events to renderer
    unsubEvent = gatewayClient.onEvent((event) => {
      BrowserWindow.getAllWindows().forEach((win) => {
        win.webContents.send(IPC.GATEWAY_EVENT, event)
      })
    })
    return true
  })

  ipcMain.handle(IPC.GATEWAY_DISCONNECT, () => {
    gatewayClient.disconnect()
    // Clean up gateway listeners to prevent leaks on reconnect cycles
    if (unsubStatus) { unsubStatus(); unsubStatus = null }
    if (unsubEvent) { unsubEvent(); unsubEvent = null }
    return true
  })

  ipcMain.handle(IPC.GATEWAY_SEND, (_, data: Record<string, unknown>) => {
    gatewayClient.send(data)
    return true
  })

  // Send chat message via CLI subprocess (reliable, handles auth automatically)
  ipcMain.handle(IPC.GATEWAY_SEND_CHAT, (event, sessionId: string, text: string) => {
    // Kill previous child for same session to prevent orphan processes
    const existing = activeChildren.get(sessionId)
    if (existing && !existing.killed) {
      existing.kill()
    }

    const win = BrowserWindow.fromWebContents(event.sender)
    const idempotencyKey = `desktop-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`

    const child = sendChatViaCli(
      {
        message: text,
        sessionKey: `agent:main:desktop:${sessionId}`,
        idempotencyKey,
        deliver: true,
        timeoutMs: 120000
      },
      (line) => {
        // Try to parse as JSON event
        try {
          const parsed = JSON.parse(line)
          if (win && !win.isDestroyed()) {
            win.webContents.send(IPC.GATEWAY_EVENT, {
              type: parsed.type === 'event' ? (parsed.event || 'agent') : 'text',
              delta: parsed.delta || parsed.text || parsed.content,
              data: parsed
            })
          }
        } catch {
          // Non-JSON line — forward as text delta
          if (win && !win.isDestroyed()) {
            win.webContents.send(IPC.GATEWAY_EVENT, {
              type: 'text',
              delta: line
            })
          }
        }
      },
      (error) => {
        if (win && !win.isDestroyed()) {
          win.webContents.send(IPC.GATEWAY_EVENT, {
            type: 'error',
            error
          })
        }
      },
      (_code) => {
        if (win && !win.isDestroyed()) {
          win.webContents.send(IPC.GATEWAY_EVENT, {
            type: 'done'
          })
        }
      }
    )

    // Track child lifecycle
    activeChildren.set(sessionId, child)
    child.on('close', () => { activeChildren.delete(sessionId) })

    return { childPid: child.pid }
  })

  // Abort an in-flight chat for a specific session
  ipcMain.handle(IPC.GATEWAY_ABORT_CHAT, (_, sessionId: string) => {
    const child = activeChildren.get(sessionId)
    if (child && !child.killed) {
      child.kill()
      activeChildren.delete(sessionId)
      return true
    }
    return false
  })

  // Device identity
  ipcMain.handle(IPC.DEVICE_IDENTITY_LOAD, async () => {
    const identity = await loadDeviceIdentity()
    const auth = await loadDeviceAuth()
    return { identity, auth }
  })

  // Gateway health check (from main process — no CORS issues)
  ipcMain.handle(IPC.GATEWAY_HEALTH, (_, port?: number) => {
    const gwPort = port ?? 18789
    return new Promise((resolve) => {
      const req = http.get(`http://127.0.0.1:${gwPort}/health`, (res) => {
        resolve(res.statusCode === 200)
      })
      req.on('error', () => resolve(false))
      req.setTimeout(3000, () => { req.destroy(); resolve(false) })
    })
  })

  // App
  ipcMain.handle(IPC.APP_GET_PATHS, () => {
    const home = process.env.USERPROFILE || process.env.HOME || ''
    return {
      home,
      openclawDir: `${home}/.openclaw`,
      workspaceDir: `${home}/.openclaw/workspace`,
      sessionsDir: `${home}/.openclaw/agents/main/sessions`,
      configPath: `${home}/.openclaw/openclaw.json`
    }
  })

  ipcMain.handle(IPC.APP_GET_VERSIONS, () => {
    return {
      node: process.versions.node,
      electron: process.versions.electron,
      chrome: process.versions.chrome
    }
  })
}
