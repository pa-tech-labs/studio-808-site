// What each room is for, in plain words, so nobody books one room expecting
// another. Shown beside the room's price card, and as one line on the home
// page card.
//
// Sanity's studio.positioning and studio.positioningShort win when they are
// filled in; these are the fallbacks until then, and when Sanity is down.
// Keyed by room name as Cue and Sanity spell it, case-insensitively.

export const STUDIO_4_PATH = '/main-production-studio'

/** The words in a positioning text that link to the Studio 4 page. */
export const STUDIO_4_LINK_TEXT = 'book Studio 4'

export const ROOM_POSITIONING = {
  'studio 2': {
    text: 'Studio 2 is our writing and beat-making room: a budget space for sketching ideas, building beats and pre-production. It is not set up for critical mixing or mastering, and you may hear some sound from neighbouring rooms. For mixing, mastering or serious production, book Studio 4.',
    short: 'A budget writing and beat-making room, not set up for mixing or mastering.',
  },
  'studio 4': {
    text: 'Studio 4 is our isolated, pro-equipped room for serious production, mixing and mastering. Every session includes our in-house engineer as standard.',
    short: '',
  },
}

const clean = v => (typeof v === 'string' ? v.trim() : '')

/**
 * The room's positioning: { text, short }, Sanity's first, then the fallback.
 * Empty strings when the room has none.
 */
export function roomPositioning(roomName, sanity = null) {
  const fallback = ROOM_POSITIONING[clean(roomName).toLowerCase()] ?? { text: '', short: '' }
  return {
    text: clean(sanity?.positioning) || fallback.text,
    short: clean(sanity?.positioningShort) || fallback.short,
  }
}

/**
 * Splits a text around the first "book Studio 4" (any case) so that phrase
 * can be a link: [{ text }, { text, href }, { text }]. Without the phrase, or
 * on the Studio 4 page itself (selfPath), one plain part.
 */
export function linkStudio4(text, selfPath = null) {
  const i = text.toLowerCase().indexOf(STUDIO_4_LINK_TEXT.toLowerCase())
  if (i < 0 || selfPath === STUDIO_4_PATH) return text ? [{ text }] : []
  const end = i + STUDIO_4_LINK_TEXT.length
  return [
    { text: text.slice(0, i) },
    { text: text.slice(i, end), href: STUDIO_4_PATH },
    { text: text.slice(end) },
  ].filter(p => p.text)
}
