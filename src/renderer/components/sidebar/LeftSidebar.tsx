import { useState } from 'react'
import { useSessionStore } from '../../stores/session-store'
import { useUIStore } from '../../stores/ui-store'
import { SessionList } from './SessionList'
import { SkillsPanel } from './SkillsPanel'
import { Plus, Search, PanelLeftClose, PanelLeft } from 'lucide-react'

export function LeftSidebar() {
  const [searchQuery, setSearchQuery] = useState('')
  const collapsed = useUIStore((s) => s.sidebarCollapsed)
  const toggleSidebar = useUIStore((s) => s.toggleSidebar)
  const createSession = useSessionStore((s) => s.createSession)
  const loadMessages = useSessionStore((s) => s.loadMessages)
  const setActiveSession = useSessionStore((s) => s.setActiveSession)

  const handleNewSession = async () => {
    const session = await createSession()
    if (session) {
      setActiveSession(session.id)
      loadMessages(session.id)
    }
  }

  if (collapsed) {
    return (
      <div className="flex flex-col items-center w-12 bg-surface-secondary border-r border-border flex-shrink-0 py-2 gap-2">
        <button
          onClick={toggleSidebar}
          className="p-2 hover:bg-surface-hover rounded text-zinc-400 hover:text-zinc-200 transition-colors"
          title="展开侧边栏"
        >
          <PanelLeft className="w-4 h-4" />
        </button>
        <button
          onClick={handleNewSession}
          className="p-2 hover:bg-surface-hover rounded text-zinc-400 hover:text-sky-400 transition-colors"
          title="新对话"
        >
          <Plus className="w-4 h-4" />
        </button>
      </div>
    )
  }

  return (
    <div className="flex flex-col h-full bg-surface-secondary border-r border-border">
      {/* Header */}
      <div className="flex items-center justify-between px-3 py-2.5 border-b border-border">
        <span className="text-xs font-medium text-zinc-400 uppercase tracking-wider">会话</span>
        <div className="flex items-center gap-1">
          <button
            onClick={handleNewSession}
            className="p-1 hover:bg-surface-hover rounded text-zinc-400 hover:text-sky-400 transition-colors"
            title="新对话"
          >
            <Plus className="w-3.5 h-3.5" />
          </button>
          <button
            onClick={toggleSidebar}
            className="p-1 hover:bg-surface-hover rounded text-zinc-400 hover:text-zinc-200 transition-colors"
            title="收起侧边栏"
          >
            <PanelLeftClose className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Search */}
      <div className="px-2 py-2">
        <div className="relative">
          <Search className="absolute left-2 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-zinc-500" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="搜索会话..."
            className="w-full bg-surface-tertiary border border-border rounded-md pl-7 pr-2 py-1.5 text-xs text-zinc-200 placeholder-zinc-500 focus:outline-none focus:border-sky-500/50 transition-colors"
          />
        </div>
      </div>

      {/* Session list */}
      <div className="flex-1 overflow-hidden">
        <SessionList searchQuery={searchQuery} />
      </div>

      {/* Skills */}
      <SkillsPanel />
    </div>
  )
}
