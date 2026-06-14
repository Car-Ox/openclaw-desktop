import { app, BrowserWindow, dialog } from 'electron'
import { join } from 'path'
import { existsSync } from 'fs'
import { registerIpcHandlers } from './ipc-handlers'

// Guard: ELECTRON_RUN_AS_NODE causes Electron to start in Node.js mode,
// which prevents BrowserWindow creation and results in a blank screen.
if (process.env.ELECTRON_RUN_AS_NODE) {
  console.error('[main] CRITICAL: ELECTRON_RUN_AS_NODE is set. Deleting it so Electron starts in browser mode.')
  delete process.env.ELECTRON_RUN_AS_NODE
}

let mainWindow: BrowserWindow | null = null

function createWindow() {
  const preloadPath = join(__dirname, '../preload/index.js')
  console.log('[main] Preload path:', preloadPath)
  if (!existsSync(preloadPath)) {
    console.error('[main] CRITICAL: Preload script not found at:', preloadPath)
    dialog.showErrorBox('启动失败', `Preload 脚本未找到:\n${preloadPath}`)
    app.quit()
    return
  }

  mainWindow = new BrowserWindow({
    width: 1200,
    height: 800,
    minWidth: 900,
    minHeight: 600,
    frame: false,
    titleBarStyle: 'hidden',
    backgroundColor: '#09090b',
    webPreferences: {
      preload: preloadPath,
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: false
    },
    show: false
  })

  // Forward maximize/unmaximize state to renderer
  mainWindow.on('maximize', () => {
    mainWindow?.webContents.send('window:maximized', true)
  })
  mainWindow.on('unmaximize', () => {
    mainWindow?.webContents.send('window:maximized', false)
  })

  // Handle renderer process crashes
  mainWindow.webContents.on('render-process-gone', (_event, details) => {
    console.error('[main] Render process gone:', details.reason)
    // Attempt to reload once
    if (details.reason === 'crashed' || details.reason === 'killed') {
      console.log('[main] Reloading renderer after crash...')
      mainWindow?.webContents.reload()
    }
  })

  // Handle renderer unresponsive
  mainWindow.webContents.on('unresponsive', () => {
    console.warn('[main] Renderer process became unresponsive')
  })

  // Prevent navigation to external URLs
  mainWindow.webContents.on('will-navigate', (event, url) => {
    const currentUrl = mainWindow?.webContents.getURL() || ''
    // Allow navigation only on the same origin
    try {
      const currentOrigin = new URL(currentUrl).origin
      const targetOrigin = new URL(url).origin
      if (currentOrigin !== targetOrigin) {
        console.warn('[main] Blocked external navigation to:', url)
        event.preventDefault()
      }
    } catch {
      event.preventDefault()
    }
  })

  mainWindow.once('ready-to-show', () => {
    mainWindow?.show()
  })

  if (process.env.ELECTRON_RENDERER_URL) {
    console.log('[main] Loading dev URL:', process.env.ELECTRON_RENDERER_URL)
    mainWindow.loadURL(process.env.ELECTRON_RENDERER_URL)
  } else {
    const filePath = join(__dirname, '../renderer/index.html')
    console.log('[main] Loading file:', filePath)
    mainWindow.loadFile(filePath)
  }
}

app.whenReady().then(() => {
  registerIpcHandlers()
  createWindow()

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow()
    }
  })
})

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit()
  }
})

export { mainWindow }
