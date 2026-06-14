import { useState, useEffect } from 'react'
import { useWorkspaceStore } from '../../stores/workspace-store'
import { formatFileSize } from '../../utils/format'
import { Folder, File, ChevronRight, ChevronDown, Loader2 } from 'lucide-react'
import type { WorkspaceFile } from '../../types'

export function FilesTab() {
  const files = useWorkspaceStore((s) => s.files)
  const loadWorkspace = useWorkspaceStore((s) => s.loadWorkspace)
  const selectFile = useWorkspaceStore((s) => s.selectFile)
  const selectedFile = useWorkspaceStore((s) => s.selectedFile)
  const previewContent = useWorkspaceStore((s) => s.previewContent)
  const isLoading = useWorkspaceStore((s) => s.isLoading)
  const [expandedDirs, setExpandedDirs] = useState<Set<string>>(new Set())

  useEffect(() => {
    loadWorkspace()
  }, [loadWorkspace])

  const toggleDir = (path: string) => {
    setExpandedDirs((prev) => {
      const next = new Set(prev)
      if (next.has(path)) next.delete(path)
      else next.add(path)
      return next
    })
  }

  const renderTree = (items: WorkspaceFile[], depth: number = 0) => {
    return items.map((file) => (
      <div key={file.path}>
        <button
          onClick={() => {
            if (file.isDirectory) {
              toggleDir(file.path)
            } else {
              selectFile(file)
            }
          }}
          className={`flex items-center gap-1.5 w-full px-2 py-1 text-left hover:bg-surface-tertiary transition-colors rounded ${
            selectedFile?.path === file.path ? 'bg-surface-tertiary' : ''
          }`}
          style={{ paddingLeft: `${8 + depth * 16}px` }}
        >
          {file.isDirectory ? (
            <>
              {expandedDirs.has(file.path) ? (
                <ChevronDown className="w-3 h-3 text-zinc-500 flex-shrink-0" />
              ) : (
                <ChevronRight className="w-3 h-3 text-zinc-500 flex-shrink-0" />
              )}
              <Folder className="w-3.5 h-3.5 text-amber-400 flex-shrink-0" />
            </>
          ) : (
            <>
              <span className="w-3 flex-shrink-0" />
              <File className="w-3.5 h-3.5 text-zinc-400 flex-shrink-0" />
            </>
          )}
          <span className="text-xs text-zinc-300 truncate">{file.name}</span>
          {!file.isDirectory && (
            <span className="text-[10px] text-zinc-600 ml-auto flex-shrink-0">
              {formatFileSize(file.size)}
            </span>
          )}
        </button>
        {file.isDirectory && file.children && expandedDirs.has(file.path) && (
          <div>{renderTree(file.children, depth + 1)}</div>
        )}
      </div>
    ))
  }

  return (
    <div className="h-full flex flex-col">
      {/* File tree */}
      <div className="flex-1 overflow-y-auto p-1">
        {isLoading ? (
          <div className="flex items-center justify-center h-full">
            <Loader2 className="w-5 h-5 text-zinc-500 animate-spin" />
          </div>
        ) : files.length === 0 ? (
          <div className="flex items-center justify-center h-full text-xs text-zinc-500">
            工作区为空
          </div>
        ) : (
          renderTree(files)
        )}
      </div>

      {/* Preview */}
      {selectedFile && previewContent !== null && (
        <div className="border-t border-border h-48 flex-shrink-0">
          <div className="flex items-center justify-between px-3 py-1.5 bg-surface-tertiary border-b border-border">
            <span className="text-[11px] text-zinc-400 truncate">{selectedFile.name}</span>
            <span className="text-[10px] text-zinc-600">{formatFileSize(selectedFile.size)}</span>
          </div>
          <pre className="p-3 text-xs text-zinc-400 overflow-auto h-full whitespace-pre-wrap">
            {previewContent || '(empty)'}
          </pre>
        </div>
      )}
    </div>
  )
}
