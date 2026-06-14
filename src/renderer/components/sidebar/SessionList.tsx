import { useMemo } from 'react'
import { Virtuoso } from 'react-virtuoso'
import { useSessionStore } from '../../stores/session-store'
import { useConfigStore } from '../../stores/config-store'
import { SessionItem } from './SessionItem'
import { SessionGroup } from './SessionGroup'
import { formatRelativeDate } from '../../utils/format'
import type { SessionMeta } from '../../types'

interface SessionListProps {
  searchQuery: string
}

export function SessionList({ searchQuery }: SessionListProps) {
  const sessions = useSessionStore((s) => s.sessions)
  const activeId = useSessionStore((s) => s.activeSessionId)
  const setActiveSession = useSessionStore((s) => s.setActiveSession)
  const loadMessages = useSessionStore((s) => s.loadMessages)
  const deleteSession = useSessionStore((s) => s.deleteSession)
  const models = useConfigStore((s) => s.models)

  const filtered = useMemo(() => {
    if (!searchQuery.trim()) return sessions
    const q = searchQuery.toLowerCase()
    return sessions.filter(
      (s) =>
        s.title.toLowerCase().includes(q) ||
        s.id.toLowerCase().includes(q) ||
        s.channel?.toLowerCase().includes(q)
    )
  }, [sessions, searchQuery])

  const grouped = useMemo(() => {
    const groups: { label: string; sessions: SessionMeta[] }[] = []
    const now = new Date()
    const dayMs = 86400000

    for (const session of filtered) {
      const date = new Date(session.updatedAt || session.createdAt)
      const diff = now.getTime() - date.getTime()

      let label: string
      if (diff < dayMs && date.getDate() === now.getDate()) {
        label = '今天'
      } else if (diff < 2 * dayMs && date.getDate() === now.getDate() - 1) {
        label = '昨天'
      } else if (diff < 7 * dayMs) {
        label = '本周'
      } else if (diff < 30 * dayMs) {
        label = '本月'
      } else {
        label = '更早'
      }

      let group = groups.find((g) => g.label === label)
      if (!group) {
        group = { label, sessions: [] }
        groups.push(group)
      }
      group.sessions.push(session)
    }

    return groups
  }, [filtered])

  const handleSelect = (id: string) => {
    setActiveSession(id)
    loadMessages(id)
  }

  // Flatten for Virtuoso
  const items = useMemo(() => {
    const result: Array<{ type: 'group'; label: string } | { type: 'session'; session: SessionMeta }> = []
    for (const group of grouped) {
      result.push({ type: 'group', label: group.label })
      for (const session of group.sessions) {
        result.push({ type: 'session', session })
      }
    }
    return result
  }, [grouped])

  if (filtered.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center h-full text-zinc-500 text-xs px-4 text-center">
        <p>暂无会话</p>
        <p className="mt-1">点击 + 创建新对话</p>
      </div>
    )
  }

  return (
    <Virtuoso
      data={items}
      computeItemKey={(_, item) =>
        item.type === 'group' ? `group-${item.label}` : `session-${item.session.id}`
      }
      itemContent={(_, item) => {
        if (item.type === 'group') {
          return <SessionGroup label={item.label} />
        }
        return (
          <SessionItem
            session={item.session}
            isActive={item.session.id === activeId}
            modelAlias={models.find((m) => m.model === item.session.model)?.name}
            onSelect={() => handleSelect(item.session.id)}
            onDelete={() => deleteSession(item.session.id)}
          />
        )
      }}
      style={{ height: '100%' }}
    />
  )
}
