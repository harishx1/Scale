import { useEffect, useRef, useState } from 'react'
import { Bot, CornerDownLeft, Send, Sparkles, X } from 'lucide-react'

import { api, ApiError } from '../../lib/api'
import { Button, Spinner } from '../../components/ui'
import type { Profile } from '../../lib/types'

interface Message {
  role: 'user' | 'assistant'
  content: string
}

const SUGGESTIONS = [
  'Explain this in simpler language',
  'Give me an example',
  'Explain step by step',
  'Summarise this section',
  'What does this term mean?',
]

export function AssistantPanel({
  open,
  onClose,
  unitId,
  unitTitle,
  profile,
  sourceRef,
}: {
  open: boolean
  onClose: () => void
  unitId: number
  unitTitle: string
  profile: Profile
  sourceRef: string
}) {
  const [messages, setMessages] = useState<Message[]>([])
  const [input, setInput] = useState('')
  const [loading, setLoading] = useState(false)
  const scrollRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    if (open) {
      setMessages([])
      window.setTimeout(() => inputRef.current?.focus(), 120)
    }
  }, [open, unitId])

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: 'smooth' })
  }, [messages, loading])

  useEffect(() => {
    if (!open) return
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose()
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [open, onClose])

  async function send(text: string) {
    const question = text.trim()
    if (!question || loading) return
    setInput('')
    const history = messages
    setMessages((current) => [...current, { role: 'user', content: question }])
    setLoading(true)
    try {
      const result = await api.post<{ reply: string; source: { unit_title: string; source_ref: string } }>('/assistant', {
        unit_id: unitId,
        message: question,
        history: history.slice(-6),
      })
      setMessages((current) => [...current, { role: 'assistant', content: result.reply }])
    } catch (error) {
      const message = error instanceof ApiError ? error.message : 'The assistant could not answer right now.'
      setMessages((current) => [...current, { role: 'assistant', content: message }])
    } finally {
      setLoading(false)
    }
  }

  if (!open) return null

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <div className="absolute inset-0 bg-black/35" onClick={onClose} aria-hidden />
      <aside
        role="dialog"
        aria-modal="true"
        aria-label="AI learning assistant"
        className="relative flex h-full w-full max-w-md flex-col border-l border-line bg-surface shadow-lift"
      >
        <header className="flex items-center justify-between border-b border-line px-4 py-3.5">
          <div className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary-soft text-primary"><Bot size={18} /></span>
            <div>
              <p className="text-sm font-semibold">Learning assistant</p>
              <p className="max-w-[16rem] truncate text-[11px] text-muted">{unitTitle}</p>
            </div>
          </div>
          <button onClick={onClose} className="rounded-lg p-2 text-muted hover:bg-surface-2 hover:text-ink" aria-label="Close assistant">
            <X size={17} />
          </button>
        </header>

        <div ref={scrollRef} className="flex-1 space-y-3 overflow-y-auto px-4 py-4">
          <div className="rounded-xl border border-line bg-surface-2 px-3 py-2.5 text-[11px] leading-relaxed text-muted">
            <Sparkles size={12} className="mr-1 inline text-primary" />
            Answers are grounded in this learning unit ({sourceRef || 'source reference available'}). If something is
            not in your material, the assistant will say so. Profile-aware wording: {profile}.
          </div>

          {messages.length === 0 ? (
            <div className="space-y-2 pt-1">
              <p className="text-xs font-medium text-muted">Try asking:</p>
              {SUGGESTIONS.map((suggestion) => (
                <button
                  key={suggestion}
                  onClick={() => send(suggestion)}
                  className="block w-full rounded-lg border border-line px-3 py-2 text-left text-xs text-ink transition-colors hover:bg-surface-2"
                >
                  {suggestion}
                </button>
              ))}
            </div>
          ) : (
            messages.map((message, index) => (
              <div key={index} className={message.role === 'user' ? 'flex justify-end' : 'flex justify-start'}>
                <div
                  className={
                    message.role === 'user'
                      ? 'max-w-[85%] rounded-2xl rounded-br-md bg-primary px-3.5 py-2.5 text-sm text-primary-ink'
                      : 'max-w-[90%] whitespace-pre-wrap rounded-2xl rounded-bl-md border border-line bg-bg px-3.5 py-2.5 text-sm leading-relaxed text-ink'
                  }
                >
                  {message.content}
                </div>
              </div>
            ))
          )}
          {loading ? (
            <div className="flex items-center gap-2 text-xs text-muted"><Spinner className="h-4 w-4" /> Thinking with your material…</div>
          ) : null}
        </div>

        <form
          onSubmit={(event) => {
            event.preventDefault()
            void send(input)
          }}
          className="border-t border-line p-3"
        >
          <div className="flex items-center gap-2">
            <input
              ref={inputRef}
              value={input}
              onChange={(event) => setInput(event.target.value)}
              placeholder="Ask about this unit…"
              className="field"
              aria-label="Ask the learning assistant"
            />
            <Button type="submit" size="sm" className="h-10 w-10 shrink-0 px-0" aria-label="Send question" disabled={loading || !input.trim()}>
              <Send size={15} />
            </Button>
          </div>
          <p className="mt-1.5 flex items-center gap-1 text-[10px] text-muted">
            <CornerDownLeft size={10} /> Enter to send · Esc to close
          </p>
        </form>
      </aside>
    </div>
  )
}
