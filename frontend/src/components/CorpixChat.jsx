import { useState, useRef, useEffect } from 'react'
import { MessageSquare, X, Send, Bot, User, Sparkles, Loader2 } from 'lucide-react'

export default function CorpixChat() {
  const [open, setOpen] = useState(false)
  const [messages, setMessages] = useState([
    {
      role: 'assistant',
      content: 'Merhaba! Ben **Corpix**, Sabit ICT Analitik asistanınızım. 🤖\n\nSize kayıt verileri, ekip performansları, ret sebepleri ve daha fazlası hakkında sorular sorabilirsiniz.\n\nNasıl yardımcı olabilirim?'
    }
  ])
  const [input, setInput] = useState('')
  const [loading, setLoading] = useState(false)
  const messagesEndRef = useRef(null)
  const inputRef = useRef(null)

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  useEffect(() => {
    if (open) inputRef.current?.focus()
  }, [open])

  async function handleSend() {
    const text = input.trim()
    if (!text || loading) return

    const userMsg = { role: 'user', content: text }
    const newMessages = [...messages, userMsg]
    setMessages(newMessages)
    setInput('')
    setLoading(true)

    // Chat history for API (skip the initial greeting)
    const apiMessages = newMessages
      .filter((_, i) => i > 0 || newMessages[0].role === 'user')
      .map(m => ({ role: m.role, content: m.content }))
    // If first message is the greeting, skip it
    const toSend = newMessages[0].role === 'assistant' && newMessages[0] === messages[0]
      ? apiMessages.slice(0)
      : apiMessages
    // Only send user/assistant pairs, skip initial greeting
    const chatHistory = newMessages.slice(1).map(m => ({ role: m.role, content: m.content }))

    try {
      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ messages: chatHistory })
      })

      if (!res.ok) {
        const err = await res.json()
        setMessages(prev => [...prev, { role: 'assistant', content: `Hata: ${err.error || 'Bilinmeyen hata'}` }])
        setLoading(false)
        return
      }

      // Streaming response
      const reader = res.body.getReader()
      const decoder = new TextDecoder()
      let assistantContent = ''

      setMessages(prev => [...prev, { role: 'assistant', content: '' }])

      while (true) {
        const { done, value } = await reader.read()
        if (done) break

        const chunk = decoder.decode(value, { stream: true })
        const lines = chunk.split('\n')

        for (const line of lines) {
          if (!line.startsWith('data: ')) continue
          const data = line.slice(6).trim()
          if (data === '[DONE]') break

          try {
            const parsed = JSON.parse(data)
            const delta = parsed.choices?.[0]?.delta?.content
            if (delta) {
              assistantContent += delta
              setMessages(prev => {
                const updated = [...prev]
                updated[updated.length - 1] = { role: 'assistant', content: assistantContent }
                return updated
              })
            }
          } catch {}
        }
      }

      // If no content received at all
      if (!assistantContent) {
        setMessages(prev => {
          const updated = [...prev]
          updated[updated.length - 1] = { role: 'assistant', content: 'Yanıt alınamadı. Lütfen tekrar deneyin.' }
          return updated
        })
      }
    } catch (e) {
      setMessages(prev => [...prev, { role: 'assistant', content: `Bağlantı hatası: ${e.message}` }])
    }

    setLoading(false)
  }

  function renderMarkdown(text) {
    // Simple markdown: bold, inline code, line breaks
    return text.split('\n').map((line, i) => {
      const parts = line.split(/(\*\*.*?\*\*|`.*?`)/g).map((part, j) => {
        if (part.startsWith('**') && part.endsWith('**')) {
          return <strong key={j} className="text-white font-semibold">{part.slice(2, -2)}</strong>
        }
        if (part.startsWith('`') && part.endsWith('`')) {
          return <code key={j} className="bg-[#1e1e2a] text-turkcell px-1 py-0.5 rounded text-[11px]">{part.slice(1, -1)}</code>
        }
        return part
      })
      return <div key={i} className={line === '' ? 'h-2' : ''}>{parts}</div>
    })
  }

  return (
    <>
      {/* Floating Button */}
      {!open && (
        <button
          onClick={() => setOpen(true)}
          className="fixed bottom-5 right-5 z-50 w-14 h-14 rounded-full flex items-center justify-center shadow-lg shadow-turkcell/20 transition-all duration-300 hover:scale-110 hover:shadow-turkcell/40 group"
          style={{
            background: 'linear-gradient(135deg, #FFC72C 0%, #E5B000 100%)'
          }}
        >
          <Sparkles size={24} className="text-[#0a0a0f]" />
          {/* Pulse ring */}
          <span className="absolute inset-0 rounded-full animate-ping opacity-20" style={{ background: '#FFC72C' }} />
        </button>
      )}

      {/* Chat Panel */}
      {open && (
        <div className="fixed bottom-5 right-5 z-50 w-[400px] h-[600px] flex flex-col rounded-2xl overflow-hidden shadow-2xl shadow-black/50 border border-[#1e1e2a]"
          style={{
            background: 'linear-gradient(180deg, #0d0d16 0%, #0a0a0f 100%)'
          }}
        >
          {/* Header */}
          <div className="flex items-center justify-between px-4 py-3 border-b border-[#1e1e2a]"
            style={{ background: 'linear-gradient(135deg, #111118 0%, #0d0d14 100%)' }}
          >
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-xl flex items-center justify-center"
                style={{ background: 'linear-gradient(135deg, #FFC72C 0%, #E5B000 100%)' }}
              >
                <Bot size={18} className="text-[#0a0a0f]" />
              </div>
              <div>
                <div className="text-[13px] font-bold text-white tracking-wide">Corpix AI</div>
                <div className="flex items-center gap-1.5">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                  <span className="text-[10px] text-dark-muted">Çevrimiçi</span>
                </div>
              </div>
            </div>
            <button
              onClick={() => setOpen(false)}
              className="w-8 h-8 rounded-lg flex items-center justify-center text-dark-muted hover:text-white hover:bg-[#1e1e2a] transition-colors"
            >
              <X size={16} />
            </button>
          </div>

          {/* Messages */}
          <div className="flex-1 overflow-y-auto px-4 py-3 space-y-3">
            {messages.map((msg, i) => (
              <div key={i} className={`flex gap-2.5 ${msg.role === 'user' ? 'flex-row-reverse' : ''}`}>
                {/* Avatar */}
                <div className={`w-7 h-7 rounded-lg flex-shrink-0 flex items-center justify-center mt-0.5 ${
                  msg.role === 'assistant'
                    ? 'bg-gradient-to-br from-turkcell to-turkcell-dark'
                    : 'bg-[#1e1e2a]'
                }`}>
                  {msg.role === 'assistant'
                    ? <Bot size={14} className="text-[#0a0a0f]" />
                    : <User size={14} className="text-dark-muted" />
                  }
                </div>
                {/* Bubble */}
                <div className={`max-w-[80%] px-3 py-2.5 rounded-2xl text-[12px] leading-relaxed ${
                  msg.role === 'assistant'
                    ? 'bg-[#151520] text-dark-text rounded-tl-sm border border-[#1e1e2a]'
                    : 'bg-gradient-to-br from-turkcell to-turkcell-dark text-[#0a0a0f] rounded-tr-sm font-medium'
                }`}>
                  {msg.role === 'assistant' ? renderMarkdown(msg.content) : msg.content}
                </div>
              </div>
            ))}

            {loading && messages[messages.length - 1]?.role !== 'assistant' && (
              <div className="flex gap-2.5">
                <div className="w-7 h-7 rounded-lg flex-shrink-0 flex items-center justify-center bg-gradient-to-br from-turkcell to-turkcell-dark">
                  <Bot size={14} className="text-[#0a0a0f]" />
                </div>
                <div className="bg-[#151520] border border-[#1e1e2a] rounded-2xl rounded-tl-sm px-4 py-3">
                  <div className="flex gap-1.5">
                    <span className="w-2 h-2 rounded-full bg-turkcell/60 animate-bounce" style={{ animationDelay: '0ms' }} />
                    <span className="w-2 h-2 rounded-full bg-turkcell/60 animate-bounce" style={{ animationDelay: '150ms' }} />
                    <span className="w-2 h-2 rounded-full bg-turkcell/60 animate-bounce" style={{ animationDelay: '300ms' }} />
                  </div>
                </div>
              </div>
            )}

            <div ref={messagesEndRef} />
          </div>

          {/* Input */}
          <div className="px-3 py-3 border-t border-[#1e1e2a] bg-[#0d0d14]">
            <div className="flex items-center gap-2 bg-[#111118] border border-[#1e1e2a] rounded-xl px-3 py-1.5 focus-within:border-turkcell/40 transition-colors">
              <input
                ref={inputRef}
                value={input}
                onChange={e => setInput(e.target.value)}
                onKeyDown={e => e.key === 'Enter' && !e.shiftKey && handleSend()}
                placeholder="Bir soru sorun..."
                disabled={loading}
                className="flex-1 bg-transparent text-[12px] text-dark-text placeholder:text-dark-muted outline-none py-1.5"
              />
              <button
                onClick={handleSend}
                disabled={!input.trim() || loading}
                className="w-8 h-8 rounded-lg flex items-center justify-center transition-all disabled:opacity-30 disabled:cursor-not-allowed hover:bg-turkcell/10"
                style={{ color: input.trim() && !loading ? '#FFC72C' : undefined }}
              >
                {loading
                  ? <Loader2 size={16} className="animate-spin text-dark-muted" />
                  : <Send size={16} />
                }
              </button>
            </div>
            <div className="text-center mt-2">
              <span className="text-[9px] text-dark-muted">Powered by Corpix AI · Sabit ICT Analitik</span>
            </div>
          </div>
        </div>
      )}
    </>
  )
}
