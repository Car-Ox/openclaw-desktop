import { useState, useRef, useEffect } from 'react'
import { useConfigStore } from '../../stores/config-store'
import { ChevronDown, Check, Cpu } from 'lucide-react'

interface ModelSelectorProps {
  selectedModel?: string
  onSelect: (modelId: string) => void
}

export function ModelSelector({ selectedModel, onSelect }: ModelSelectorProps) {
  const [isOpen, setIsOpen] = useState(false)
  const models = useConfigStore((s) => s.models)
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        setIsOpen(false)
      }
    }
    if (isOpen) document.addEventListener('mousedown', handler)
    return () => document.removeEventListener('mousedown', handler)
  }, [isOpen])

  const current = models.find((m) => m.id === selectedModel || m.model === selectedModel) || models[0]

  return (
    <div ref={ref} className="relative">
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="flex items-center gap-1 px-2 py-0.5 rounded text-[11px] text-zinc-400 hover:text-zinc-200 hover:bg-surface-tertiary transition-colors"
      >
        <Cpu className="w-3 h-3" />
        <span>{current?.name || 'Model'}</span>
        <ChevronDown className="w-3 h-3" />
      </button>

      {isOpen && (
        <div className="absolute bottom-full left-0 mb-1 w-56 bg-surface-secondary border border-border rounded-lg shadow-xl overflow-hidden z-50">
          {models.map((model) => (
            <button
              key={model.id}
              onClick={() => {
                onSelect(model.id)
                setIsOpen(false)
              }}
              className="flex items-center gap-2 w-full px-3 py-2 hover:bg-surface-hover text-left transition-colors"
            >
              <span className="flex-1 text-xs text-zinc-300">{model.name}</span>
              {model.id === current?.id && (
                <Check className="w-3.5 h-3.5 text-sky-400" />
              )}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}
