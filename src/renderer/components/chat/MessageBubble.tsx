import { memo } from 'react'
import { MarkdownRenderer } from '../shared/MarkdownRenderer'
import { formatDate } from '../../utils/format'
import type { MessageRole } from '../../types'

interface MessageBubbleProps {
  role: MessageRole
  content: string
  timestamp?: string
  thinking?: string
  isStreaming?: boolean
}

export const MessageBubble = memo(function MessageBubble({ role, content, timestamp, thinking, isStreaming }: MessageBubbleProps) {
  const isUser = role === 'user'
  const isSystem = role === 'system'

  if (isSystem) {
    return (
      <div className="px-4 py-1.5">
        <div className="max-w-3xl mx-auto">
          <span className="text-[11px] text-zinc-600 italic">{content}</span>
        </div>
      </div>
    )
  }

  if (role === 'tool') {
    return (
      <div className="px-4 py-1.5">
        <div className="max-w-3xl mx-auto">
          <div className="text-[11px] text-zinc-500 font-mono whitespace-pre-wrap opacity-75">
            {content}
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className={`px-4 py-3 message-enter ${isUser ? '' : 'bg-surface-secondary/30'}`}>
      <div className="max-w-3xl mx-auto">
        {/* Role label */}
        <div className="flex items-center gap-2 mb-1.5">
          <span className={`text-xs font-medium ${isUser ? 'text-sky-400' : 'text-emerald-400'}`}>
            {isUser ? 'YOU' : 'ASSISTANT'}
          </span>
          {timestamp && (
            <span className="text-[10px] text-zinc-600">
              {formatDate(timestamp)}
            </span>
          )}
        </div>

        {/* Thinking section */}
        {thinking && (
          <details className="mb-2">
            <summary className="text-xs text-zinc-500 cursor-pointer hover:text-zinc-400">
              思考过程
            </summary>
            <div className="mt-1 p-2 bg-zinc-900/50 rounded border border-zinc-800 text-xs text-zinc-500 whitespace-pre-wrap">
              {thinking}
            </div>
          </details>
        )}

        {/* Content */}
        <div className={`${isStreaming ? 'streaming-cursor' : ''}`}>
          {content ? (
            <MarkdownRenderer content={content} />
          ) : isStreaming ? (
            <span className="text-zinc-500 italic">thinking...</span>
          ) : (
            <span className="text-zinc-600 italic">(empty message)</span>
          )}
        </div>
      </div>
    </div>
  )
})
