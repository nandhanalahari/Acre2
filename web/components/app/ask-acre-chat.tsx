'use client'

import { useState, useRef, useEffect } from 'react'
import { ChatCircle, PaperPlaneTilt, X } from '@phosphor-icons/react/ssr'
import { cn } from '@/lib/utils'
import { api, FARM_ID } from '@/lib/api'

type Message = { role: 'user' | 'assistant'; content: string }

export function AskAcreChat({ farmId = FARM_ID }: { farmId?: string }) {
  const [open, setOpen] = useState(false)
  const [messages, setMessages] = useState<Message[]>([
    {
      role: 'assistant',
      content: 'Ask me about zone health, profit, or spray windows.',
    },
  ])
  const [input, setInput] = useState('')
  const [loading, setLoading] = useState(false)
  const bottomRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  async function send() {
    const msg = input.trim()
    if (!msg || loading) return
    setInput('')
    setMessages((m) => [...m, { role: 'user', content: msg }])
    setLoading(true)
    try {
      const { answer } = await api.ask(farmId, msg)
      setMessages((m) => [...m, { role: 'assistant', content: answer }])
    } catch {
      setMessages((m) => [
        ...m,
        { role: 'assistant', content: 'Could not reach Acre API. Start the backend on :8000.' },
      ])
    } finally {
      setLoading(false)
    }
  }

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="fixed bottom-6 right-6 z-50 flex items-center gap-2 rounded-full bg-forest px-5 py-3 text-sm font-semibold text-paper shadow-lg transition-transform hover:scale-105"
        aria-label="Ask Acre"
      >
        <ChatCircle className="size-5" weight="fill" />
        Ask Acre
      </button>

      {open && (
        <div className="fixed bottom-6 right-6 z-50 flex w-[min(100vw-2rem,380px)] flex-col overflow-hidden rounded-2xl border border-[#d4dcc8] bg-white shadow-2xl">
          <div className="flex items-center justify-between border-b border-[#d4dcc8] bg-[#f4f6ef] px-4 py-3">
            <div>
              <p className="font-display text-sm font-semibold text-ink">Ask Acre</p>
              <p className="font-mono text-[9px] text-muted">Poke · Redis memory + RAG</p>
            </div>
            <button type="button" onClick={() => setOpen(false)} aria-label="Close">
              <X className="size-5 text-muted" />
            </button>
          </div>

          <div className="flex max-h-72 flex-1 flex-col gap-2 overflow-y-auto p-3">
            {messages.map((m, i) => (
              <div
                key={i}
                className={cn(
                  'rounded-lg px-3 py-2 text-[13px] leading-relaxed',
                  m.role === 'user'
                    ? 'ml-6 bg-forest text-paper'
                    : 'mr-6 bg-[#f4f6ef] text-ink',
                )}
              >
                {m.content}
              </div>
            ))}
            {loading && (
              <p className="font-mono text-[11px] text-muted">Thinking…</p>
            )}
            <div ref={bottomRef} />
          </div>

          <form
            className="flex gap-2 border-t border-[#d4dcc8] p-3"
            onSubmit={(e) => {
              e.preventDefault()
              send()
            }}
          >
            <input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="How's the east field?"
              className="flex-1 rounded-lg border border-[#d4dcc8] px-3 py-2 text-sm outline-none focus:border-green"
            />
            <button
              type="submit"
              disabled={loading}
              className="grid size-9 place-items-center rounded-lg bg-forest text-paper disabled:opacity-50"
            >
              <PaperPlaneTilt className="size-4" />
            </button>
          </form>
        </div>
      )}
    </>
  )
}
