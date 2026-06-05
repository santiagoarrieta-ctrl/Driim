import { Send, Brain, Sparkles, Loader2, X, Zap } from 'lucide-react'
import { useState, useRef, useEffect } from 'react'
import { useAppStore } from '@/lib/store'
import { askClaude, isClaudeConfigured } from '@/lib/claude'
import { cn, generateId, formatRelativeTime } from '@/lib/utils'
import type { ChatMessage } from '@/types'
import toast from 'react-hot-toast'

const STARTER_PROMPTS = [
  'Summarize my recent notes',
  'What action items are pending?',
  'What were the key decisions from my meetings?',
  'Find notes about product ideas',
]

export function AskClaude() {
  const { chatMessages, addChatMessage, updateLastMessage, clearChat, notes, user } = useAppStore()
  const [input, setInput] = useState('')
  const [isThinking, setIsThinking] = useState(false)
  const messagesEndRef = useRef<HTMLDivElement>(null)
  const textareaRef = useRef<HTMLTextAreaElement>(null)

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [chatMessages, isThinking])

  // Auto-resize textarea
  useEffect(() => {
    const el = textareaRef.current
    if (!el) return
    el.style.height = 'auto'
    el.style.height = `${Math.min(el.scrollHeight, 128)}px`
  }, [input])

  const sendMessage = async (text?: string) => {
    const messageText = (text ?? input).trim()
    if (!messageText || isThinking) return

    const userMsg: ChatMessage = {
      id: generateId(),
      role: 'user',
      content: messageText,
      created_at: new Date().toISOString(),
    }
    addChatMessage(userMsg)
    setInput('')
    setIsThinking(true)

    // Placeholder assistant message for streaming
    const assistantId = generateId()
    const assistantMsg: ChatMessage = {
      id: assistantId,
      role: 'assistant',
      content: '',
      created_at: new Date().toISOString(),
    }
    addChatMessage(assistantMsg)

    try {
      if (!isClaudeConfigured()) {
        // Demo mode
        await new Promise((r) => setTimeout(r, 1200))
        const demoText =
          `I can see you have ${notes.length} notes in your second brain.\n\n` +
          `To enable real AI responses, add **VITE_ANTHROPIC_API_KEY** to your .env file.\n\n` +
          `In demo mode I can see notes like:\n` +
          notes.slice(0, 3).map((n) => `• **${n.title}** — ${n.summary ?? n.content.slice(0, 80)}…`).join('\n')
        updateLastMessage(demoText)
        return
      }

      const history = chatMessages
        .filter((m) => m.role === 'user' || m.role === 'assistant')
        .map((m) => ({ role: m.role as 'user' | 'assistant', content: m.content }))

      await askClaude(
        history,
        messageText,
        user?.id ?? 'demo',
        notes,
        (chunk) => {
          // Streaming: append chunk to last message
          const current = useAppStore.getState().chatMessages
          const last = current[current.length - 1]
          if (last && last.role === 'assistant') {
            updateLastMessage(last.content + chunk)
          }
        }
      )
    } catch (err) {
      const errMsg = err instanceof Error ? err.message : 'Unknown error'
      updateLastMessage(`Sorry, I ran into an issue: ${errMsg}`)
      toast.error('Claude request failed')
    } finally {
      setIsThinking(false)
    }
  }

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      sendMessage()
    }
  }

  return (
    <div className="flex flex-col h-full">
      {/* Header */}
      <div className="flex items-center justify-between px-5 py-4 border-b border-white/5 flex-shrink-0">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-xl bg-brand-500/20 flex items-center justify-center">
            <Brain className="w-4 h-4 text-brand-400" />
          </div>
          <div>
            <h2 className="font-semibold text-white text-sm">Ask Claude</h2>
            <p className="text-xs text-white/30">
              {isClaudeConfigured() ? `${notes.length} notes in context` : 'Demo mode — add API key'}
            </p>
          </div>
        </div>
        {chatMessages.length > 0 && (
          <button
            onClick={clearChat}
            className="text-xs text-white/30 hover:text-white/60 flex items-center gap-1 transition-colors"
          >
            <X className="w-3.5 h-3.5" />
            Clear
          </button>
        )}
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto px-4 py-4 space-y-4 scrollbar-none">
        {chatMessages.length === 0 && (
          <div className="flex flex-col items-center justify-center h-full gap-5 py-6">
            <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-brand-500/20 to-accent-purple/20 flex items-center justify-center">
              <Sparkles className="w-6 h-6 text-brand-300" />
            </div>
            <div className="text-center px-2">
              <p className="text-white font-semibold text-sm mb-1">Your AI second brain</p>
              <p className="text-white/40 text-xs leading-relaxed">
                {isClaudeConfigured()
                  ? 'Claude has full context of all your notes. Ask anything.'
                  : 'Add VITE_ANTHROPIC_API_KEY to .env to enable real AI responses.'}
              </p>
            </div>
            <div className="grid grid-cols-1 gap-2 w-full">
              {STARTER_PROMPTS.map((prompt) => (
                <button
                  key={prompt}
                  onClick={() => sendMessage(prompt)}
                  className="text-left p-2.5 rounded-xl bg-surface-3 hover:bg-surface-4 border border-white/5 hover:border-brand-500/20 text-xs text-white/50 hover:text-white transition-all"
                >
                  {prompt}
                </button>
              ))}
            </div>
          </div>
        )}

        {chatMessages.map((msg, idx) => (
          <div
            key={msg.id}
            className={cn(
              'flex gap-2.5 animate-fade-in',
              msg.role === 'user' ? 'flex-row-reverse' : 'flex-row'
            )}
          >
            {msg.role === 'assistant' && (
              <div className="w-6 h-6 rounded-full bg-brand-500/20 flex items-center justify-center flex-shrink-0 mt-1">
                <Brain className="w-3 h-3 text-brand-400" />
              </div>
            )}
            <div
              className={cn(
                'max-w-[88%] rounded-2xl px-3.5 py-2.5 text-sm leading-relaxed',
                msg.role === 'user'
                  ? 'bg-brand-500/20 text-white rounded-tr-sm'
                  : 'bg-surface-3 text-white/80 rounded-tl-sm'
              )}
            >
              {/* Render basic markdown: **bold**, bullet lists */}
              <p className="whitespace-pre-wrap text-xs leading-relaxed">
                {msg.content || (
                  idx === chatMessages.length - 1 && isThinking
                    ? <span className="flex items-center gap-1"><Loader2 className="w-3 h-3 animate-spin" /><span className="text-white/30">thinking…</span></span>
                    : ''
                )}
              </p>
              {msg.content && (
                <p className="text-xs text-white/20 mt-1">{formatRelativeTime(msg.created_at)}</p>
              )}
            </div>
          </div>
        ))}

        <div ref={messagesEndRef} />
      </div>

      {/* Input */}
      <div className="px-4 py-3 border-t border-white/5 flex-shrink-0">
        <div className="flex items-end gap-2">
          <textarea
            ref={textareaRef}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Ask about your notes…"
            className="input-base text-xs resize-none min-h-[38px] py-2.5 scrollbar-none"
            rows={1}
            disabled={isThinking}
          />
          <button
            onClick={() => sendMessage()}
            disabled={!input.trim() || isThinking}
            className="w-9 h-9 rounded-xl bg-brand-500 hover:bg-brand-600 flex items-center justify-center transition-all active:scale-95 disabled:opacity-30 disabled:pointer-events-none flex-shrink-0"
          >
            {isThinking ? <Loader2 className="w-3.5 h-3.5 text-white animate-spin" /> : <Send className="w-3.5 h-3.5 text-white" />}
          </button>
        </div>
        <p className="text-xs text-white/15 mt-1.5 text-center flex items-center justify-center gap-1">
          <Zap className="w-2.5 h-2.5" />
          {isClaudeConfigured() ? 'Streaming · RAG enabled · Enter to send' : 'Demo mode · Enter to send'}
        </p>
      </div>
    </div>
  )
}
