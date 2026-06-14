import { useState, useRef, useCallback, useEffect } from 'react'
import { useSessionStore } from '../../stores/session-store'
import { useGatewayStore } from '../../stores/gateway-store'
import { useConfigStore } from '../../stores/config-store'
import { ContextPills } from './ContextPills'
import { ComposerToolbar } from './ComposerToolbar'
import { SlashCommandMenu } from './SlashCommandMenu'
import { FilePicker } from './FilePicker'
import { SkillPicker } from './SkillPicker'
import { Send } from 'lucide-react'
import { gatewayRendererClient } from '../../utils/gateway-renderer-client'
import type { ContextAttachment } from '../../types'

export function Composer() {
  const activeId = useSessionStore((s) => s.activeSessionId)
  const addMessage = useSessionStore((s) => s.addMessage)
  const isStreaming = useGatewayStore((s) => s.isStreaming)
  const startStreaming = useGatewayStore((s) => s.startStreaming)
  const stopStreaming = useGatewayStore((s) => s.stopStreaming)
  const status = useGatewayStore((s) => s.status)
  const gatewayPort = useConfigStore((s) => s.gatewayPort)

  const [input, setInput] = useState('')
  const [attachments, setAttachments] = useState<ContextAttachment[]>([])
  const [slashOpen, setSlashOpen] = useState(false)
  const [filePickerOpen, setFilePickerOpen] = useState(false)
  const [skillPickerOpen, setSkillPickerOpen] = useState(false)
  const textareaRef = useRef<HTMLTextAreaElement>(null)

  // Auto-resize textarea
  const adjustHeight = useCallback(() => {
    const el = textareaRef.current
    if (el) {
      el.style.height = 'auto'
      el.style.height = Math.min(el.scrollHeight, 200) + 'px'
    }
  }, [])

  useEffect(() => {
    adjustHeight()
  }, [input, adjustHeight])

  const handleInput = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    const value = e.target.value
    setInput(value)

    // Detect trigger characters
    const lastLine = value.split('\n').pop() || ''
    if (lastLine.startsWith('/') && lastLine.length === 1) {
      setSlashOpen(true)
    } else if (lastLine.startsWith('@') && lastLine.length === 1) {
      setFilePickerOpen(true)
    } else if (lastLine.startsWith('$') && lastLine.length === 1) {
      setSkillPickerOpen(true)
    } else {
      setSlashOpen(false)
      setFilePickerOpen(false)
      setSkillPickerOpen(false)
    }
  }

  const handleSend = async () => {
    const text = input.trim()
    if (!text || !activeId) return
    if (isStreaming) return

    // Add user message (optimistic)
    addMessage({
      id: `msg-${Date.now()}`,
      role: 'user',
      content: text,
      timestamp: new Date().toISOString()
    })

    setInput('')
    setAttachments([])

    // If gateway connected, send via CLI subprocess (handles auth automatically)
    if (status === 'connected') {
      startStreaming()
      window.openclaw.gatewaySendChat(activeId, text)
    } else {
      // Gateway not connected — show offline notice
      addMessage({
        id: `msg-${Date.now()}`,
        role: 'system',
        content: '网关未连接。请点击状态栏的「启动网关」按钮或手动运行 openclaw gateway start。',
        timestamp: new Date().toISOString()
      })
    }
  }

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (slashOpen || filePickerOpen || skillPickerOpen) return
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      handleSend()
    }
  }

  const handleSlashCommand = (command: string) => {
    setInput((prev) => {
      const lines = prev.split('\n')
      const lastLine = lines.pop() || ''
      if (lastLine.startsWith('/')) {
        lines.push('/' + command + ' ')
      } else {
        lines.push(lastLine)
      }
      return lines.join('\n')
    })
    setSlashOpen(false)
    textareaRef.current?.focus()
  }

  const handleFileSelect = (file: { name: string; path: string }) => {
    setAttachments((prev) => [...prev, { type: 'file', name: file.name, path: file.path }])
    setFilePickerOpen(false)
    setInput((prev) => prev.replace(/@\S*$/, ''))
    textareaRef.current?.focus()
  }

  const handleSkillSelect = (skill: string) => {
    setAttachments((prev) => [...prev, { type: 'skill', name: skill }])
    setSkillPickerOpen(false)
    setInput((prev) => prev.replace(/\$\S*$/, ''))
    textareaRef.current?.focus()
  }

  const handleRemoveAttachment = (index: number) => {
    setAttachments((prev) => prev.filter((_, i) => i !== index))
  }

  if (!activeId) return null

  return (
    <div className="border-t border-border bg-surface-secondary/30 flex-shrink-0">
      {/* Active attachments */}
      {attachments.length > 0 && (
        <ContextPills attachments={attachments} onRemove={handleRemoveAttachment} />
      )}

      {/* Composer area */}
      <div className="px-4 py-3">
        <div className="max-w-3xl mx-auto">
          <div className="flex items-end gap-2 bg-surface-tertiary border border-border rounded-xl px-3 py-2 focus-within:border-sky-500/50 transition-colors">
            <textarea
              ref={textareaRef}
              value={input}
              onChange={handleInput}
              onKeyDown={handleKeyDown}
              placeholder="输入消息... (Enter 发送, Shift+Enter 换行)"
              rows={1}
              className="flex-1 bg-transparent text-sm text-zinc-200 placeholder-zinc-500 resize-none focus:outline-none max-h-[200px]"
            />
            <button
              onClick={handleSend}
              disabled={!input.trim() || isStreaming}
              className={`p-2 rounded-lg transition-colors flex-shrink-0 ${
                input.trim() && !isStreaming
                  ? 'bg-sky-500 hover:bg-sky-600 text-white'
                  : 'bg-surface-hover text-zinc-600 cursor-not-allowed'
              }`}
            >
              <Send className="w-4 h-4" />
            </button>
          </div>

          <ComposerToolbar
            onSlash={() => setSlashOpen(true)}
            onFile={() => setFilePickerOpen(true)}
            onSkill={() => setSkillPickerOpen(true)}
          />
        </div>
      </div>

      {/* Overlays */}
      <SlashCommandMenu
        isOpen={slashOpen}
        onSelect={handleSlashCommand}
        onClose={() => setSlashOpen(false)}
      />
      <FilePicker
        isOpen={filePickerOpen}
        onSelect={handleFileSelect}
        onClose={() => setFilePickerOpen(false)}
      />
      <SkillPicker
        isOpen={skillPickerOpen}
        onSelect={handleSkillSelect}
        onClose={() => setSkillPickerOpen(false)}
      />
    </div>
  )
}
