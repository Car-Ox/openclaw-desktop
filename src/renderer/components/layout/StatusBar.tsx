import { useState } from 'react'
import { useGatewayStore } from '../../stores/gateway-store'
import { useSessionStore } from '../../stores/session-store'
import { useConfigStore } from '../../stores/config-store'
import { formatTokens, formatCost } from '../../utils/format'
import { gatewayRendererClient } from '../../utils/gateway-renderer-client'
import { Wifi, WifiOff, Loader2, Cpu, Play } from 'lucide-react'

export function StatusBar() {
  const status = useGatewayStore((s) => s.status)
  const setStatus = useGatewayStore((s) => s.setStatus)
  const messages = useSessionStore((s) => s.messages)
  const models = useConfigStore((s) => s.models)
  const [startingGateway, setStartingGateway] = useState(false)

  const gatewayToken = useConfigStore((s) => s.gatewayToken)
  const gatewayPort = useConfigStore((s) => s.gatewayPort)
  const activeModel = models[0]?.name || 'deepseek-v4-pro'

  // Calculate approximate token usage from messages
  let inputTokens = 0
  let outputTokens = 0
  for (const msg of messages) {
    const len = msg.content?.length || 0
    if (msg.role === 'user') {
      inputTokens += Math.ceil(len / 3)
    } else {
      outputTokens += Math.ceil(len / 3)
    }
  }

  const estimatedCost = (inputTokens / 1_000_000) * 0.28 + (outputTokens / 1_000_000) * 1.10

  const statusConfig = {
    connected: { icon: Wifi, color: 'text-emerald-400', label: '网关正常' },
    connecting: { icon: Loader2, color: 'text-amber-400 animate-spin', label: '连接中' },
    disconnected: { icon: WifiOff, color: 'text-zinc-500', label: '未连接' },
    error: { icon: WifiOff, color: 'text-red-400', label: '连接错误' }
  }

  const sc = statusConfig[status]
  const StatusIcon = sc.icon

  const handleStartGateway = async () => {
    setStartingGateway(true)
    try {
      const result = await window.openclaw.runCli(['gateway', 'start'])
      if (result.success) {
        setStatus('connecting')
        // Give the gateway a moment to start, then reconnect WebSocket
        setTimeout(() => {
          gatewayRendererClient.configure(gatewayToken, gatewayPort)
          gatewayRendererClient.connect()
          setStartingGateway(false)
        }, 2000)
      } else {
        setStatus('error')
        setStartingGateway(false)
      }
    } catch {
      setStartingGateway(false)
    }
  }

  return (
    <div className="flex items-center justify-between h-7 px-3 bg-surface-secondary border-t border-border text-xs text-zinc-500 flex-shrink-0 select-none">
      <div className="flex items-center gap-4">
        <div className="flex items-center gap-1.5">
          <StatusIcon className={`w-3 h-3 ${sc.color}`} />
          <span>{sc.label}</span>
          {(status === 'disconnected' || status === 'error') && (
            <button
              onClick={handleStartGateway}
              disabled={startingGateway}
              className="flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] bg-sky-500/10 text-sky-400 hover:bg-sky-500/20 border border-sky-500/20 transition-colors disabled:opacity-50"
            >
              {startingGateway ? (
                <Loader2 className="w-2.5 h-2.5 animate-spin" />
              ) : (
                <Play className="w-2.5 h-2.5" />
              )}
              <span>启动网关</span>
            </button>
          )}
        </div>
        <div className="flex items-center gap-1">
          <Cpu className="w-3 h-3" />
          <span>{activeModel}</span>
        </div>
      </div>

      <div className="flex items-center gap-4">
        {inputTokens > 0 && (
          <span>{formatTokens(inputTokens)} in / {formatTokens(outputTokens)} out</span>
        )}
        {estimatedCost > 0 && (
          <span>{formatCost(estimatedCost)}</span>
        )}
      </div>
    </div>
  )
}
