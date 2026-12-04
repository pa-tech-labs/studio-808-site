import { useEffect, useRef, useState } from 'react'
import { useTurnstile } from '../hooks/useTurnstile'
import { formatReply } from '../lib/chatFormat.js'
import { buildHandoffFields, fillWaitMs, HANDOFF_SENT, needsContactButton, prefillMessage } from '../lib/chatHandoff.js'
import { buildSubmission, CONTACT_FORM_ID, fetchFormGuard, readSubmitResult, RETRY_MESSAGES, submitUrl, type FormGuard } from '../lib/cueForm.js'
import { ACCENT, BG, BORDER, F_BODY, MUTED, SURF, TEXT } from '../styles'

interface Message {
  role: 'user' | 'assistant'
  content: string
}

const GREETING = "Hi! I'm the Studio 808 assistant. Ask me anything about our studios, pricing, or how to book. I'm here to help."

// "Message the team" posts to the Contact page's own Cue form, with the same
// spam guard (src/lib/chatHandoff.js, src/lib/cueForm.js). The chat itself
// sends nothing anywhere.
const FORM_URL = submitUrl(CONTACT_FORM_ID)

// Chat bubble icon
function ChatIcon() {
  return (
    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
    </svg>
  )
}

function CloseIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round">
      <line x1="18" y1="6" x2="6" y2="18" />
      <line x1="6" y1="6" x2="18" y2="18" />
    </svg>
  )
}

function SendIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <line x1="22" y1="2" x2="11" y2="13" />
      <polygon points="22 2 15 22 11 13 2 9 22 2" />
    </svg>
  )
}

