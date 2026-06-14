import { create } from 'zustand'
import type { WorkspaceFile } from '../types'

interface WorkspaceState {
  files: WorkspaceFile[]
  selectedFile: WorkspaceFile | null
  previewContent: string | null
  isLoading: boolean
  error: string | null

  loadWorkspace: () => Promise<void>
  selectFile: (file: WorkspaceFile) => void
  loadFileContent: (path: string) => Promise<void>
  searchFiles: (query: string) => WorkspaceFile[]
  clearSelection: () => void
}

export const useWorkspaceStore = create<WorkspaceState>((set, get) => ({
  files: [],
  selectedFile: null,
  previewContent: null,
  isLoading: false,
  error: null,

  loadWorkspace: async () => {
    set({ isLoading: true, error: null })
    try {
      const files = await window.openclaw.listWorkspace()
      set({ files, isLoading: false })
    } catch (e) {
      set({ isLoading: false, error: (e as Error).message })
    }
  },

  selectFile: (file) => {
    set({ selectedFile: file })
    if (!file.isDirectory) {
      get().loadFileContent(file.path)
    }
  },

  loadFileContent: async (path: string) => {
    try {
      const content = await window.openclaw.readWorkspaceFile(path)
      set({ previewContent: content })
    } catch (e) {
      set({ previewContent: null })
    }
  },

  searchFiles: (query: string) => {
    const { files } = get()
    if (!query.trim()) return files

    const results: WorkspaceFile[] = []
    const search = (items: WorkspaceFile[]) => {
      for (const item of items) {
        if (item.name.toLowerCase().includes(query.toLowerCase())) {
          results.push(item)
        }
        if (item.children) search(item.children)
      }
    }
    search(files)
    return results
  },

  clearSelection: () => set({ selectedFile: null, previewContent: null })
}))
