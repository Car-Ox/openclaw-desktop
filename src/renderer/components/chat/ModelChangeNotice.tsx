import { ArrowRight } from 'lucide-react'
import type { ModelSwitch } from '../../types'

interface ModelChangeNoticeProps {
  modelChange: ModelSwitch
}

export function ModelChangeNotice({ modelChange }: ModelChangeNoticeProps) {
  return (
    <div className="px-4 py-1.5">
      <div className="max-w-3xl mx-auto flex items-center gap-1.5">
        <span className="text-[11px] text-zinc-600">模型切换:</span>
        <span className="text-[11px] text-zinc-500">{modelChange.from}</span>
        <ArrowRight className="w-3 h-3 text-zinc-600" />
        <span className="text-[11px] text-zinc-300">{modelChange.to}</span>
      </div>
    </div>
  )
}
