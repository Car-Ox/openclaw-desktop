import { create } from 'zustand'
import type { SessionMeta, ChatMessage } from '../types'

interface SessionState {
  sessions: SessionMeta[]
  activeSessionId: string | null
  messages: ChatMessage[]
  isLoading: boolean
  error: string | null

  setSessions: (sessions: SessionMeta[]) => void
  setActiveSession: (id: string | null) => void
  setMessages: (messages: ChatMessage[]) => void
  addMessage: (message: ChatMessage) => void
  setLoading: (loading: boolean) => void
  setError: (error: string | null) => void

  loadSessions: () => Promise<void>
  loadMessages: (sessionId: string) => Promise<void>
  createSession: () => Promise<SessionMeta | null>
  deleteSession: (id: string) => Promise<void>
  renameSession: (id: string, title: string) => Promise<void>
}

export const useSessionStore = create<SessionState>((set, get) => ({
  sessions: [],
  activeSessionId: null,
  messages: [],
  isLoading: false,
  error: null,

  setSessions: (sessions) => set({ sessions }),

  setActiveSession: (id) => set({ activeSessionId: id }),

  setMessages: (messages) => set({ messages }),

  addMessage: (message) =>
    set((s) => ({ messages: [...s.messages, message] })),

  setLoading: (isLoading) => set({ isLoading }),

  setError: (error) => set({ error }),

  loadSessions: async () => {
    set({ isLoading: true, error: null })
    try {
      const sessions = await window.openclaw.listSessions()
      set({ sessions, isLoading: false })
    } catch (e) {
      set({ isLoading: false, error: (e as Error).message })
    }
  },

  loadMessages: async (sessionId: string) => {
    set({ isLoading: true })
    try {
      const raw = await window.openclaw.loadSession(sessionId)
      const messages: ChatMessage[] = (raw as Record<string, unknown>[]).map((item, idx) => {
        const type = item.type as string

        if (type === 'model_change') {
          return {
            id: (item.id as string) || `msg-${idx}`,
            role: 'system' as const,
            content: '',
            timestamp: (item.timestamp as string) || '',
            modelChange: {
              from: '',
              to: (item.modelId as string) || ''
            }
          }
        }

        if (type === 'thinking_level_change') {
          return {
            id: (item.id as string) || `msg-${idx}`,
            role: 'system' as const,
            content: `Thinking level: ${item.thinkingLevel}`,
            timestamp: (item.timestamp as string) || ''
          }
        }

        if (type === 'session') {
          return {
            id: (item.id as string) || `msg-${idx}`,
            role: 'system' as const,
            content: '',
            timestamp: (item.timestamp as string) || ''
          }
        }

        if (type === 'custom') {
          return {
            id: (item.id as string) || `msg-${idx}`,
            role: 'system' as const,
            content: '',
            timestamp: (item.timestamp as string) || ''
          }
        }

        // Regular message or fallback
        const role = (item.role as ChatMessage['role']) || 'user'
        const content = typeof item.content === 'string'
          ? item.content
          : JSON.stringify(item.content)

        return {
          id: (item.id as string) || `msg-${idx}-${Date.now()}`,
          role,
          content,
          timestamp: (item.timestamp as string) || '',
          toolCalls: item.toolCalls as ChatMessage['toolCalls'] | undefined,
          thinking: item.thinking as string | undefined,
          modelChange: item.modelChange as ChatMessage['modelChange'] | undefined,
          toolCallId: item.toolCallId as string | undefined,
          toolName: item.toolName as string | undefined,
          isError: item.isError as boolean | undefined,
          usage: item.usage as ChatMessage['usage'] | undefined
        }
      })
      set({ messages, isLoading: false, activeSessionId: sessionId })
    } catch (e) {
      set({ messages: [], isLoading: false, error: (e as Error).message })
    }
  },

  createSession: async () => {
    try {
      const session = await window.openclaw.createSession()
      set((s) => ({ sessions: [session, ...s.sessions] }))
      return session
    } catch (e) {
      set({ error: (e as Error).message })
      return null
    }
  },

  deleteSession: async (id: string) => {
    try {
      await window.openclaw.deleteSession(id)
      set((s) => ({
        sessions: s.sessions.filter((sess) => sess.id !== id),
        activeSessionId: s.activeSessionId === id ? null : s.activeSessionId,
        messages: s.activeSessionId === id ? [] : s.messages
      }))
    } catch (e) {
      set({ error: (e as Error).message })
    }
  },

  renameSession: async (id: string, title: string) => {
    try {
      await window.openclaw.renameSession(id, title)
      set((s) => ({
        sessions: s.sessions.map((sess) =>
          sess.id === id ? { ...sess, title } : sess
        )
      }))
    } catch (e) {
      set({ error: (e as Error).message })
    }
  }
}))
