import { useEffect, useRef } from 'react'

interface PickerOverlayProps {
  isOpen: boolean
  onClose: () => void
  children: React.ReactNode
}

/**
 * Shared overlay for picker menus (slash commands, file picker, skill picker).
 * Handles Escape keydown and click-outside dismissal, plus the common
 * fixed overlay layout and slide-up animation.
 */
export function PickerOverlay({ isOpen, onClose, children }: PickerOverlayProps) {
  const ref = useRef<HTMLDivElement>(null)

  // Escape keydown
  useEffect(() => {
    if (!isOpen) return
    const handler = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    document.addEventListener('keydown', handler)
    return () => document.removeEventListener('keydown', handler)
  }, [isOpen, onClose])

  // Click outside
  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        onClose()
      }
    }
    if (isOpen) {
      document.addEventListener('mousedown', handler)
    }
    return () => document.removeEventListener('mousedown', handler)
  }, [isOpen, onClose])

  if (!isOpen) return null

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center pb-32">
      <div
        ref={ref}
        className="w-full max-w-lg bg-surface-secondary border border-border rounded-xl shadow-2xl overflow-hidden animate-slide-up"
      >
        {children}
      </div>
    </div>
  )
}
