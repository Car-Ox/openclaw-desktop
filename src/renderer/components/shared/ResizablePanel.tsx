import { useCallback, useRef, useEffect, useState } from 'react'

interface ResizablePanelProps {
  width: number
  minWidth: number
  maxWidth: number
  onResize: (width: number) => void
  direction?: 'left' | 'right'
  showHandle?: boolean
  className?: string
  children: React.ReactNode
}

export function ResizablePanel({
  width,
  minWidth,
  maxWidth,
  onResize,
  direction = 'left',
  showHandle = false,
  className = '',
  children
}: ResizablePanelProps) {
  const panelRef = useRef<HTMLDivElement>(null)
  const [isResizing, setIsResizing] = useState(false)

  const handleMouseDown = useCallback((e: React.MouseEvent) => {
    e.preventDefault()
    e.stopPropagation()
    setIsResizing(true)
  }, [])

  useEffect(() => {
    if (!isResizing) return

    const handleMouseMove = (e: MouseEvent) => {
      let newWidth: number
      if (direction === 'left') {
        newWidth = e.clientX
      } else {
        newWidth = window.innerWidth - e.clientX
      }
      const clamped = Math.max(minWidth, Math.min(maxWidth, newWidth))
      onResize(clamped)
    }

    const handleMouseUp = () => {
      setIsResizing(false)
    }

    document.addEventListener('mousemove', handleMouseMove)
    document.addEventListener('mouseup', handleMouseUp)
    document.body.style.cursor = 'col-resize'
    document.body.style.userSelect = 'none'
    return () => {
      document.removeEventListener('mousemove', handleMouseMove)
      document.removeEventListener('mouseup', handleMouseUp)
      document.body.style.cursor = ''
      document.body.style.userSelect = ''
    }
  }, [isResizing, direction, minWidth, maxWidth, onResize])

  return (
    <>
      {showHandle && direction === 'right' && (
        <ResizeHandle onMouseDown={handleMouseDown} active={isResizing} />
      )}
      <div
        ref={panelRef}
        className={`flex-shrink-0 overflow-hidden ${className}`}
        style={{ width }}
      >
        {children}
      </div>
      {showHandle && direction === 'left' && (
        <ResizeHandle onMouseDown={handleMouseDown} active={isResizing} />
      )}
    </>
  )
}

function ResizeHandle({
  onMouseDown,
  active
}: {
  onMouseDown: (e: React.MouseEvent) => void
  active?: boolean
}) {
  return (
    <div
      className={`w-1 cursor-col-resize bg-transparent hover:bg-sky-500/50 transition-colors flex-shrink-0 ${active ? 'bg-sky-500' : ''}`}
      onMouseDown={onMouseDown}
    />
  )
}
