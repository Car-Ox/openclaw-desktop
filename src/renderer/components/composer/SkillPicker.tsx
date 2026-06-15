import { useState, useMemo } from 'react'
import { PickerOverlay } from './PickerOverlay'
import { useConfigStore } from '../../stores/config-store'
import { DollarSign, Puzzle, CornerDownLeft } from 'lucide-react'

interface SkillPickerProps {
  isOpen: boolean
  onSelect: (skill: string) => void
  onClose: () => void
}

export function SkillPicker({ isOpen, onSelect, onClose }: SkillPickerProps) {
  const [query, setQuery] = useState('')
  const skills = useConfigStore((s) => s.installedSkills)

  const filtered = useMemo(() => {
    if (!query.trim()) return skills
    const q = query.toLowerCase()
    return skills.filter((s) => s.toLowerCase().includes(q))
  }, [skills, query])

  // Reset query on close
  const handleClose = () => {
    setQuery('')
    onClose()
  }

  return (
    <PickerOverlay isOpen={isOpen} onClose={handleClose}>
      <div className="px-3 py-2 border-b border-border">
        <div className="flex items-center gap-1.5 text-xs text-zinc-500">
          <DollarSign className="w-3 h-3" />
          <span>搜索技能</span>
        </div>
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="输入技能名..."
          className="w-full bg-transparent text-sm text-zinc-200 placeholder-zinc-500 mt-1 focus:outline-none"
          autoFocus
        />
      </div>
      <div className="max-h-64 overflow-y-auto p-1">
        {filtered.length === 0 ? (
          <div className="px-3 py-4 text-center text-xs text-zinc-500">未找到技能</div>
        ) : (
          filtered.slice(0, 20).map((skill) => (
            <button
              key={skill}
              onClick={() => onSelect(skill)}
              className="flex items-center gap-3 w-full px-3 py-2 rounded-lg hover:bg-surface-hover text-left transition-colors group"
            >
              <div className="w-7 h-7 rounded-md bg-surface-tertiary border border-border flex items-center justify-center flex-shrink-0">
                <Puzzle className="w-3.5 h-3.5 text-emerald-400" />
              </div>
              <span className="text-sm text-zinc-300">{skill}</span>
              <CornerDownLeft className="w-3 h-3 text-zinc-600 opacity-0 group-hover:opacity-100 transition-opacity ml-auto" />
            </button>
          ))
        )}
      </div>
    </PickerOverlay>
  )
}
