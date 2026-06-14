import { useMemo } from 'react'
import ReactMarkdown from 'react-markdown'
import remarkGfm from 'remark-gfm'

interface MarkdownRendererProps {
  content: string
}

// Simple synchronous syntax highlighter for code blocks
function CodeBlock({ language, code }: { language?: string; code: string }) {
  return (
    <div className="relative group my-2">
      <div className="flex items-center justify-between px-4 py-1.5 bg-zinc-800 rounded-t-lg border border-b-0 border-zinc-700">
        <span className="text-[11px] text-zinc-500">{language || 'text'}</span>
        <button
          onClick={() => navigator.clipboard.writeText(code)}
          className="text-[10px] text-zinc-600 hover:text-zinc-400 transition-colors opacity-0 group-hover:opacity-100"
          title="复制代码"
        >
          复制
        </button>
      </div>
      <pre className="mt-0 rounded-t-none">
        <code className={`language-${language || 'text'}`}>{code}</code>
      </pre>
    </div>
  )
}

export function MarkdownRenderer({ content }: MarkdownRendererProps) {
  // Simple pre-processing: strip unsupported syntax
  const cleaned = useMemo(() => {
    return content
      .replace(/\r\n/g, '\n')
      .trim()
  }, [content])

  return (
    <div className="markdown-body">
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        components={{
          code({ className, children, ...props }) {
            // Check if this is a code block (has language class) or inline code
            const match = /language-(\w+)/.exec(className || '')
            const codeStr = String(children).replace(/\n$/, '')

            if (match) {
              return <CodeBlock language={match[1]} code={codeStr} />
            }

            // Inline code
            const isMultiline = codeStr.includes('\n')
            if (isMultiline) {
              return <CodeBlock code={codeStr} />
            }

            return (
              <code className={className} {...props}>
                {children}
              </code>
            )
          },
          pre({ children }) {
            // We handle pre rendering in the code component
            return <>{children}</>
          },
          a({ href, children }) {
            return (
              <a href={href} target="_blank" rel="noopener noreferrer">
                {children}
              </a>
            )
          },
          img({ src, alt }) {
            return <img src={src} alt={alt} loading="lazy" />
          },
          table({ children }) {
            return (
              <div className="overflow-x-auto">
                <table>{children}</table>
              </div>
            )
          }
        }}
      >
        {cleaned}
      </ReactMarkdown>
    </div>
  )
}
