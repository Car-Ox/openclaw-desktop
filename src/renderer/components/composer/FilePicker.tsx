import { useEffect, useRef, useState, useMemo } from 'react'
import { useWorkspaceStore } from '../../stores/workspace-store'
import { AtSign, File, Folder, CornerDownLeft } from 'lucide-react'
import type { WorkspaceFile as WFile } from '../../types'

interface FilePickerProps {
  isOpen: boolean
  onSelect: (file: { name: string; path: string }) => void
  onClose: () => void
}

export function FilePicker({ isOpen, onSelect, onClose }: FilePickerProps) {
  const ref = useRef<HTMLDivElement>(null)
  const [query, setQuery] = useState('')
  const files = useWorkspaceStore((s) => s.files)

  useEffect(() => {
    if (!isOpen) return
    setQuery('')
    const handler = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    document.addEventListener('keydown', handler)
    return () => document.removeEventListener('keydown', handler)
  }, [isOpen, onClose])

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) onClose()
    }
    if (isOpen) document.addEventListener('mousedown', handler)
    return () => document.removeEventListener('mousedown', handler)
  }, [isOpen, onClose])

  const filtered = useMemo(() => {
    if (!query.trim()) return flattenFiles(files)
    const q = query.toLowerCase()
    return flattenFiles(files).filter((f) => f.name.toLowerCase().includes(q))
  }, [files, query])

  if (!isOpen) return null

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center pb-32">
      <div
        ref={ref}
        className="w-full max-w-lg bg-surface-secondary border border-border rounded-xl shadow-2xl overflow-hidden animate-slide-up"
      >
        <div className="px-3 py-2 border-b border-border">
          <div className="flex items-center gap-1.5 text-xs text-zinc-500">
            <AtSign className="w-3 h-3" />
            <span>搜索工作区文件</span>
          </div>
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="输入文件名..."
            className="w-full bg-transparent text-sm text-zinc-200 placeholder-zinc-500 mt-1 focus:outline-none"
            autoFocus
          />
        </div>
        <div className="max-h-64 overflow-y-auto p-1">
          {filtered.length === 0 ? (
            <div className="px-3 py-4 text-center text-xs text-zinc-500">未找到文件</div>
          ) : (
            filtered.slice(0, 20).map((file) => (
              <button
                key={file.path}
                onClick={() => onSelect({ name: file.name, path: file.path })}
                className="flex items-center gap-3 w-full px-3 py-2 rounded-lg hover:bg-surface-hover text-left transition-colors group"
              >
                {file.isDirectory ? (
                  <Folder className="w-4 h-4 text-amber-400 flex-shrink-0" />
                ) : (
                  <File className="w-4 h-4 text-zinc-400 flex-shrink-0" />
                )}
                <span className="text-sm text-zinc-300 truncate">{file.name}</span>
                <CornerDownLeft className="w-3 h-3 text-zinc-600 opacity-0 group-hover:opacity-100 transition-opacity ml-auto flex-shrink-0" />
              </button>
            ))
          )}
        </div>
      </div>
    </div>
  )
}

function flattenFiles(files: WFile[]): WFile[] {
  const result: WFile[] = []
  const walk = (items: WFile[]) => {
    for (const item of items) {
      result.push(item)
      if (item.children) walk(item.children)
    }
  }
  walk(files)
  return result
}
