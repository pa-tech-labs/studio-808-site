// Run: npm test
//
// The chat widget's "Message the team" handoff must reach the team through the
// Contact page's own Cue form, in the same shape, and the chat must never
// send anyone to WhatsApp or to admin@ (it may name priority WhatsApp support
// as a membership perk).

import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { buildHandoffFields, fillWaitMs, HANDOFF_SENT, MESSAGE_MAX, needsContactButton, prefillMessage } from '../src/lib/chatHandoff.js'
import { buildSubmission, CONTACT_FORM_ID } from '../src/lib/cueForm.js'

const CHAT_WIDGET = readFileSync('src/components/ChatWidget.tsx', 'utf8')
const CHAT_API = readFileSync('api/chat.js', 'utf8')
const CONTACT = readFileSync('src/pages/Contact.tsx', 'utf8')

const guard = { renderToken: 'fr1.1794.sig', honeypotField: 'company_website', turnstileSiteKey: null, turnstileField: 'turnstile_token', minFillMs: 3000 }

/** The keys of the fields object the Contact page passes to buildSubmission. */
function contactFieldKeys() {
  const m = CONTACT.match(/buildSubmission\(\s*\{([^}]*)\}/)
  assert.ok(m, 'Contact.tsx no longer calls buildSubmission({ ... }) inline: update this test')
  return m[1].split(',').map(p => p.split(':')[0].trim()).filter(Boolean).sort()
}

test('the handoff builds the same submission shape as the Contact page', () => {
  const fields = buildHandoffFields({ name: ' Sam ', email: 'sam@example.com', phone: '', message: 'Left my headphones in Studio 3' })
  assert.deepEqual(Object.keys(fields).sort(), contactFieldKeys())
  assert.deepEqual(buildSubmission(fields, guard), {
    name: 'Sam', email: 'sam@example.com', phone: null, message: 'Left my headphones in Studio 3', selected_services: [],
    render_token: 'fr1.1794.sig', company_website: '',
  })
  // Turnstile token only when the guard turns the check on, as on the Contact page.
  assert.equal(buildSubmission(fields, { ...guard, turnstileSiteKey: '0x4AAA' }, { turnstileToken: 'ts' }).turnstile_token, 'ts')
})

