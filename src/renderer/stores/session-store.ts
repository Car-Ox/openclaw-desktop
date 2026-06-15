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
      // loadSession now returns typed ChatMessage[] — no double-mapping needed
      const messages = await window.openclaw.loadSession(sessionId) as ChatMessage[]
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
