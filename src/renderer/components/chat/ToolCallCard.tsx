import { useState } from 'react'
import type { ToolCall } from '../../types'
import { Wrench, ChevronDown, ChevronRight, Check, X, Loader2 } from 'lucide-react'

interface ToolCallCardProps {
  toolCall: ToolCall
}

export function ToolCallCard({ toolCall }: ToolCallCardProps) {
  const [isExpanded, setIsExpanded] = useState(false)

  const isCompleted = !!toolCall.result || !!toolCall.error
  const isError = !!toolCall.error
  const isRunning = !isCompleted

  return (
    <div className="px-4 py-2">
      <div className="max-w-3xl mx-auto">
        <div className="tool-call-enter bg-surface-tertiary border border-border rounded-lg overflow-hidden">
          {/* Header */}
          <button
            onClick={() => setIsExpanded(!isExpanded)}
            className="flex items-center gap-2 w-full px-3 py-2 text-left hover:bg-surface-hover/50 transition-colors"
          >
            {isRunning ? (
              <Loader2 className="w-3.5 h-3.5 text-amber-400 animate-spin" />
            ) : isError ? (
              <X className="w-3.5 h-3.5 text-red-400" />
            ) : (
              <Check className="w-3.5 h-3.5 text-emerald-400" />
            )}
            <Wrench className="w-3.5 h-3.5 text-zinc-400" />
            <span className="text-xs font-medium text-zinc-300">{toolCall.name}</span>
            <span className="text-[10px] text-zinc-600">
              {isRunning ? 'running...' : isError ? 'error' : 'completed'}
            </span>
            <span className="ml-auto">
              {isExpanded ? (
                <ChevronDown className="w-3.5 h-3.5 text-zinc-500" />
              ) : (
                <ChevronRight className="w-3.5 h-3.5 text-zinc-500" />
              )}
            </span>
          </button>

          {/* Expanded content */}
          {isExpanded && (
            <div className="border-t border-border px-3 py-2 space-y-2">
              {/* Params */}
              <div>
                <div className="text-[10px] font-medium text-zinc-500 uppercase mb-1">Arguments</div>
                <pre className="text-xs text-zinc-400 bg-surface rounded p-2 overflow-x-auto max-h-32">
                  {JSON.stringify(toolCall.params, null, 2)}
                </pre>
              </div>

              {/* Result */}
              {toolCall.result && (
                <div>
                  <div className="text-[10px] font-medium text-zinc-500 uppercase mb-1">Result</div>
                  <pre className="text-xs text-zinc-400 bg-surface rounded p-2 overflow-x-auto max-h-48 whitespace-pre-wrap">
                    {toolCall.result}
                  </pre>
                </div>
              )}

              {/* Error */}
              {toolCall.error && (
                <div>
                  <div className="text-[10px] font-medium text-red-400 uppercase mb-1">Error</div>
                  <pre className="text-xs text-red-400 bg-red-500/5 rounded p-2 overflow-x-auto max-h-32">
                    {toolCall.error}
                  </pre>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
