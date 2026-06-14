import { Slash, AtSign, DollarSign } from 'lucide-react'

interface ComposerToolbarProps {
  onSlash: () => void
  onFile: () => void
  onSkill: () => void
}

export function ComposerToolbar({ onSlash, onFile, onSkill }: ComposerToolbarProps) {
  return (
    <div className="flex items-center gap-1 mt-1.5">
      <button
        onClick={onSlash}
        className="flex items-center gap-1 px-2 py-0.5 rounded text-[11px] text-zinc-500 hover:text-zinc-300 hover:bg-surface-tertiary transition-colors"
        title="斜杠命令"
      >
        <Slash className="w-3 h-3" />
        <span>命令</span>
      </button>
      <button
        onClick={onFile}
        className="flex items-center gap-1 px-2 py-0.5 rounded text-[11px] text-zinc-500 hover:text-zinc-300 hover:bg-surface-tertiary transition-colors"
        title="添加文件"
      >
        <AtSign className="w-3 h-3" />
        <span>文件</span>
      </button>
      <button
        onClick={onSkill}
        className="flex items-center gap-1 px-2 py-0.5 rounded text-[11px] text-zinc-500 hover:text-zinc-300 hover:bg-surface-tertiary transition-colors"
        title="添加技能"
      >
        <DollarSign className="w-3 h-3" />
        <span>技能</span>
      </button>
    </div>
  )
}