export default function ChatWidget() {
  const [open, setOpen]         = useState(false)
  const [messages, setMessages] = useState<Message[]>([])
  const [input, setInput]       = useState('')
  const [loading, setLoading]   = useState(false)
  const [showContact, setShowContact] = useState(false)
  const [handoffOpen, setHandoffOpen] = useState(false)
  const [handoffSent, setHandoffSent] = useState(false)
  const [visible, setVisible]   = useState(false) // for animation
  const bottomRef = useRef<HTMLDivElement>(null)
  const inputRef  = useRef<HTMLTextAreaElement>(null)

  // Animate open/close
  useEffect(() => {
    if (open) {
      requestAnimationFrame(() => setVisible(true))
      setTimeout(() => inputRef.current?.focus(), 150)
    } else {
      setVisible(false)
    }
  }, [open])

  // Scroll to bottom on new message
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages, loading])

  async function sendMessage() {
    const text = input.trim()
    if (!text || loading) return

    const newMessages: Message[] = [...messages, { role: 'user', content: text }]
    setMessages(newMessages)
    setInput('')
    setLoading(true)

    try {
      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ messages: newMessages }),
      })
      const data = await res.json()
      const reply: string = data.reply ?? "Sorry, I couldn't get a response. Please try again or email info@studio-808.com."
      setMessages(prev => [...prev, { role: 'assistant', content: reply }])
      if (needsContactButton(reply) || needsContactButton(text)) setShowContact(true)
    } catch {
      setMessages(prev => [...prev, { role: 'assistant', content: "I'm having trouble connecting right now. Please email info@studio-808.com and we'll get back to you." }])
      setShowContact(true)
    } finally {
      setLoading(false)
    }
  }

  function handleKey(e: React.KeyboardEvent) {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      sendMessage()
    }
  }

  const panelStyle: React.CSSProperties = {
    position: 'fixed',
    // Lifted above the studio pages' sticky Book bar while it shows (StudioParts.tsx).
    bottom: 'calc(88px + var(--s8-bottom-bar, 0px))',
    right: '24px',
    width: '360px',
    maxWidth: 'calc(100vw - 32px)',
    height: '520px',
    maxHeight: 'calc(100vh - 120px)',
    background: SURF,
    border: `1px solid ${BORDER}`,
    borderRadius: '16px',
    display: 'flex',
    flexDirection: 'column',
    overflow: 'hidden',
    boxShadow: '0 24px 64px rgba(0,0,0,0.6)',
    fontFamily: F_BODY,
    zIndex: 9999,
    opacity: visible ? 1 : 0,
    transform: visible ? 'translateY(0) scale(1)' : 'translateY(16px) scale(0.97)',
    transition: 'opacity 0.2s ease, transform 0.2s cubic-bezier(0.23, 1, 0.32, 1)',
    pointerEvents: open ? 'auto' : 'none',
  }

  return (
    <>
      {/* Chat panel */}
      <div className="s8-chat" style={panelStyle} aria-hidden={!open} inert={!open}>
        {/* Header */}
        <div style={{
          display: 'flex', alignItems: 'center', justifyContent: 'space-between',
          padding: '16px 18px', borderBottom: `1px solid ${BORDER}`,
          background: BG,
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <div style={{
              width: '32px', height: '32px', borderRadius: '8px',
              background: ACCENT, display: 'flex', alignItems: 'center', justifyContent: 'center',
            }}>
              <ChatIcon />
            </div>
            <div>
              <div style={{ fontSize: '14px', fontWeight: 600, color: TEXT, lineHeight: 1.2 }}>Studio 808</div>
              <div style={{ fontSize: '11px', color: MUTED }}>AI assistant</div>
            </div>
          </div>
          <button
            onClick={() => setOpen(false)}
            style={{ background: 'none', border: 'none', cursor: 'pointer', color: MUTED, padding: '4px', display: 'flex', borderRadius: '6px' }}
            aria-label="Close chat"
          >
            <CloseIcon />
          </button>
        </div>

        {/* Messages */}
        <div style={{ flex: 1, overflowY: 'auto', padding: '16px', display: 'flex', flexDirection: 'column', gap: '12px' }}>
          {/* Greeting */}
          <AssistantBubble text={GREETING} />

          {messages.map((m, i) => (
            m.role === 'user'
              ? <UserBubble key={i} text={m.content} />
              : <AssistantBubble key={i} text={m.content} />
          ))}

          {loading && (
            <div style={{ display: 'flex', gap: '5px', padding: '10px 0 4px' }}>
              {[0, 1, 2].map(i => (
                <span key={i} style={{
                  width: '7px', height: '7px', borderRadius: '50%',
                  background: MUTED,
                  animation: `chatDot 1.2s ease-in-out ${i * 0.2}s infinite`,
                }} />
              ))}
            </div>
          )}

          {showContact && !loading && !handoffOpen && !handoffSent && (
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', marginTop: '4px' }}>
              <button
                type="button"
                onClick={() => setHandoffOpen(true)}
                style={{
                  display: 'inline-flex', alignItems: 'center', gap: '6px',
                  padding: '8px 14px', borderRadius: '8px',
                  background: 'transparent', border: `1px solid ${ACCENT}`,
                  color: ACCENT, fontFamily: F_BODY, fontSize: '13px', fontWeight: 600,
                  cursor: 'pointer', transition: 'background 0.15s',
                }}
                onMouseEnter={e => (e.currentTarget.style.background = 'rgba(232,53,90,0.08)')}
                onMouseLeave={e => (e.currentTarget.style.background = 'transparent')}
              >
                Message the team
              </button>
            </div>
          )}

          {handoffOpen && (
            <HandoffForm
              initialMessage={prefillMessage(messages)}
              onClose={() => setHandoffOpen(false)}
              onSent={() => setHandoffSent(true)}
            />
          )}

          <div ref={bottomRef} />
        </div>

        {/* Input */}
        {(!handoffOpen || handoffSent) && (
        <div style={{ borderTop: `1px solid ${BORDER}` }}>
          <div style={{ padding: '12px 14px', display: 'flex', gap: '8px', alignItems: 'flex-end' }}>
            <textarea
              ref={inputRef}
              value={input}
              onChange={e => setInput(e.target.value)}
              onKeyDown={handleKey}
              placeholder="Ask about studios, pricing, booking…"
              rows={1}
              disabled={loading}
              style={{
                flex: 1, resize: 'none', background: BG,
                border: `1px solid ${BORDER}`, borderRadius: '10px',
                padding: '10px 12px', fontFamily: F_BODY,
                fontSize: '14px', color: TEXT, outline: 'none',
                lineHeight: 1.5, maxHeight: '100px', overflowY: 'auto',
                opacity: loading ? 0.6 : 1,
              }}
            />
            <button
              onClick={sendMessage}
              disabled={!input.trim() || loading}
              style={{
                width: '38px', height: '38px', borderRadius: '10px',
                background: ACCENT, border: 'none', cursor: 'pointer',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                color: '#fff', flexShrink: 0,
                opacity: (!input.trim() || loading) ? 0.4 : 1,
                transition: 'opacity 0.15s',
              }}
              aria-label="Send"
            >
              <SendIcon />
            </button>
          </div>
        </div>
        )}
      </div>

      {/* Floating button */}
      <button
        className="s8-chat"
        onClick={() => setOpen(o => !o)}
        aria-label={open ? 'Close chat' : 'Open chat'}
        style={{
          position: 'fixed',
          bottom: 'calc(24px + var(--s8-bottom-bar, 0px))',
          right: '24px',
          width: '56px',
          height: '56px',
          borderRadius: '50%',
          background: ACCENT,
          border: 'none',
          cursor: 'pointer',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          color: '#fff',
          boxShadow: '0 4px 20px rgba(232,53,90,0.45)',
          zIndex: 10000,
          transition: 'transform 0.2s ease, box-shadow 0.2s ease',
        }}
        onMouseEnter={e => {
          (e.currentTarget as HTMLButtonElement).style.transform = 'scale(1.08)'
          ;(e.currentTarget as HTMLButtonElement).style.boxShadow = '0 6px 28px rgba(232,53,90,0.6)'
        }}
        onMouseLeave={e => {
          (e.currentTarget as HTMLButtonElement).style.transform = 'scale(1)'
          ;(e.currentTarget as HTMLButtonElement).style.boxShadow = '0 4px 20px rgba(232,53,90,0.45)'
        }}
      >
        <div style={{ transition: 'opacity 0.15s, transform 0.15s', opacity: open ? 0 : 1, transform: open ? 'scale(0.7) rotate(20deg)' : 'scale(1)', position: 'absolute' }}>
          <ChatIcon />
        </div>
        <div style={{ transition: 'opacity 0.15s, transform 0.15s', opacity: open ? 1 : 0, transform: open ? 'scale(1)' : 'scale(0.7) rotate(-20deg)', position: 'absolute' }}>
          <CloseIcon />
        </div>
      </button>

      {/* Dot animation keyframes */}
      <style>{`
        @keyframes chatDot {
          0%, 80%, 100% { opacity: 0.25; transform: scale(0.8); }
          40%            { opacity: 1;    transform: scale(1);   }
        }
        @media (max-width: 640px) {
          .s8-chat-field { font-size: 16px !important; }
        }
        @media (prefers-reduced-motion: reduce) {
          .s8-chat, .s8-chat * { transition: none !important; animation: none !important; }
        }
      `}</style>
    </>
  )
}

function UserBubble({ text }: { text: string }) {
  return (
    <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
      <div style={{
        background: ACCENT,
        color: '#fff',
        borderRadius: '14px 14px 4px 14px',
        padding: '9px 13px',
        fontSize: '14px',
        lineHeight: 1.55,
        maxWidth: '85%',
        whiteSpace: 'pre-wrap',
        wordBreak: 'break-word',
      }}>
        {text}
      </div>
    </div>
  )
}

function AssistantBubble({ text }: { text: string }) {
  return (
    <div style={{ display: 'flex', justifyContent: 'flex-start' }}>
      <div style={{
        background: 'rgba(240,237,232,0.06)',
        color: TEXT,
        borderRadius: '14px 14px 14px 4px',
        padding: '9px 13px',
        fontSize: '14px',
        lineHeight: 1.55,
        maxWidth: '92%',
        whiteSpace: 'pre-wrap',
        wordBreak: 'break-word',
        border: `1px solid ${BORDER}`,
      }}>
        <ReplyText text={text} />
      </div>
    </div>
  )
}

/**
 * An assistant reply with **bold**, links and line breaks (src/lib/chatFormat.js).
 * Every piece of the model's text is a React text node, never HTML.
 */
function ReplyText({ text }: { text: string }) {
  return (
    <>
      {formatReply(text).map((seg, i) => {
        const inner = seg.bold ? <strong style={{ fontWeight: 600, color: 'inherit' }}>{seg.text}</strong> : seg.text
        if (!seg.href) return <span key={i}>{inner}</span>
        return (
          <a
            key={i}
            href={seg.href}
            {...(seg.newTab ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
            style={{ color: ACCENT, textDecoration: 'underline', textUnderlineOffset: '2px', textDecorationThickness: '1px' }}
          >
            {inner}
          </a>
        )
      })}
    </>
  )
}

const fieldLabel: React.CSSProperties = {
  display: 'block', fontFamily: F_BODY, fontSize: '12px', fontWeight: 500, color: TEXT, marginBottom: '6px',
}

const fieldInput: React.CSSProperties = {
  width: '100%', boxSizing: 'border-box', background: BG,
  border: `1px solid ${BORDER}`, borderRadius: '10px',
  padding: '9px 12px', fontFamily: F_BODY, fontSize: '14px',
  color: TEXT, outline: 'none', lineHeight: 1.5,
}

/** Off-screen, out of the tab order and hidden from screen readers: only a bot fills it. */
const honeypotWrap: React.CSSProperties = {
  position: 'absolute', left: '-10000px', top: 'auto', width: '1px', height: '1px', overflow: 'hidden',
}

/**
 * The short "Message the team" form, inside the chat panel. Same Cue form,
 * same fields shape and same spam guard as the Contact page.
 */
function HandoffForm({ initialMessage, onClose, onSent }: { initialMessage: string; onClose: () => void; onSent: () => void }) {
  const [form, setForm] = useState({ name: '', email: '', phone: '', message: initialMessage })
  const [status, setStatus] = useState<'idle' | 'sending' | 'sent' | 'error'>('idle')
  const [errorMsg, setErrorMsg] = useState<string>(RETRY_MESSAGES.error)
  const [guard, setGuard] = useState<FormGuard | null>(null)
  const guardAt = useRef(0)
  const honeypotRef = useRef<HTMLInputElement | null>(null)
  const nameRef = useRef<HTMLInputElement | null>(null)
  const { containerRef: turnstileRef, token: turnstileToken, status: turnstileStatus, reset: resetTurnstile } = useTurnstile(guard?.turnstileSiteKey ?? null)

  // Fetch the render token as the form opens, retrying a couple of times on a blip.
  function loadGuard(): () => void {
    let live = true
    let timer: ReturnType<typeof setTimeout> | undefined
    const attempt = (n: number) => {
      fetchFormGuard(CONTACT_FORM_ID)
        .then(g => { if (live) { guardAt.current = Date.now(); setGuard(g) } })
        .catch(() => { if (live && n < 3) timer = setTimeout(() => attempt(n + 1), 2000 * n) })
    }
    attempt(1)
    return () => { live = false; if (timer) clearTimeout(timer) }
  }
  useEffect(loadGuard, [])
  const formRef = useRef<HTMLFormElement | null>(null)
  useEffect(() => {
    // Bring the form's top into view (the panel is short on a phone), then focus Name.
    formRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
    nameRef.current?.focus({ preventScroll: true })
  }, [])

  function fail(msg: string) {
    setErrorMsg(msg)
    setStatus('error')
  }

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!guard) { loadGuard(); return fail(RETRY_MESSAGES.not_ready) }
    if (guard.turnstileSiteKey && !turnstileToken && turnstileStatus !== 'error') return fail(RETRY_MESSAGES.check_pending)
    setStatus('sending')
    // The message is prefilled, so a fast visitor can press Send within
    // seconds. Cue quarantines a post sooner than its minimum fill time,
    // while still answering success, so hold it until that has passed.
    const wait = fillWaitMs(guardAt.current, guard.minFillMs)
    if (wait > 0) await new Promise(r => setTimeout(r, wait))
    try {
      const res = await fetch(FORM_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(buildSubmission(
          buildHandoffFields(form),
          guard,
          { honeypotValue: honeypotRef.current?.value ?? '', turnstileToken: turnstileToken },
        )),
      })
      const result = await readSubmitResult(res)
      if (result === 'sent') { setStatus('sent'); onSent(); return }
      // A Turnstile token is single use: re-arm the widget for the retry.
      resetTurnstile()
      fail(RETRY_MESSAGES[result])
    } catch {
      resetTurnstile()
      fail(RETRY_MESSAGES.error)
    }
  }

  // No side padding: Turnstile's widget needs 300px, and the panel is ~340px
  // wide on a phone, so the form uses the full width of the message column.
  const card: React.CSSProperties = {
    borderTop: `1px solid ${BORDER}`, paddingTop: '14px', marginTop: '4px',
  }

  if (status === 'sent') {
    return (
      <div role="status" style={card}>
        <p style={{ fontFamily: F_BODY, fontSize: '14px', color: TEXT, margin: 0, lineHeight: 1.55 }}>{HANDOFF_SENT}</p>
      </div>
    )
  }

  const sending = status === 'sending'
  return (
    <form ref={formRef} onSubmit={onSubmit} style={{ ...card, display: 'flex', flexDirection: 'column', gap: '12px', position: 'relative' }}>
      <div>
        <div style={{ fontFamily: F_BODY, fontSize: '14px', fontWeight: 600, color: TEXT, lineHeight: 1.3 }}>Message the team</div>
        <div style={{ fontFamily: F_BODY, fontSize: '12px', color: MUTED, marginTop: '2px', lineHeight: 1.5 }}>We reply by email.</div>
      </div>
      <div aria-hidden="true" style={honeypotWrap}>
        <label htmlFor="s8-chat-company_website">Company website</label>
        <input ref={honeypotRef} id="s8-chat-company_website" name={guard?.honeypotField ?? 'company_website'} type="text" tabIndex={-1} autoComplete="off" defaultValue="" />
      </div>
      <div>
        <label htmlFor="s8-chat-name" style={fieldLabel}>Name</label>
        <input ref={nameRef} id="s8-chat-name" className="s8-chat-field" type="text" required autoComplete="name" maxLength={200}
          value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} style={fieldInput} />
      </div>
      <div>
        <label htmlFor="s8-chat-email" style={fieldLabel}>Email</label>
        <input id="s8-chat-email" className="s8-chat-field" type="email" required autoComplete="email" maxLength={254}
          value={form.email} onChange={e => setForm(f => ({ ...f, email: e.target.value }))} style={fieldInput} />
      </div>
      <div>
        <label htmlFor="s8-chat-phone" style={fieldLabel}>Phone <span style={{ color: MUTED, fontWeight: 400 }}>(optional)</span></label>
        <input id="s8-chat-phone" className="s8-chat-field" type="tel" autoComplete="tel" maxLength={40}
          value={form.phone} onChange={e => setForm(f => ({ ...f, phone: e.target.value }))} style={fieldInput} />
      </div>
      <div>
        <label htmlFor="s8-chat-message" style={fieldLabel}>Message</label>
        <textarea id="s8-chat-message" className="s8-chat-field" required rows={4} maxLength={5000}
          placeholder="How can we help?"
          value={form.message} onChange={e => setForm(f => ({ ...f, message: e.target.value }))}
          style={{ ...fieldInput, resize: 'vertical', minHeight: '84px' }} />
      </div>
      {guard?.turnstileSiteKey && (
        // Reserves the widget's height so the button does not jump when it appears.
        <div ref={turnstileRef} style={{ minHeight: '65px' }} />
      )}
      {status === 'error' && (
        <p role="alert" style={{ fontFamily: F_BODY, fontSize: '12px', color: '#ef4444', margin: 0, lineHeight: 1.5 }}>
          {errorMsg}
        </p>
      )}
      <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
        <button
          type="submit"
          disabled={sending}
          style={{
            flex: 1, padding: '10px 14px', borderRadius: '10px',
            background: ACCENT, border: 'none', color: '#fff',
            fontFamily: F_BODY, fontSize: '14px', fontWeight: 600,
            cursor: sending ? 'default' : 'pointer', opacity: sending ? 0.6 : 1,
            transition: 'opacity 0.15s',
          }}
        >
          {sending ? 'Sending…' : 'Send'}
        </button>
        <button
          type="button"
          onClick={onClose}
          disabled={sending}
          style={{
            padding: '10px 12px', borderRadius: '10px',
            background: 'transparent', border: `1px solid ${BORDER}`, color: MUTED,
            fontFamily: F_BODY, fontSize: '13px', fontWeight: 500, cursor: 'pointer',
          }}
        >
          Back to chat
        </button>
      </div>
    </form>
  )
}
