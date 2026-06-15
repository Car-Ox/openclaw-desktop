// Locale-aware date labels — defaults to zh-CN, override via setLocale()
const LOCALE_LABELS: Record<string, { today: string; yesterday: string; weekAgo: string; days: string[] }> = {
  'zh-CN': { today: '今天', yesterday: '昨天', weekAgo: '周前', days: ['周日', '周一', '周二', '周三', '周四', '周五', '周六'] },
  'en': { today: 'Today', yesterday: 'Yesterday', weekAgo: 'w ago', days: ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'] },
}

let _locale: string = 'zh-CN'

export function setFormatLocale(locale: string) {
  _locale = locale
}

function labels() {
  return LOCALE_LABELS[_locale] || LOCALE_LABELS['zh-CN']
}

export function formatDate(isoString: string): string {
  if (!isoString) return ''
  const date = new Date(isoString)
  const now = new Date()
  const diff = now.getTime() - date.getTime()
  const dayMs = 86400000

  const time = date.toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' })

  if (diff < dayMs && date.getDate() === now.getDate()) {
    return time
  }

  if (diff < 2 * dayMs && date.getDate() === now.getDate() - 1) {
    return `${labels().yesterday} ${time}`
  }

  if (diff < 7 * dayMs) {
    return `${labels().days[date.getDay()]} ${time}`
  }

  return `${date.getMonth() + 1}/${date.getDate()} ${time}`
}

export function formatRelativeDate(isoString: string): string {
  if (!isoString) return ''
  const date = new Date(isoString)
  const now = new Date()
  const diff = now.getTime() - date.getTime()
  const dayMs = 86400000

  if (diff < dayMs && date.getDate() === now.getDate()) return labels().today
  if (diff < 2 * dayMs && date.getDate() === now.getDate() - 1) return labels().yesterday
  if (diff < 7 * dayMs) {
    return labels().days[date.getDay()]
  }
  if (diff < 30 * dayMs) {
    const weeks = Math.floor(diff / (7 * dayMs))
    return `${weeks}${labels().weekAgo}`
  }
  return `${date.getMonth() + 1}/${date.getDate()}`
}

export function formatFileSize(bytes: number): string {
  if (bytes === 0) return '0 B'
  const units = ['B', 'KB', 'MB', 'GB']
  const i = Math.floor(Math.log(bytes) / Math.log(1024))
  return `${(bytes / Math.pow(1024, i)).toFixed(i === 0 ? 0 : 1)} ${units[i]}`
}

export function formatTokens(count: number): string {
  if (count >= 1_000_000) return `${(count / 1_000_000).toFixed(1)}M`
  if (count >= 1_000) return `${(count / 1_000).toFixed(1)}K`
  return count.toString()
}

export function formatCost(cost: number): string {
  if (cost === 0) return '$0'
  if (cost < 0.01) return '<$0.01'
  return `$${cost.toFixed(2)}`
}

export function formatDuration(ms: number): string {
  if (ms < 1000) return `${ms}ms`
  if (ms < 60000) return `${(ms / 1000).toFixed(1)}s`
  const minutes = Math.floor(ms / 60000)
  const seconds = Math.floor((ms % 60000) / 1000)
  return `${minutes}m ${seconds}s`
}

export function truncate(str: string, maxLen: number): string {
  if (str.length <= maxLen) return str
  return str.slice(0, maxLen - 3) + '...'
}

// ── Token estimation & pricing (shared: StatusBar + SessionTab) ─

export function estimateTokens(text: string): number {
  return Math.ceil(text.length / 3)
}

export const MODEL_PRICING: Record<string, { input: number; output: number }> = {
  'deepseek-v4-pro': { input: 0.28, output: 1.10 },
  'deepseek-v3': { input: 0.27, output: 1.10 },
  'default': { input: 0.28, output: 1.10 }
}

export function estimateCost(inputTokens: number, outputTokens: number, model?: string): number {
  const pricing = MODEL_PRICING[model || 'default'] || MODEL_PRICING.default
  return (inputTokens / 1_000_000) * pricing.input + (outputTokens / 1_000_000) * pricing.output
}
