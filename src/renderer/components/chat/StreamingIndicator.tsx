export function StreamingIndicator() {
  return (
    <div className="flex items-center gap-1.5 mt-1">
      <div className="flex gap-0.5">
        <div className="w-1.5 h-1.5 rounded-full bg-sky-400 animate-pulse" style={{ animationDelay: '0ms' }} />
        <div className="w-1.5 h-1.5 rounded-full bg-sky-400 animate-pulse" style={{ animationDelay: '150ms' }} />
        <div className="w-1.5 h-1.5 rounded-full bg-sky-400 animate-pulse" style={{ animationDelay: '300ms' }} />
      </div>
      <span className="text-[11px] text-zinc-600">AI 正在生成...</span>
    </div>
  )
}
