interface SessionGroupProps {
  label: string
}

export function SessionGroup({ label }: SessionGroupProps) {
  return (
    <div className="px-3 pt-3 pb-1">
      <span className="text-[10px] font-medium text-zinc-500 uppercase tracking-wider">
        {label}
      </span>
    </div>
  )
}
