import { X, File, Puzzle } from 'lucide-react'
import type { ContextAttachment } from '../../types'

interface ContextPillsProps {
  attachments: ContextAttachment[]
  onRemove: (index: number) => void
}

export function ContextPills({ attachments, onRemove }: ContextPillsProps) {
  return (
    <div className="flex items-center gap-1.5 px-4 py-2 flex-wrap">
      {attachments.map((att, i) => (
        <span
          key={`${att.type}-${att.name}-${i}`}
          className="flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] bg-sky-500/10 text-sky-400 border border-sky-500/20"
        >
          {att.type === 'file' ? (
            <File className="w-3 h-3" />
          ) : (
            <Puzzle className="w-3 h-3" />
          )}
          <span>{att.name}</span>
          <button
            onClick={() => onRemove(i)}
            className="ml-0.5 hover:text-sky-300 transition-colors"
          >
            <X className="w-3 h-3" />
          </button>
        </span>
      ))}
    </div>
  )
}
