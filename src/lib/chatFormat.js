// Minimal, safe formatting for the chat assistant's replies
// (src/components/ChatWidget.tsx).
//
// The model sometimes writes **bold**, and replies carry booking URLs and
// email addresses. This turns a reply into plain segments that React renders
// as text, <strong> or <a>. Nothing here produces HTML: the model's text is
// only ever a text node, so a reply containing <script> is shown as text.
// Line breaks stay in the text; the bubble keeps white-space: pre-wrap.
//
// Supported: **bold**, https:// URLs, bare book.studio-808.com links, and
// email addresses. Anything else (headings, lists, tables) is shown as typed;
// the system prompt in api/chat.js asks for plain sentences.

// https URLs, bare booking-site links, or email addresses.
const LINK_RE = /(https:\/\/[^\s<>"'`]+)|((?:www\.)?book\.studio-808\.com(?:\/[^\s<>"'`]*)?)|([A-Za-z0-9._%+-]+@[A-Za-z0-9-]+(?:\.[A-Za-z0-9-]+)*\.[A-Za-z]{2,})/g

// Punctuation that ends a sentence rather than the URL.
const TRAILING = /[.,;:!?)\]}*]+$/

/**
 * @typedef {{ text: string, bold: boolean, href?: string, newTab?: boolean }} Segment
 */

/** Split a run of text into text and link segments. */
function linkify(text, bold) {
  /** @type {Segment[]} */
  const out = []
  let last = 0
  for (const m of text.matchAll(LINK_RE)) {
    let [raw] = m
    const trail = raw.match(TRAILING)?.[0] ?? ''
    raw = raw.slice(0, raw.length - trail.length)
    if (!raw) continue
    const start = m.index
    if (start > last) out.push({ text: text.slice(last, start), bold })
    if (m[3]) {
      out.push({ text: raw, bold, href: `mailto:${raw}` })
    } else {
      const href = m[1] ? raw : `https://${raw}`
      out.push({ text: raw, bold, href, newTab: true })
    }
    last = start + raw.length
  }
  if (last < text.length) out.push({ text: text.slice(last), bold })
  return out
}

/** A reply as segments: text, bold text, and links (https or mailto only). */
export function formatReply(text) {
  const src = String(text ?? '')
  /** @type {Segment[]} */
  const out = []
  // **bold** on one line, non-empty. An unmatched ** stays as typed.
  const BOLD_RE = /\*\*([^*\n]+?)\*\*/g
  let last = 0
  for (const m of src.matchAll(BOLD_RE)) {
    if (m.index > last) out.push(...linkify(src.slice(last, m.index), false))
    out.push(...linkify(m[1], true))
    last = m.index + m[0].length
  }
  if (last < src.length) out.push(...linkify(src.slice(last), false))
  return out
}
