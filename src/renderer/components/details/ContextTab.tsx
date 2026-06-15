import { useState, useEffect } from 'react'
import { CONTEXT_FILES } from '../../utils/constants'
import { formatFileSize } from '../../utils/format'
import { File, Eye, Loader2 } from 'lucide-react'

interface ContextFileInfo {
  name: string
  size: number
  exists: boolean
  preview?: string
}

export function ContextTab() {
  const [files, setFiles] = useState<ContextFileInfo[]>([])
  const [loading, setLoading] = useState(true)
  const [previewFile, setPreviewFile] = useState<ContextFileInfo | null>(null)

  useEffect(() => {
    async function load() {
      setLoading(true)
      const paths = await window.openclaw.getPaths()

      // Parallelize all file reads to avoid sequential IPC round-trips
      const results = await Promise.all(
        CONTEXT_FILES.map(async (name) => {
          try {
            const filePath = `${paths.workspaceDir}/${name}`
            const content = await window.openclaw.readWorkspaceFile(filePath)
            return {
              name,
              size: content ? new Blob([content]).size : 0,
              exists: !!content,
              preview: content?.slice(0, 500) || undefined
            }
          } catch {
            return { name, size: 0, exists: false }
          }
        })
      )

      setFiles(results)
      setLoading(false)
    }
    load()
  }, [])

  if (loading) {
    return (
      <div className="flex items-center justify-center h-full">
        <Loader2 className="w-5 h-5 text-zinc-500 animate-spin" />
      </div>
    )
  }

  return (
    <div className="h-full overflow-y-auto">
      {previewFile && (
        <div className="border-b border-border p-3">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-medium text-zinc-300">{previewFile.name}</span>
            <button
              onClick={() => setPreviewFile(null)}
              className="text-[10px] text-zinc-500 hover:text-zinc-300"
            >
              关闭
            </button>
          </div>
          <pre className="text-xs text-zinc-400 whitespace-pre-wrap max-h-64 overflow-y-auto bg-surface-tertiary rounded p-2">
            {previewFile.preview || '(empty)'}
          </pre>
        </div>
      )}

      <div className="p-2">
        {files.map((file) => (
          <button
            key={file.name}
            onClick={() => file.exists && setPreviewFile(file)}
            className={`flex items-center gap-2 w-full px-2 py-1.5 rounded text-left transition-colors ${
              file.exists
                ? 'hover:bg-surface-tertiary cursor-pointer'
                : 'opacity-40 cursor-default'
            }`}
          >
            <File className={`w-3.5 h-3.5 flex-shrink-0 ${file.exists ? 'text-zinc-400' : 'text-zinc-600'}`} />
            <div className="flex-1 min-w-0">
              <div className="text-xs text-zinc-300 truncate">{file.name}</div>
              <div className="text-[10px] text-zinc-600">
                {file.exists ? formatFileSize(file.size) : 'not found'}
              </div>
            </div>
            {file.exists && (
              <Eye className="w-3 h-3 text-zinc-600" />
            )}
          </button>
        ))}
      </div>
    </div>
  )
}
