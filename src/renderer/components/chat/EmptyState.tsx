import { useSessionStore } from '../../stores/session-store'
import { useGatewayStore } from '../../stores/gateway-store'
import { MessageSquare, Zap, ArrowRight } from 'lucide-react'

interface EmptyStateProps {
  hasSession?: boolean
}

const SUGGESTIONS = [
  '帮我分析一下最近的代码',
  '查看工作区有哪些文件',
  '检查网关运行状态',
  '帮我配置一个新的插件'
]

export function EmptyState({ hasSession }: EmptyStateProps) {
  const createSession = useSessionStore((s) => s.createSession)
  const setActiveSession = useSessionStore((s) => s.setActiveSession)
  const loadMessages = useSessionStore((s) => s.loadMessages)
  const gatewayStatus = useGatewayStore((s) => s.status)

  const handleNewSession = async () => {
    const session = await createSession()
    if (session) {
      setActiveSession(session.id)
      loadMessages(session.id)
    }
  }

  return (
    <div className="flex flex-col items-center justify-center px-4 py-12 max-w-md mx-auto text-center animate-fade-in">
      <div className="w-16 h-16 rounded-2xl bg-surface-tertiary border border-border flex items-center justify-center mb-6">
        <Zap className="w-8 h-8 text-sky-400" />
      </div>

      <h2 className="text-lg font-semibold text-zinc-200 mb-2">
        {hasSession ? '开始对话' : '欢迎使用 OpenClaw Desktop'}
      </h2>
      <p className="text-sm text-zinc-500 mb-6 leading-relaxed">
        {hasSession
          ? '在下方输入消息，开始与 AI 助手对话'
          : '你的个人 AI 助手桌面端。选择一个会话或创建新对话开始。'}
      </p>

      {!hasSession && (
        <button
          onClick={handleNewSession}
          className="flex items-center gap-2 px-4 py-2 bg-sky-500 hover:bg-sky-600 text-white rounded-lg text-sm font-medium transition-colors mb-6"
        >
          <MessageSquare className="w-4 h-4" />
          新对话
          <ArrowRight className="w-4 h-4" />
        </button>
      )}

      {hasSession && (
        <div className="grid grid-cols-2 gap-2 w-full">
          {SUGGESTIONS.map((suggestion, i) => (
            <button
              key={i}
              onClick={() => {
                document.dispatchEvent(new CustomEvent('composer:fill', { detail: suggestion }))
              }}
              className="text-left px-3 py-2 bg-surface-tertiary border border-border rounded-lg text-xs text-zinc-400 hover:text-zinc-200 hover:border-zinc-600 transition-colors"
            >
              {suggestion}
            </button>
          ))}
        </div>
      )}

      {gatewayStatus !== 'connected' && (
        <div className="mt-6 px-3 py-2 bg-amber-500/10 border border-amber-500/20 rounded-lg">
          <span className="text-xs text-amber-400">
            网关未连接 — 请确保 OpenClaw 网关正在运行
          </span>
        </div>
      )}
    </div>
  )
}
