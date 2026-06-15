import { useState, useRef, useEffect, memo } from 'react'
import { useSessionStore } from '../../stores/session-store'
import { formatRelativeDate } from '../../utils/format'
import { truncate } from '../../utils/format'
import { MessageSquare, Trash2, Pencil, Check, X } from 'lucide-react'
import type { SessionMeta } from '../../types'

interface SessionItemProps {
  session: SessionMeta
  isActive: boolean
  modelAlias?: string
  onSelect: () => void
  onDelete: () => void
}

// Simple channel icon (we don't have a Feishu icon in lucide, use generic)
function ChannelIcon({ channel }: { channel?: string }) {
  if (!channel) return <MessageSquare className="w-3 h-3 text-zinc-500" />
  // Return generic message icon for most channels
  return <MessageSquare className="w-3 h-3 text-emerald-400" />
}

export const SessionItem = memo(function SessionItem({ session, isActive, modelAlias: _modelAlias, onSelect, onDelete }: SessionItemProps) {
  const [isEditing, setIsEditing] = useState(false)
  const [editTitle, setEditTitle] = useState(session.title)
  const [showDelete, setShowDelete] = useState(false)
  const deleteTimerRef = useRef<ReturnType<typeof setTimeout>>()
  const renameSession = useSessionStore((s) => s.renameSession)

  // Clean up delete confirm timeout on unmount
  useEffect(() => {
    return () => {
      if (deleteTimerRef.current) {
        clearTimeout(deleteTimerRef.current)
      }
    }
  }, [])

  const handleRename = async () => {
    const trimmed = editTitle.trim()
    if (trimmed && trimmed !== session.title) {
      await renameSession(session.id, trimmed)
    }
    setIsEditing(false)
  }

  const handleCancelEdit = () => {
    setEditTitle(session.title)
    setIsEditing(false)
  }

  const handleDelete = (e: React.MouseEvent) => {
    e.stopPropagation()
    if (showDelete) {
      // Clear timeout before deleting
      if (deleteTimerRef.current) {
        clearTimeout(deleteTimerRef.current)
        deleteTimerRef.current = undefined
      }
      onDelete()
      setShowDelete(false)
    } else {
      setShowDelete(true)
      deleteTimerRef.current = setTimeout(() => setShowDelete(false), 3000)
    }
  }

  return (
    <div
      onClick={onSelect}
      className={`group flex items-center gap-2 px-3 py-2 cursor-pointer transition-colors border-l-2 ${
        isActive
          ? 'bg-surface-tertiary border-l-sky-500'
          : 'border-l-transparent hover:bg-surface-tertiary/50'
      }`}
    >
      <ChannelIcon channel={session.channel} />

      <div className="flex-1 min-w-0">
        {isEditing ? (
          <div className="flex items-center gap-1">
            <input
              value={editTitle}
              onChange={(e) => setEditTitle(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') handleRename()
                if (e.key === 'Escape') handleCancelEdit()
              }}
              className="flex-1 bg-surface border border-border rounded px-1 py-0.5 text-xs text-zinc-200 focus:outline-none focus:border-sky-500"
              autoFocus
              onClick={(e) => e.stopPropagation()}
            />
            <button onClick={handleRename} className="text-emerald-400 hover:text-emerald-300">
              <Check className="w-3 h-3" />
            </button>
            <button onClick={handleCancelEdit} className="text-zinc-400 hover:text-zinc-200">
              <X className="w-3 h-3" />
            </button>
          </div>
        ) : (
          <div className="text-xs text-zinc-300 truncate" title={session.title}>
            {truncate(session.title, 30)}
          </div>
        )}
        <div className="flex items-center gap-1.5 mt-0.5">
          <span className="text-[10px] text-zinc-500">
            {formatRelativeDate(session.updatedAt || session.createdAt)}
          </span>
          {session.messageCount ? (
            <span className="text-[10px] text-zinc-600">{session.messageCount} 条消息</span>
          ) : null}
        </div>
      </div>

      <div className="flex items-center gap-0.5 opacity-0 group-hover:opacity-100 transition-opacity">
        <button
          onClick={(e) => { e.stopPropagation(); setIsEditing(true) }}
          className="p-1 hover:bg-surface-hover rounded text-zinc-500 hover:text-zinc-300"
          title="重命名"
        >
          <Pencil className="w-3 h-3" />
        </button>
        <button
          onClick={handleDelete}
          className={`p-1 rounded transition-colors ${
            showDelete
              ? 'bg-red-500/20 text-red-400'
              : 'hover:bg-surface-hover text-zinc-500 hover:text-red-400'
          }`}
          title={showDelete ? '确认删除' : '删除'}
        >
          <Trash2 className="w-3 h-3" />
        </button>
      </div>
    </div>
  )
})
