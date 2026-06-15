/**
 * Gateway client — dual-path architecture:
 *   Path A: HTTP health check → status indicator
 *   Path B: Main-process WebSocket (gatewayConnect) → real-time push events
 *   Path C: CLI subprocess (gatewaySendChat) → message send + streaming reply
 *
 * The CLI subprocess handles all OpenClaw protocol auth/device-pairing
 * automatically, avoiding scope/permission issues.
 * The WebSocket connection (via main process ws library) provides
 * asynchronous gateway events like presence updates and external messages.
 */
import { useGatewayStore } from '../stores/gateway-store'

class GatewayRendererClient {
  private port: number = 18789
  private healthTimer: ReturnType<typeof setInterval> | null = null
  private failedAttempts = 0
  private wsConfirmed = false

  configure(port: number = 18789) {
    this.port = port
  }

  /** Called by App.tsx when WebSocket status changes (IPC) */
  onWsStatusChange(status: string) {
    if (status === 'connected') {
      this.wsConfirmed = true
      useGatewayStore.getState().setStatus('connected')
    } else {
      this.wsConfirmed = false
    }
  }

  /** Start monitoring: HTTP health check + WebSocket connect */
  connect() {
    // Guard: clean up stale health timer before starting new one
    if (this.healthTimer) {
      clearInterval(this.healthTimer)
      this.healthTimer = null
    }

    useGatewayStore.getState().setStatus('connecting')

    // Path A: HTTP health check
    this.checkHealth()
    this.healthTimer = setInterval(() => this.checkHealth(), 10000)

    // Path B: WebSocket connection (main process) for real-time events
    this.connectWebSocket()
  }

  disconnect() {
    if (this.healthTimer) {
      clearInterval(this.healthTimer)
      this.healthTimer = null
    }
    window.openclaw.gatewayDisconnect()
    this.wsConfirmed = false
    useGatewayStore.getState().setStatus('disconnected')
  }

  // ── Path A: HTTP health ───────────────────────────────

  private async checkHealth() {
    try {
      const healthy = await window.openclaw.gatewayHealth(this.port)
      if (healthy) {
        this.failedAttempts = 0
        // Only show 'connected' when both HTTP + WS are confirmed
        // (WS confirmation comes via onWsStatusChange from App.tsx)
        if (!this.wsConfirmed) {
          // HTTP is up but WS not yet confirmed — stay in 'connecting'
          // (or leave status as-is from wsConfirmed)
        }
      } else {
        this.markDisconnected()
      }
    } catch {
      this.markDisconnected()
    }
  }

  private markDisconnected() {
    this.failedAttempts++
    if (this.failedAttempts >= 3) {
      useGatewayStore.getState().setStatus('disconnected')
    }
  }

  // ── Path B: WebSocket (main process) ──────────────────

  private connectWebSocket() {
    window.openclaw.gatewayConnect(this.port)
    // Status changes arrive via onGatewayStatus IPC listener (App.tsx)
  }
}

export const gatewayRendererClient = new GatewayRendererClient()
