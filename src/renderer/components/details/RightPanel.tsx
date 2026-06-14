import { useUIStore } from '../../stores/ui-store'
import { ContextTab } from './ContextTab'
import { SessionTab } from './SessionTab'
import { FilesTab } from './FilesTab'
import { X } from 'lucide-react'

const TABS = [
  { id: 'context', label: '上下文' },
  { id: 'session', label: '会话' },
  { id: 'files', label: '文件' }
] as const

export function RightPanel() {
  const visible = useUIStore((s) => s.rightPanelVisible)
  const activeTab = useUIStore((s) => s.activeRightTab)
  const setActiveTab = useUIStore((s) => s.setActiveRightTab)
  const setVisible = useUIStore((s) => s.setRightPanelVisible)

  if (!visible) return null

  return (
    <div className="flex flex-col h-full bg-surface-secondary border-l border-border animate-fade-in">
      {/* Tab bar */}
      <div className="flex items-center border-b border-border">
        {TABS.map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id as typeof activeTab)}
            className={`flex-1 py-2 text-xs font-medium transition-colors border-b-2 ${
              activeTab === tab.id
                ? 'text-zinc-200 border-sky-500'
                : 'text-zinc-500 border-transparent hover:text-zinc-400'
            }`}
          >
            {tab.label}
          </button>
        ))}
        <button
          onClick={() => setVisible(false)}
          className="p-2 text-zinc-500 hover:text-zinc-300 transition-colors"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* Content */}
      <div className="flex-1 overflow-hidden">
        {activeTab === 'context' && <ContextTab />}
        {activeTab === 'session' && <SessionTab />}
        {activeTab === 'files' && <FilesTab />}
      </div>
    </div>
  )
}
