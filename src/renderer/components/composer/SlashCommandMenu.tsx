import { PickerOverlay } from './PickerOverlay'
import { SLASH_COMMANDS } from '../../utils/constants'
import { Slash, CornerDownLeft } from 'lucide-react'

interface SlashCommandMenuProps {
  isOpen: boolean
  onSelect: (command: string) => void
  onClose: () => void
}

export function SlashCommandMenu({ isOpen, onSelect, onClose }: SlashCommandMenuProps) {
  return (
    <PickerOverlay isOpen={isOpen} onClose={onClose}>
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
    </PickerOverlay>
  )
}
