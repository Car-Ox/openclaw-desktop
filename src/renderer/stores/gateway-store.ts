import { create } from 'zustand'
import type { GatewayStatus } from '../types'

interface GatewayState {
  status: GatewayStatus
  isStreaming: boolean
  streamingContent: string
  streamingThinking: string
  latency: number | null

  setStatus: (status: GatewayStatus) => void
  setLatency: (latency: number | null) => void
  appendStreamToken: (token: string) => void
  appendThinkingToken: (token: string) => void
  startStreaming: () => void
  stopStreaming: () => void
  resetStreaming: () => void
}

export const useGatewayStore = create<GatewayState>((set) => ({
  status: 'disconnected',
  isStreaming: false,
  streamingContent: '',
  streamingThinking: '',
  latency: null,

  setStatus: (status) => set({ status }),

  setLatency: (latency) => set({ latency }),

  appendStreamToken: (token) =>
    set((s) => ({ streamingContent: s.streamingContent + token })),

  appendThinkingToken: (token) =>
    set((s) => ({ streamingThinking: s.streamingThinking + token })),

  startStreaming: () =>
    set({ isStreaming: true, streamingContent: '', streamingThinking: '' }),

  stopStreaming: () =>
    set({ isStreaming: false }),

  resetStreaming: () =>
    set({ streamingContent: '', streamingThinking: '', isStreaming: false })
}))
