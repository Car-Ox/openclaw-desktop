import { useState } from 'react'
import { useSessionStore } from '../../stores/session-store'
import { useConfigStore } from '../../stores/config-store'
import { useUIStore } from '../../stores/ui-store'
import { Pencil, Check, X, PanelRightClose, PanelRight } from 'lucide-react'

export function ChatHeader() {
  const activeId = useSessionStore((s) => s.activeSessionId)
  const sessions = useSessionStore((s) => s.sessions)
  const renameSession = useSessionStore((s) => s.renameSession)
  const models = useConfigStore((s) => s.models)
  const rightPanelVisible = useUIStore((s) => s.rightPanelVisible)
  const toggleRightPanel = useUIStore((s) => s.toggleRightPanel)

  const activeSession = sessions.find((s) => s.id === activeId)
  const activeModel = models[0]?.name || 'deepseek-v4-pro'

  const [isEditing, setIsEditing] = useState(false)
  const [editTitle, setEditTitle] = useState('')

  const startEdit = () => {
    if (!activeSession) return
    setEditTitle(activeSession.title)
    setIsEditing(true)
  }

  const handleRename = async () => {
    if (!activeSession || !editTitle.trim()) return
    await renameSession(activeSession.id, editTitle.trim())
    setIsEditing(false)
  }

  const handleCancel = () => {
    setIsEditing(false)
  }

  return (
    <div className="flex items-center justify-between h-10 px-4 border-b border-border bg-surface-secondary/50 flex-shrink-0">
      <div className="flex items-center gap-2 min-w-0">
        {activeSession ? (
          isEditing ? (
            <div className="flex items-center gap-1">
              <input
                value={editTitle}
                onChange={(e) => setEditTitle(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') handleRename()
                  if (e.key === 'Escape') handleCancel()
                }}
                className="bg-surface border border-border rounded px-1.5 py-0.5 text-sm text-zinc-200 focus:outline-none focus:border-sky-500 w-48"
                autoFocus
              />
              <button onClick={handleRename} className="text-emerald-400 hover:text-emerald-300">
                <Check className="w-3.5 h-3.5" />
              </button>
              <button onClick={handleCancel} className="text-zinc-400 hover:text-zinc-200">
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          ) : (
            <div className="flex items-center gap-2 min-w-0 group">
              <h1
                className="text-sm font-medium text-zinc-200 truncate cursor-pointer hover:text-zinc-100"
                onClick={startEdit}
                title="点击重命名"
              >
                {activeSession.title}
              </h1>
              <button
                onClick={startEdit}
                className="p-0.5 hover:bg-surface-hover rounded text-zinc-600 hover:text-zinc-400 opacity-0 group-hover:opacity-100 transition-opacity"
              >
                <Pencil className="w-3 h-3" />
              </button>
            </div>
          )
        ) : (
          <h1 className="text-sm font-medium text-zinc-500">OpenClaw Desktop</h1>
        )}
      </div>

      <div className="flex items-center gap-2">
        {activeSession && (
          <span className="text-[11px] px-2 py-0.5 rounded-full bg-surface-tertiary text-zinc-400 border border-border">
            {activeModel}
          </span>
        )}
        <button
          onClick={toggleRightPanel}
          className={`p-1.5 rounded transition-colors ${
            rightPanelVisible
              ? 'bg-surface-tertiary text-zinc-300'
              : 'hover:bg-surface-hover text-zinc-500 hover:text-zinc-300'
          }`}
          title={rightPanelVisible ? '隐藏详情' : '显示详情'}
        >
          {rightPanelVisible ? (
            <PanelRightClose className="w-4 h-4" />
          ) : (
            <PanelRight className="w-4 h-4" />
          )}
        </button>
      </div>
    </div>
  )
}
