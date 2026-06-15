import { create } from 'zustand'

type RightTab = 'context' | 'session' | 'files'

interface UIState {
  sidebarCollapsed: boolean
  sidebarWidth: number
  rightPanelVisible: boolean
  rightPanelWidth: number
  activeRightTab: RightTab
  theme: 'dark' | 'light'
  initError: string | null

  toggleSidebar: () => void
  setSidebarWidth: (w: number) => void
  toggleRightPanel: () => void
  setRightPanelVisible: (v: boolean) => void
  setRightPanelWidth: (w: number) => void
  setActiveRightTab: (tab: RightTab) => void
  toggleTheme: () => void
  setTheme: (theme: 'dark' | 'light') => void
  setInitError: (error: string | null) => void
}

export const useUIStore = create<UIState>((set) => ({
  sidebarCollapsed: false,
  sidebarWidth: 280,
  rightPanelVisible: true,
  rightPanelWidth: 320,
  activeRightTab: 'context',
  theme: 'dark',
  initError: null,

  toggleSidebar: () => set((s) => ({ sidebarCollapsed: !s.sidebarCollapsed })),

  setSidebarWidth: (w) => set({ sidebarWidth: w }),

  toggleRightPanel: () => set((s) => ({ rightPanelVisible: !s.rightPanelVisible })),

  setRightPanelVisible: (v) => set({ rightPanelVisible: v }),

  setRightPanelWidth: (w) => set({ rightPanelWidth: w }),

  setActiveRightTab: (tab) => set({ activeRightTab: tab }),

  toggleTheme: () =>
    set((s) => ({ theme: s.theme === 'dark' ? 'light' : 'dark' })),

  setTheme: (theme) => set({ theme }),
  setInitError: (error: string | null) => set({ initError: error })
}))
