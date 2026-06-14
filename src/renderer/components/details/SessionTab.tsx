import { useSessionStore } from '../../stores/session-store'
import { useConfigStore } from '../../stores/config-store'
import { formatTokens, formatCost, formatDate } from '../../utils/format'
import { Calendar, Cpu, Hash, Clock } from 'lucide-react'
import type { ChatMessage } from '../../types'

export function SessionTab() {
  const activeId = useSessionStore((s) => s.activeSessionId)
  const sessions = useSessionStore((s) => s.sessions)
  const messages = useSessionStore((s) => s.messages)
  const models = useConfigStore((s) => s.models)

  const session = sessions.find((s) => s.id === activeId)
  if (!session) {
    return (
      <div className="flex items-center justify-center h-full text-xs text-zinc-500">
        未选择会话
      </div>
    )
  }

  // Calculate metrics
  let inputChars = 0
  let outputChars = 0
  let toolCalls = 0

  for (const msg of messages) {
    const len = msg.content?.length || 0
    if (msg.role === 'user') inputChars += len
    else if (msg.role === 'assistant') outputChars += len
    toolCalls += msg.toolCalls?.length || 0
  }

  const inputTokens = Math.ceil(inputChars / 3)
  const outputTokens = Math.ceil(outputChars / 3)
  const totalTokens = inputTokens + outputTokens
  // DeepSeek pricing (approximate)
  const cost = (inputTokens / 1_000_000) * 0.28 + (outputTokens / 1_000_000) * 1.10

  const activeModel = models[0]?.name || session.model || 'deepseek-v4-pro'

  const items = [
    { icon: Hash, label: '会话 ID', value: session.id.slice(0, 16) + '...' },
    { icon: Cpu, label: '模型', value: activeModel },
    { icon: Calendar, label: '创建时间', value: formatDate(session.createdAt) },
    { icon: Clock, label: '更新时间', value: formatDate(session.updatedAt) },
  ]

  return (
    <div className="h-full overflow-y-auto p-3 space-y-4">
      {/* Meta */}
      <div>
        <h3 className="text-[11px] font-medium text-zinc-500 uppercase mb-2">基本信息</h3>
        <div className="space-y-1.5">
          {items.map((item) => (
            <div key={item.label} className="flex items-center gap-2 text-xs">
              <item.icon className="w-3 h-3 text-zinc-600 flex-shrink-0" />
              <span className="text-zinc-500">{item.label}</span>
              <span className="text-zinc-300 truncate ml-auto">{item.value}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Token Usage */}
      <div>
        <h3 className="text-[11px] font-medium text-zinc-500 uppercase mb-2">Token 用量</h3>
        <div className="space-y-2">
          <div>
            <div className="flex justify-between text-xs mb-1">
              <span className="text-zinc-500">Input</span>
              <span className="text-zinc-300">{formatTokens(inputTokens)}</span>
            </div>
            <div className="h-1.5 bg-surface-tertiary rounded-full overflow-hidden">
              <div
                className="h-full bg-sky-500/60 rounded-full"
                style={{ width: `${totalTokens ? (inputTokens / totalTokens) * 100 : 0}%` }}
              />
            </div>
          </div>
          <div>
            <div className="flex justify-between text-xs mb-1">
              <span className="text-zinc-500">Output</span>
              <span className="text-zinc-300">{formatTokens(outputTokens)}</span>
            </div>
            <div className="h-1.5 bg-surface-tertiary rounded-full overflow-hidden">
              <div
                className="h-full bg-emerald-500/60 rounded-full"
                style={{ width: `${totalTokens ? (outputTokens / totalTokens) * 100 : 0}%` }}
              />
            </div>
          </div>
          <div className="flex justify-between text-xs pt-1 border-t border-border">
            <span className="text-zinc-500">总计</span>
            <span className="text-zinc-200 font-medium">{formatTokens(totalTokens)}</span>
          </div>
        </div>
      </div>

      {/* Cost */}
      <div>
        <h3 className="text-[11px] font-medium text-zinc-500 uppercase mb-2">预估费用</h3>
        <div className="bg-surface-tertiary rounded-lg p-3 text-center">
          <div className="text-xl font-semibold text-zinc-200">{formatCost(cost)}</div>
          <div className="text-[10px] text-zinc-600 mt-0.5">DeepSeek API 定价</div>
        </div>
      </div>

      {/* Stats */}
      <div>
        <h3 className="text-[11px] font-medium text-zinc-500 uppercase mb-2">统计</h3>
        <div className="grid grid-cols-2 gap-2">
          <div className="bg-surface-tertiary rounded-lg p-2 text-center">
            <div className="text-sm font-medium text-zinc-200">{messages.length}</div>
            <div className="text-[10px] text-zinc-500">消息数</div>
          </div>
          <div className="bg-surface-tertiary rounded-lg p-2 text-center">
            <div className="text-sm font-medium text-zinc-200">{toolCalls}</div>
            <div className="text-[10px] text-zinc-500">工具调用</div>
          </div>
        </div>
      </div>
    </div>
  )
}
