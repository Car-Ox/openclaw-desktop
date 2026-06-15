import { WebSocket } from 'ws'

export type GatewayStatus = 'connected' | 'connecting' | 'disconnected' | 'error'
export type GatewayEventType = 'text' | 'thinking' | 'tool_call' | 'done' | 'error'

export interface GatewayEvent {
  type: GatewayEventType
  data?: unknown
  delta?: string
  error?: string
}

type EventCallback = (event: GatewayEvent) => void

export class GatewayClient {
  private ws: WebSocket | null = null
  private token: string = ''
  private port: number = 18789
  private status: GatewayStatus = 'disconnected'
  private listeners: EventCallback[] = []
  private statusListeners: ((status: GatewayStatus) => void)[] = []
  private reconnectTimer: ReturnType<typeof setTimeout> | null = null
  private reconnectAttempts = 0
  private reconnectScheduled = false
  private maxReconnectDelay = 30000
  private pingTimer: ReturnType<typeof setInterval> | null = null

  configure(token: string, port: number = 18789) {
    this.token = token
    this.port = port
  }

  connect() {
    if (this.ws?.readyState === WebSocket.OPEN) return
    if (!this.token) return // Don't connect without auth token

    this.setStatus('connecting')
    this.reconnectAttempts = 0
    this.reconnectScheduled = false

    try {
      this.ws = new WebSocket(`ws://127.0.0.1:${this.port}`, {
        headers: {
          Authorization: `Bearer ${this.token}`
        }
      })

      this.ws.on('open', () => {
        this.setStatus('connected')
        this.reconnectAttempts = 0
        this.startPing()
      })

      this.ws.on('message', (data: Buffer) => {
        try {
          const raw = data.toString()
          const parsed = JSON.parse(raw)

          // Handle different message formats from the gateway
          if (parsed.type === 'event') {
            const event: GatewayEvent = {
              type: parsed.event || 'text',
              data: parsed.payload,
              delta: parsed.payload?.delta
            }
            this.emit(event)
          } else if (parsed.delta) {
            this.emit({ type: 'text', delta: parsed.delta })
          } else {
            this.emit({ type: 'text', data: parsed })
          }
        } catch {
          // Binary or non-JSON data — log type for debugging but ignore
          const preview = data.toString('utf-8', 0, Math.min(data.length, 100))
          if (preview.trim()) {
            console.warn('[gateway] Non-JSON message received:', preview)
          }
        }
      })

      this.ws.on('close', () => {
        this.setStatus('disconnected')
        this.stopPing()
        this.scheduleReconnect()
      })

      this.ws.on('error', () => {
        this.setStatus('error')
        this.stopPing()
        this.scheduleReconnect()
      })

    } catch {
      this.setStatus('error')
      this.scheduleReconnect()
    }
  }

  disconnect() {
    this.clearReconnect()
    this.reconnectScheduled = false
    this.stopPing()
    this.ws?.close()
    this.ws = null
    this.setStatus('disconnected')
  }

  send(data: Record<string, unknown>) {
    if (this.ws?.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify(data))
    }
  }

  getStatus(): GatewayStatus {
    return this.status
  }

  onEvent(cb: EventCallback) {
    this.listeners.push(cb)
    return () => {
      this.listeners = this.listeners.filter(l => l !== cb)
    }
  }

  onStatusChange(cb: (status: GatewayStatus) => void) {
    this.statusListeners.push(cb)
    return () => {
      this.statusListeners = this.statusListeners.filter(l => l !== cb)
    }
  }

  private emit(event: GatewayEvent) {
    for (const listener of this.listeners) {
      try { listener(event) } catch { /* ignore */ }
    }
  }

  private setStatus(status: GatewayStatus) {
    this.status = status
    for (const listener of this.statusListeners) {
      try { listener(status) } catch { /* ignore */ }
    }
  }

  private scheduleReconnect() {
    // Guard: error+close events often fire together, only schedule once per disconnect
    if (this.reconnectScheduled) return
    this.reconnectScheduled = true

    this.reconnectAttempts++
    // Exponential backoff: 1s → 2s → 4s → 8s → 16s → 30s (capped)
    // Retry indefinitely — the gateway may start at any time
    const delay = Math.min(1000 * Math.pow(2, Math.min(this.reconnectAttempts - 1, 5)), this.maxReconnectDelay)
    this.reconnectTimer = setTimeout(() => this.connect(), delay)
  }

  private clearReconnect() {
    if (this.reconnectTimer) {
      clearTimeout(this.reconnectTimer)
      this.reconnectTimer = null
    }
  }

  private startPing() {
    this.pingTimer = setInterval(() => {
      if (this.ws?.readyState === WebSocket.OPEN) {
        this.ws.ping()
      }
    }, 15000)
  }

  private stopPing() {
    if (this.pingTimer) {
      clearInterval(this.pingTimer)
      this.pingTimer = null
    }
  }
}

// Singleton
export const gatewayClient = new GatewayClient()
