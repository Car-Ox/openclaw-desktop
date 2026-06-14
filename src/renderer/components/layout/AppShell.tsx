import { ReactNode } from 'react'

interface AppShellProps {
  children: ReactNode
}

export function AppShell({ children }: AppShellProps) {
  return (
    <div className="flex flex-col h-full" style={{ backgroundColor: '#09090b', color: '#e4e4e7' }}>
      {children}
    </div>
  )
}
