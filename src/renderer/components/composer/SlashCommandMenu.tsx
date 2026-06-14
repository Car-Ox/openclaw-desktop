import { useEffect, useRef } from 'react'
import { SLASH_COMMANDS } from '../../utils/constants'
import { Slash, CornerDownLeft } from 'lucide-react'

interface SlashCommandMenuProps {
  isOpen: boolean
  onSelect: (command: string) => void
  onClose: () => void
}

export function SlashCommandMenu({ isOpen, onSelect, onClose }: SlashCommandMenuProps) {
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!isOpen) return
    const handler = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose()
      }
    }
    document.addEventListener('keydown', handler)
    return () => document.removeEventListener('keydown', handler)
  }, [isOpen, onClose])

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        onClose()
      }
    }
    if (isOpen) {
      document.addEventListener('mousedown', handler)
    }
    return () => document.removeEventListener('mousedown', handler)
  }, [isOpen, onClose])

  if (!isOpen) return null

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center pb-32">
      <div
        ref={ref}
        className="w-full max-w-lg bg-surface-secondary border border-border rounded-xl shadow-2xl overflow-hidden animate-slide-up"
      >
        <div className="px-3 py-2 border-b border-border">
          <div className="flex items-center gap-1.5 text-xs text-zinc-500">
            <Slash className="w-3 h-3" />
            <span>斜杠命令</span>
          </div>
        </div>
        <div className="max-h-64 overflow-y-auto p-1">
          {SLASH_COMMANDS.map((cmd) => (
            <button
              key={cmd.name}
              onClick={() => onSelect(cmd.name)}
              className="flex items-center gap-3 w-full px-3 py-2 rounded-lg hover:bg-surface-hover text-left transition-colors group"
            >
              <div className="w-7 h-7 rounded-md bg-surface-tertiary border border-border flex items-center justify-center flex-shrink-0">
                <Slash className="w-3.5 h-3.5 text-zinc-400" />
              </div>
              <div className="flex-1 min-w-0">
                <div className="text-sm text-zinc-200">/{cmd.name}</div>
                <div className="text-xs text-zinc-500">{cmd.description}</div>
              </div>
              <CornerDownLeft className="w-3 h-3 text-zinc-600 opacity-0 group-hover:opacity-100 transition-opacity" />
            </button>
          ))}
        </div>
      </div>
    </div>
  )
}
