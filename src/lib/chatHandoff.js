// The chat widget's "Message the team" handoff (src/components/ChatWidget.tsx).
//
// The chat itself saves nothing and forwards nothing. When a visitor needs a
// person, the widget opens a short form that posts to the SAME Cue form as the
// Contact page (CONTACT_FORM_ID in ./cueForm.js), through the same spam guard.
// No second form, no second endpoint.

/**
 * Phrases (in the assistant's reply or the visitor's own message) that show
 * the button. Matched as whole words, so 'phone' does not fire on
 * "headphones" or "microphone", nor 'lost' on "Lostprophets".
 */
export const CONTACT_TRIGGERS = [
  // A person, or something the assistant cannot do.
  'speak to someone', 'talk to someone', 'human', 'real person',
  'contact you', 'email you', 'phone', 'call you', "can't help",
  'cannot help', 'more information', 'get in touch', 'message the team',
  // Lost property and problems.
  'left my', 'left behind', 'lost', 'forgot', 'forgotten', 'complaint',
  'complain', 'complained', 'complaining', 'refund', 'problem with',
  'issue with', 'not working', 'broken',
]

const escapeRe = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
// A trigger bounded by a non-letter/digit (or the ends), not inside a longer word.
const TRIGGER_RE = new RegExp(`(?<![a-z0-9])(?:${CONTACT_TRIGGERS.map(escapeRe).join('|')})(?![a-z0-9])`)

export function needsContactButton(text) {
  // Curly apostrophes (phones type them) read as straight ones: "can’t help".
  const lower = String(text ?? '').toLowerCase().replace(/\u2019/g, "'")
  return TRIGGER_RE.test(lower)
}

/** Cue's limit on the message field (access-hub server/forms/validateSubmission.js). */
export const MESSAGE_MAX = 5000

/**
 * The visitor's own chat messages, oldest first, as the form's starting text,
 * so they do not retype what they already told the assistant.
 */
export function prefillMessage(messages) {
  const text = (messages ?? [])
    .filter(m => m && m.role === 'user' && typeof m.content === 'string' && m.content.trim())
    .map(m => m.content.trim())
    .join('\n\n')
  return text.length > MESSAGE_MAX ? text.slice(text.length - MESSAGE_MAX) : text
}

/**
 * The visitor's fields, in exactly the shape the Contact page sends
 * (src/pages/Contact.tsx), so Cue records both the same way.
 */
export function buildHandoffFields(form) {
  const trim = v => (typeof v === 'string' ? v.trim() : '')
  return {
    name: trim(form.name),
    email: trim(form.email),
    phone: trim(form.phone) || null,
    message: trim(form.message) || null,
    selected_services: [],
  }
}

/** How long to hold a submit so it is never sooner than Cue's minimum fill time after the token. */
export function fillWaitMs(guardFetchedAt, minFillMs, now = Date.now()) {
  // A little margin over Cue's floor, so clock jitter never lands it in quarantine.
  return Math.max(0, guardFetchedAt + minFillMs + 250 - now)
}

export const HANDOFF_SENT = 'Thanks, your message has reached the team. We reply by email.'
