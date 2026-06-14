import { useRef, useEffect } from 'react'
import { Virtuoso, VirtuosoHandle } from 'react-virtuoso'
import { useSessionStore } from '../../stores/session-store'
import { useGatewayStore } from '../../stores/gateway-store'
import { MessageBubble } from './MessageBubble'
import { ToolCallCard } from './ToolCallCard'
import { EmptyState } from './EmptyState'
import { StreamingIndicator } from './StreamingIndicator'

export function MessageStream() {
  const messages = useSessionStore((s) => s.messages)
  const activeId = useSessionStore((s) => s.activeSessionId)
  const isStreaming = useGatewayStore((s) => s.isStreaming)
  const streamingContent = useGatewayStore((s) => s.streamingContent)
  const virtuosoRef = useRef<VirtuosoHandle>(null)

  // Auto-scroll to bottom on new messages / streaming
  useEffect(() => {
    if (virtuosoRef.current) {
      virtuosoRef.current.scrollToIndex({
        index: messages.length + (isStreaming ? 1 : 0) - 1,
        behavior: 'smooth',
        align: 'end'
      })
    }
  }, [messages.length, isStreaming, streamingContent])

  if (!activeId) {
    return (
      <div className="flex-1 flex items-center justify-center">
        <EmptyState />
      </div>
    )
  }

  if (messages.length === 0 && !isStreaming) {
    return (
      <div className="flex-1 flex items-center justify-center">
        <EmptyState hasSession />
      </div>
    )
  }

  // Flatten items for Virtuoso
  const items = [
    ...messages.map((msg) => ({ type: 'message' as const, message: msg })),
    ...(isStreaming && streamingContent
      ? [{ type: 'streaming' as const, content: streamingContent }]
      : [])
  ]

  return (
    <div className="flex-1 overflow-hidden">
      <Virtuoso
        ref={virtuosoRef}
        data={items}
        computeItemKey={(_, item) =>
          item.type === 'message' ? item.message.id : 'streaming'
        }
        itemContent={(_, item) => {
          if (item.type === 'message') {
            const msg = item.message
            // Show tool call cards if present
            if (msg.toolCalls && msg.toolCalls.length > 0) {
              return (
                <div>
                  {msg.content && (
                    <MessageBubble
                      role={msg.role}
                      content={msg.content}
                      timestamp={msg.timestamp}
                      thinking={msg.thinking}
                    />
                  )}
                  {msg.toolCalls.map((tc, i) => (
                    <ToolCallCard key={tc.id || `tc-${i}`} toolCall={tc} />
                  ))}
                </div>
              )
            }
            // Tool result messages
            if (msg.role === 'tool') {
              return (
                <ToolCallCard
                  toolCall={{
                    name: msg.toolName || 'tool',
                    params: { result: msg.content },
                    error: msg.isError ? msg.content : undefined,
                    completedAt: msg.timestamp
                  }}
                />
              )
            }
            return (
              <MessageBubble
                role={msg.role}
                content={msg.content}
                timestamp={msg.timestamp}
                thinking={msg.thinking}
              />
            )
          }
          return (
            <div className="px-4 py-3">
              <div className="max-w-3xl mx-auto">
                <MessageBubble
                  role="assistant"
                  content={streamingContent}
                  isStreaming
                />
                <StreamingIndicator />
              </div>
            </div>
          )
        }}
        followOutput="smooth"
        style={{ height: '100%' }}
      />
    </div>
  )
}
