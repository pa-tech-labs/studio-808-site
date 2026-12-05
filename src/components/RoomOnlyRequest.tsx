// "Want Studio 4 without an engineer?" on the Studio 4 page: a button that
// opens a short request form. It posts to the same Cue enquiry form as
// /contact (lib/cueForm.js), with the same spam guard, so the request lands
// in Cue like any other enquiry. Cue's form takes no subject or extra fields,
// so the subject and preferred dates lead the message (enquiryMessage).
// No room-only price is shown anywhere: it is quoted on request.

import { useEffect, useId, useRef, useState, type FormEvent } from 'react'
import { useTurnstile } from '../hooks/useTurnstile'
import {
  buildSubmission, CONTACT_FORM_ID, enquiryMessage, fetchFormGuard, readSubmitResult, RETRY_MESSAGES, submitUrl, type FormGuard,
} from '../lib/cueForm.js'

export const ROOM_ONLY_SUBJECT = 'Studio 4 without an engineer'

const EMPTY = { name: '', email: '', phone: '', dates: '', message: '' }

export default function RoomOnlyRequest() {
  const [open, setOpen] = useState(false)
  const [form, setForm] = useState(EMPTY)
  const [status, setStatus] = useState<'idle' | 'sending' | 'sent' | 'error'>('idle')
  const [errorMsg, setErrorMsg] = useState<string>(RETRY_MESSAGES.error)
  const [guard, setGuard] = useState<FormGuard | null>(null)
  const honeypotRef = useRef<HTMLInputElement | null>(null)
  const openerRef = useRef<HTMLButtonElement | null>(null)
  const firstFieldRef = useRef<HTMLInputElement | null>(null)
  const id = useId()
  const formId = `${id}-form`
  const { containerRef: turnstileRef, token: turnstileToken, status: turnstileStatus, reset: resetTurnstile } = useTurnstile(open ? guard?.turnstileSiteKey ?? null : null)

  // The render token is fetched when the form opens, not on every page view,
  // retrying a couple of times on a blip.
  function loadGuard(): () => void {
    let live = true
    let timer: ReturnType<typeof setTimeout> | undefined
    const attempt = (n: number) => {
      fetchFormGuard(CONTACT_FORM_ID)
        .then(g => { if (live) setGuard(g) })
        .catch(() => { if (live && n < 3) timer = setTimeout(() => attempt(n + 1), 2000 * n) })
    }
    attempt(1)
    return () => { live = false; if (timer) clearTimeout(timer) }
  }
  useEffect(() => (open && !guard ? loadGuard() : undefined), [open, guard])

  useEffect(() => { if (open) firstFieldRef.current?.focus() }, [open])

  function close() {
    setOpen(false)
    setStatus('idle')
    // The opener is back in the DOM on the next render.
    requestAnimationFrame(() => openerRef.current?.focus())
  }

  function fail(msg: string) {
    setErrorMsg(msg)
    setStatus('error')
  }

  async function onSubmit(e: FormEvent) {
    e.preventDefault()
    if (!guard) { loadGuard(); return fail(RETRY_MESSAGES.not_ready) }
    if (guard.turnstileSiteKey && !turnstileToken && turnstileStatus !== 'error') return fail(RETRY_MESSAGES.check_pending)
    setStatus('sending')
    try {
      const res = await fetch(submitUrl(CONTACT_FORM_ID), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(buildSubmission(
          {
            name: form.name,
            email: form.email,
            phone: form.phone || null,
            message: enquiryMessage(ROOM_ONLY_SUBJECT, [['Preferred dates', form.dates]], form.message),
            selected_services: ['Recording Studio'],
          },
          guard,
          { honeypotValue: honeypotRef.current?.value ?? '', turnstileToken },
        )),
      })
      const result = await readSubmitResult(res)
      if (result === 'sent') { setForm(EMPTY); return setStatus('sent') }
      // A Turnstile token is single use: re-arm the widget for the retry.
      resetTurnstile()
      fail(RETRY_MESSAGES[result])
    } catch {
      resetTurnstile()
      fail(RETRY_MESSAGES.error)
    }
  }

  const field = (key: keyof typeof EMPTY) => ({
    id: `${id}-${key}`,
    name: key,
    value: form[key],
    onChange: (e: { target: { value: string } }) => setForm(f => ({ ...f, [key]: e.target.value })),
  })

  return (
    <div className="s8-card s8-static ro-card">
      <p className="ro-lead">
        <strong>Want Studio 4 without an engineer?</strong> This is available on request.
      </p>

      {!open && (
        <button ref={openerRef} type="button" className="ro-open" aria-expanded="false" aria-controls={formId} onClick={() => setOpen(true)}>
          Send a request
        </button>
      )}

      {open && status === 'sent' && (
        <div className="ro-sent" role="status">
          <p><strong>Request sent.</strong> We will reply by email with availability and a quote.</p>
          <button type="button" className="ro-link" onClick={close}>Close</button>
        </div>
      )}

      {open && status !== 'sent' && (
        <form id={formId} className="ro-form" onSubmit={onSubmit} aria-label={ROOM_ONLY_SUBJECT}>
          <div aria-hidden="true" className="ro-honeypot">
            <label htmlFor={`${id}-company`}>Company website</label>
            <input ref={honeypotRef} id={`${id}-company`} name={guard?.honeypotField ?? 'company_website'} type="text" tabIndex={-1} autoComplete="off" defaultValue="" />
          </div>
          <div className="ro-field">
            <label htmlFor={`${id}-name`}>Name</label>
            <input ref={firstFieldRef} {...field('name')} type="text" autoComplete="name" required />
          </div>
          <div className="ro-field">
            <label htmlFor={`${id}-email`}>Email</label>
            <input {...field('email')} type="email" autoComplete="email" spellCheck={false} required />
          </div>
          <div className="ro-field">
            <label htmlFor={`${id}-phone`}>Phone <span>(optional)</span></label>
            <input {...field('phone')} type="tel" autoComplete="tel" />
          </div>
          <div className="ro-field">
            <label htmlFor={`${id}-dates`}>Preferred dates</label>
            <input {...field('dates')} type="text" placeholder="For example, weekday evenings in January" required />
          </div>
          <div className="ro-field">
            <label htmlFor={`${id}-message`}>Message <span>(optional)</span></label>
            <textarea {...field('message')} rows={4} placeholder="What are you working on?" />
          </div>
          {guard?.turnstileSiteKey && <div ref={turnstileRef} className="ro-turnstile" />}
          {status === 'error' && <p className="ro-error" role="alert">{errorMsg}</p>}
          <div className="ro-actions">
            <button type="submit" className="s8-btn" disabled={status === 'sending'}>
              {status === 'sending' ? 'Sending…' : 'Send request'}
            </button>
            <button type="button" className="ro-link" onClick={close}>Cancel</button>
          </div>
        </form>
      )}
    </div>
  )
}
