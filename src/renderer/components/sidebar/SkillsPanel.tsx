import { useState } from 'react'
import { useConfigStore } from '../../stores/config-store'
import { ChevronDown, ChevronRight, Puzzle } from 'lucide-react'

export function SkillsPanel() {
  const [isExpanded, setIsExpanded] = useState(false)
  const skills = useConfigStore((s) => s.installedSkills)

  if (skills.length === 0) return null

  return (
    <div className="border-t border-border">
      <button
        onClick={() => setIsExpanded(!isExpanded)}
        className="flex items-center gap-2 w-full px-3 py-2 text-xs text-zinc-400 hover:text-zinc-200 hover:bg-surface-tertiary/50 transition-colors"
      >
        {isExpanded ? (
          <ChevronDown className="w-3 h-3" />
        ) : (
          <ChevronRight className="w-3 h-3" />
        )}
        <Puzzle className="w-3 h-3" />
        <span>技能</span>
        <span className="text-zinc-600 ml-auto">{skills.length}</span>
      </button>

      {isExpanded && (
        <div className="max-h-40 overflow-y-auto">
          {skills.map((skill) => (
            <div
              key={skill}
              className="flex items-center gap-2 px-6 py-1.5 text-xs text-zinc-400 hover:bg-surface-tertiary/50 cursor-pointer"
            >
              <div className="w-1.5 h-1.5 rounded-full bg-emerald-500/60" />
              <span className="truncate">{skill}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
