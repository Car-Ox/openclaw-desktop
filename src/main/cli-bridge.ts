import { spawn, ChildProcess } from 'child_process'

// Whitelist of env vars passed to CLI subprocess (security: don't leak full env)
const ENV_WHITELIST = [
  'PATH', 'HOME', 'USERPROFILE', 'APPDATA', 'LOCALAPPDATA',
  'TEMP', 'TMP', 'SYSTEMROOT', 'SystemRoot'
]

function filterEnv(): Record<string, string | undefined> {
  const filtered: Record<string, string | undefined> = {}
  for (const key of ENV_WHITELIST) {
    if (process.env[key] !== undefined) {
      filtered[key] = process.env[key]
    }
  }
  return filtered
}

export interface CliResult {
  success: boolean
  stdout: string
  stderr: string
  exitCode: number | null
}

export function runCli(args: string[]): Promise<CliResult> {
  return new Promise((resolve) => {
    const child = spawn('openclaw', args, {
      shell: false,
      cwd: process.env.USERPROFILE || process.env.HOME,
      env: filterEnv()
    })

    let stdout = ''
    let stderr = ''

    child.stdout.on('data', (data: Buffer) => {
      stdout += data.toString()
    })

    child.stderr.on('data', (data: Buffer) => {
      stderr += data.toString()
    })

    child.on('close', (code) => {
      resolve({
        success: code === 0,
        stdout: stdout.trim(),
        stderr: stderr.trim(),
        exitCode: code
      })
    })

    child.on('error', (err) => {
      resolve({
        success: false,
        stdout: stdout.trim(),
        stderr: `Failed to spawn openclaw: ${err.message}`,
        exitCode: null
      })
    })
  })
}

export interface ChatSendOptions {
  message: string
  sessionKey: string
  idempotencyKey: string
  timeoutMs?: number
  deliver?: boolean
}

/**
 * Send a chat message via openclaw CLI and stream the response.
 * Returns the child process for streaming control.
 */
export function sendChatViaCli(
  options: ChatSendOptions,
  onLine: (line: string) => void,
  onError: (error: string) => void,
  onClose: (code: number | null) => void
): ChildProcess {
  const params = JSON.stringify({
    message: options.message,
    sessionKey: options.sessionKey,
    idempotencyKey: options.idempotencyKey,
    deliver: options.deliver ?? true,
    timeoutMs: options.timeoutMs ?? 120000
  })

  const child = spawn('openclaw', [
    'gateway', 'call', 'chat.send',
    '--params', params,
    '--expect-final',
    '--timeout', String(options.timeoutMs ?? 120000)
  ], {
    shell: false,
    cwd: process.env.USERPROFILE || process.env.HOME,
    env: { ...process.env }
  })

  let buffer = ''
  child.stdout.on('data', (data: Buffer) => {
    buffer += data.toString()
    // Process complete lines
    const lines = buffer.split('\n')
    buffer = lines.pop() || '' // Keep incomplete line in buffer
    for (const line of lines) {
      const trimmed = line.trim()
      if (trimmed) onLine(trimmed)
    }
  })

  child.stderr.on('data', (data: Buffer) => {
    onError(data.toString().trim())
  })

  child.on('close', (code) => {
    // Process any remaining buffered data
    if (buffer.trim()) {
      onLine(buffer.trim())
    }
    onClose(code)
  })

  child.on('error', (err) => {
    onError(`Failed to spawn openclaw: ${err.message}`)
    onClose(null)
  })

  return child
}
