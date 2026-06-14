import { ChatHeader } from './ChatHeader'
import { MessageStream } from './MessageStream'
import { Composer } from '../composer/Composer'

export function CenterPanel() {
  return (
    <div className="flex flex-col flex-1 min-w-0 bg-surface">
      <ChatHeader />
      <MessageStream />
      <Composer />
    </div>
  )
}
