import { useState, useEffect } from 'react'
import { useUIStore } from '../../stores/ui-store'
import { Minus, Square, X, Monitor, Sun, Moon } from 'lucide-react'

export function TitleBar() {
  const [isMaximized, setIsMaximized] = useState(false)
  const theme = useUIStore((s) => s.theme)
  const toggleTheme = useUIStore((s) => s.toggleTheme)

  useEffect(() => {
    window.openclaw.isMaximized().then(setIsMaximized)
    const unsub = window.openclaw.onMaximizeChange(setIsMaximized)
    return () => { unsub() }
  }, [])

  return (
    <div className="titlebar-drag flex items-center justify-between h-9 bg-surface-secondary border-b border-border flex-shrink-0 select-none">
      <div className="flex items-center gap-2 pl-3">
        <Monitor className="w-4 h-4 text-sky-400" />
        <span className="text-xs font-medium text-zinc-400">OpenClaw Desktop</span>
      </div>

      <div className="titlebar-no-drag flex items-center h-full">
        <button
          onClick={toggleTheme}
          className="w-8 h-full flex items-center justify-center hover:bg-surface-hover text-zinc-400 hover:text-zinc-200 transition-colors"
          title={theme === 'dark' ? '切换到亮色模式' : '切换到暗色模式'}
        >
          {theme === 'dark' ? (
            <Sun className="w-3.5 h-3.5" />
          ) : (
            <Moon className="w-3.5 h-3.5" />
          )}
        </button>
        <button
          onClick={() => window.openclaw.minimizeWindow()}
          className="w-10 h-full flex items-center justify-center hover:bg-surface-hover text-zinc-400 hover:text-zinc-200 transition-colors"
        >
          <Minus className="w-3.5 h-3.5" />
        </button>
        <button
          onClick={() => {
            window.openclaw.maximizeWindow()
            // State updated by IPC event (window:maximized / window:unmaximized)
          }}
          className="w-10 h-full flex items-center justify-center hover:bg-surface-hover text-zinc-400 hover:text-zinc-200 transition-colors"
        >
          <Square className="w-3 h-3" />
        </button>
        <button
          onClick={() => window.openclaw.closeWindow()}
          className="w-10 h-full flex items-center justify-center hover:bg-red-500/80 text-zinc-400 hover:text-white transition-colors"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  )
}
