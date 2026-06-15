import { useEffect, useCallback, useState } from 'react'
import { AppShell } from './components/layout/AppShell'
import { TitleBar } from './components/layout/TitleBar'
import { StatusBar } from './components/layout/StatusBar'
import { ResizablePanel } from './components/shared/ResizablePanel'
import { LeftSidebar } from './components/sidebar/LeftSidebar'
import { CenterPanel } from './components/chat/CenterPanel'
import { RightPanel } from './components/details/RightPanel'
import { useUIStore } from './stores/ui-store'
import { useConfigStore } from './stores/config-store'
import { useSessionStore } from './stores/session-store'
import { useWorkspaceStore } from './stores/workspace-store'
import { useGatewayStore } from './stores/gateway-store'
import { gatewayRendererClient } from './utils/gateway-renderer-client'

export function App() {
  const theme = useUIStore((s) => s.theme)
  const sidebarWidth = useUIStore((s) => s.sidebarWidth)
  const setSidebarWidth = useUIStore((s) => s.setSidebarWidth)
  const sidebarCollapsed = useUIStore((s) => s.sidebarCollapsed)
  const rightPanelWidth = useUIStore((s) => s.rightPanelWidth)
  const setRightPanelWidth = useUIStore((s) => s.setRightPanelWidth)
  const rightPanelVisible = useUIStore((s) => s.rightPanelVisible)
  const toggleSidebar = useUIStore((s) => s.toggleSidebar)
  const toggleRightPanel = useUIStore((s) => s.toggleRightPanel)

  const [appReady, setAppReady] = useState(false)

  // Initialize data on mount — use getState() to avoid re-render loops
  useEffect(() => {
    async function init() {
      try {
        const config = await window.openclaw.loadConfig()
        if (config) {
          await useConfigStore.getState().loadConfig()
          // Start monitoring gateway health via HTTP
          const { gatewayPort } = useConfigStore.getState()
          if (gatewayPort) {
            gatewayRendererClient.configure(gatewayPort)
            gatewayRendererClient.connect()
          }
        }
      } catch (err) {
        console.error('[App] Config load failed:', err)
        useUIStore.getState().setInitError('配置加载失败')
      }
      try { await useSessionStore.getState().loadSessions() } catch (err) {
        console.error('[App] Session load failed:', err)
      }
      try { await useWorkspaceStore.getState().loadWorkspace() } catch (err) {
        console.error('[App] Workspace load failed:', err)
      }
      setAppReady(true)
    }
    init()

    // Cleanup on unmount
    return () => { gatewayRendererClient.disconnect() }
  }, [])

  // Listen for gateway status changes from main process (IPC)
  useEffect(() => {
    const unsub = window.openclaw.onGatewayStatus((status) => {
      gatewayRendererClient.onWsStatusChange(status)
    })
    return unsub
  }, [])

  // Listen for gateway events — streaming from CLI subprocess
  useEffect(() => {
    const unsub = window.openclaw.onGatewayEvent((raw: unknown) => {
      const event = raw as { type: string; delta?: string; error?: string; data?: Record<string, unknown> }
      const gw = useGatewayStore.getState()

      switch (event.type) {
        case 'text':
          if (event.delta) gw.appendStreamToken(event.delta)
          break
        case 'thinking':
          if (event.delta) gw.appendThinkingToken(event.delta)
          break
        case 'agent': {
          const data = event.data
          if (data?.type === 'text' && data?.delta) {
            gw.appendStreamToken(data.delta as string)
          } else if (data?.type === 'thinking' && data?.delta) {
            gw.appendThinkingToken(data.delta as string)
          } else if (data?.delta) {
            gw.appendStreamToken(data.delta as string)
          }
          break
        }
        case 'done':
          if (gw.streamingContent || gw.streamingThinking) {
            useSessionStore.getState().addMessage({
              id: `msg-${Date.now()}`,
              role: 'assistant',
              content: gw.streamingContent,
              thinking: gw.streamingThinking || undefined,
              timestamp: new Date().toISOString()
            })
          }
          gw.resetStreaming()
          break
        case 'error':
          gw.stopStreaming()
          break
      }
    })
    return unsub
  }, [])

  // Keyboard shortcuts
  const handleKeyDown = useCallback((e: KeyboardEvent) => {
    const mod = e.ctrlKey || e.metaKey
    if (mod && e.key === 'b') { e.preventDefault(); toggleRightPanel() }
    if (mod && e.key === '\\') { e.preventDefault(); toggleSidebar() }
    if (mod && e.key === 'n') { e.preventDefault(); document.dispatchEvent(new CustomEvent('new-session')) }
  }, [toggleRightPanel, toggleSidebar])

  useEffect(() => {
    document.addEventListener('keydown', handleKeyDown)
    return () => document.removeEventListener('keydown', handleKeyDown)
  }, [handleKeyDown])

  // Theme class on html
  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark')
    document.documentElement.classList.toggle('light', theme === 'light')
  }, [theme])

  const initError = useUIStore((s) => s.initError)

  if (!appReady) {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', height: '100vh', backgroundColor: '#09090b', color: '#e4e4e7', fontFamily: 'system-ui', gap: 12 }}>
        <span style={{ color: '#0ea5e9' }}>OpenClaw Desktop 加载中...</span>
        {initError && (
          <span style={{ color: '#f87171', fontSize: 14 }}>{initError}</span>
        )}
      </div>
    )
  }

  return (
    <AppShell>
      <TitleBar />
      <div className="flex flex-1 overflow-hidden">
        <ResizablePanel
          width={sidebarCollapsed ? 48 : sidebarWidth}
          minWidth={200}
          maxWidth={400}
          onResize={setSidebarWidth}
          showHandle={!sidebarCollapsed}
        >
          <LeftSidebar />
        </ResizablePanel>

        <CenterPanel />

        {rightPanelVisible && (
          <ResizablePanel
            width={rightPanelWidth}
            minWidth={240}
            maxWidth={480}
            onResize={setRightPanelWidth}
            direction="right"
            showHandle
          >
            <RightPanel />
          </ResizablePanel>
        )}
      </div>
      <StatusBar />
    </AppShell>
  )
}