test('the widget posts to the Contact page form through cueForm.js, with the guard', () => {
  assert.match(CHAT_WIDGET, /submitUrl\(CONTACT_FORM_ID\)/)
  assert.match(CHAT_WIDGET, /fetchFormGuard\(CONTACT_FORM_ID\)/)
  assert.match(CHAT_WIDGET, /buildSubmission\(/)
  assert.match(CHAT_WIDGET, /readSubmitResult\(/)
  assert.match(CHAT_WIDGET, /RETRY_MESSAGES/)
  assert.match(CHAT_WIDGET, /useTurnstile\(/)
  assert.match(CHAT_WIDGET, /honeypotField/)
  assert.ok(!/\/api\/forms\//.test(CHAT_WIDGET), 'no hand-built Cue URL: use submitUrl')
  assert.equal(CONTACT_FORM_ID, '47a08cea-a18e-442d-8c4d-16cd07255ba3')
})

/**
 * What the chat must never say about WhatsApp: a number or wa.me link, or an
 * instruction to message the studio on WhatsApp. Naming priority WhatsApp
 * support as a membership perk is allowed.
 */
function whatsappContactProblems(src) {
  const problems = []
  if (/wa\.me|api\.whatsapp\.com|7348|(?:\+44\s?|\b0)7\d{3}\s?\d{3}\s?\d{3}/.test(src)) problems.push('a WhatsApp number or link')
  if (/\b(message|text|contact|reach|ping|write to|drop)\b[^.\n]{0,40}\b(on|via|over|through|by)\s+WhatsApp\b/i.test(src)
    || /\bWhatsApp\s+(us|me|the studio|the team)\b/i.test(src)) problems.push('an instruction to use WhatsApp')
  return problems
}

test('the chat names priority WhatsApp support as a perk, with no WhatsApp contact route or admin@', () => {
  assert.ok(!/whatsapp/i.test(CHAT_WIDGET), 'ChatWidget.tsx still mentions WhatsApp')
  assert.match(CHAT_API, /priority WhatsApp support/)
  assert.deepEqual(whatsappContactProblems(CHAT_API), [])
  for (const [name, src] of [['ChatWidget.tsx', CHAT_WIDGET], ['api/chat.js', CHAT_API]]) {
    assert.ok(!src.includes('admin@studio-808.com'), `${name} still contains admin@studio-808.com`)
  }
  assert.ok(!/few hours/.test(CHAT_API), 'no response time promised')
  assert.match(CHAT_API, /info@studio-808\.com/)
  assert.match(CHAT_API, /Message the team/)
  assert.match(CHAT_API, /Never say or suggest that you have passed on/)
})

test('the WhatsApp check fails on a WhatsApp number or link', () => {
  for (const bad of ['WhatsApp us on 07700 900123.', 'Priority WhatsApp support: +44 7700 900123', 'https://wa.me/447700900123', 'Call 07700900123']) {
    assert.ok(whatsappContactProblems(bad).includes('a WhatsApp number or link'), bad)
  }
})

test('the WhatsApp check fails on a "message us on WhatsApp" instruction', () => {
  for (const bad of ['Message us on WhatsApp and we will help.', 'You can message the studio on WhatsApp.', 'Just WhatsApp the team.', 'Contact the team via WhatsApp']) {
    assert.ok(whatsappContactProblems(bad).includes('an instruction to use WhatsApp'), bad)
  }
  assert.deepEqual(whatsappContactProblems('Members get priority WhatsApp support (members get answered first).'), [])
})

test('the system prompt keeps the door code and session extension answers', () => {
  assert.match(CHAT_API, /DOOR CODE \/ ACCESS CODE QUESTIONS/)
  assert.match(CHAT_API, /SESSION EXTENSION QUESTIONS/)
  assert.match(CHAT_API, /book\.studio-808\.com\/dashboard/)
})

test('the button shows for a person, lost property and problems, not for an ordinary question', () => {
  for (const t of ['Can I speak to someone?', 'I left my charger in Studio 2', 'I lost my USB', 'I forgot my headphones',
    'I want to make a complaint', 'Can I get a refund?', 'There was a problem with my session', 'Press "Message the team" below']) {
    assert.ok(needsContactButton(t), t)
  }
  for (const t of ['How much is Studio 3?', 'Do you have CDJs?', '', null]) assert.equal(needsContactButton(t), false, String(t))
})

test('triggers match whole words, so equipment answers do not show the button', () => {
  for (const t of ['Please bring your own headphones', 'Shure SM58 microphone and a Neumann U87 microphone',
    'Studio 2 has 2x Beyerdynamic DT 770 headphones', 'Humane prices', 'Lostprophets tribute night', 'unbroken record']) {
    assert.equal(needsContactButton(t), false, t)
  }
  for (const t of ['can I phone you', 'I left my headphones', 'Is there a phone number?', 'I lost my keys', 'Lost property',
    'The mixer is broken', 'Can I talk to a human?', 'I forgot my cable', 'I’ve forgotten my USB', 'you can’t help me']) {
    assert.ok(needsContactButton(t), t)
  }
})

test('the message is prefilled with only the visitor\'s own chat messages', () => {
  const msgs = [
    { role: 'user', content: 'Hi' },
    { role: 'assistant', content: 'Hello! How can I help?' },
    { role: 'user', content: '  I left my headphones in Studio 3 yesterday  ' },
    { role: 'user', content: '   ' },
  ]
  assert.equal(prefillMessage(msgs), 'Hi\n\nI left my headphones in Studio 3 yesterday')
  assert.equal(prefillMessage([]), '')
  // Never over Cue's limit; keeps the newest text.
  const long = prefillMessage([{ role: 'user', content: 'a'.repeat(MESSAGE_MAX) }, { role: 'user', content: 'latest' }])
  assert.equal(long.length, MESSAGE_MAX)
  assert.ok(long.endsWith('latest'))
})

test('a submit is held until Cue\'s minimum fill time has passed', () => {
  assert.ok(fillWaitMs(1000, 3000, 1500) >= 2500)
  assert.equal(fillWaitMs(1000, 3000, 10_000), 0)
})

test('the success message promises email, not a response time', () => {
  assert.equal(HANDOFF_SENT, 'Thanks, your message has reached the team. We reply by email.')
  assert.match(CHAT_WIDGET, /HANDOFF_SENT/)
})
