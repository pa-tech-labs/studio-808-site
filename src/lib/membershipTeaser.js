// The short membership block on /dj-studio: the pure part, so the node:test
// suite can check which plan and which fallback it picks without rendering
// React. Everything comes from the same sources as /membership: copy and
// perks from the membershipPage singleton (or its bundled copy), plans from
// Cue (or the singleton's tiers). Studio 808 has one membership, so there is
// one block.

import { membershipPageContent } from './membershipPageContent.js'
import { formatPounds, foundingPriceFor, heroPlanKey, joinUrl, showsFounding, sortPlans } from './membershipPlans.js'
import { fillMinHours } from './roomPricing.js'

const PERK_COUNT = 3

/** lib/links.ts's MEMBERSHIP_PATH; .ts is out of reach of the node:test suite. */
const MEMBERSHIP_PATH = '/membership'

/** The first sentence of a paragraph, for a one-line intro. */
export function firstSentence(text) {
  const t = String(text ?? '').trim()
  const m = t.match(/^(.+?[.!?])(\s|$)/)
  return m ? m[1] : t
}

/**
 * The price line, from the lowest monthly figure (a prepaid plan's per-month
 * equivalent counts). A plan shows its founding price while its offer is
 * open (foundingPriceFor) next to the standard price. Empty until there are
 * plans, and with only the Sanity fallback (no live prices to show).
 */
export function teaserPriceLine(plans, founding, source = 'cue') {
  const list = sortPlans(plans)
  if (list.length === 0 || source !== 'cue') return ''
  const effective = p => foundingPriceFor(p, founding) ?? p.monthlyPrice
  const cheapest = list.reduce((a, b) => (effective(b) < effective(a) ? b : a))
  const from = list.length > 1 ? 'From ' : ''
  const standard = `${formatPounds(cheapest.monthlyPrice)}/mo`
  const founder = foundingPriceFor(cheapest, founding)
  return founder != null
    ? `${from}${formatPounds(founder)}/mo founding, then ${standard}`
    : `${from}${standard}`
}

/**
 * Three points beside the plan card: the membership's perk cards, or the
 * entry plan's "What's included" when there are no cards.
 */
export function teaserPerks(copy, plans) {
  const cards = (copy?.perks ?? []).filter(p => p?.title)
  if (cards.length > 0) return cards.slice(0, PERK_COUNT).map(p => ({ title: p.title, body: p.body ?? '' }))
  const entry = sortPlans(plans)[0]
  return (entry?.included ?? []).slice(0, PERK_COUNT).map(title => ({ title, body: '' }))
}

/**
 * Everything the block renders. `content` is the singleton (null or
 * undefined reads as the bundled copy); `plans` may be empty while Cue is
 * loading. `minBookingHours` (Cue's) fills {minHours} in the perks.
 */
export function teaserModel({ content, plans, founding, minBookingHours = null, source = 'cue' }) {
  const c = content ?? membershipPageContent
  const fallback = membershipPageContent.dj
  const copy = c.dj ?? fallback
  // Nothing founding without Cue's live plans, or once no plan's offer is open.
  const f = source === 'cue' ? founding : null
  const isFounding = source === 'cue' && showsFounding(plans, f)
  return {
    eyebrow: c.eyebrow || membershipPageContent.eyebrow,
    heading: copy.heading || fallback.heading,
    intro: firstSentence(copy.intro || fallback.intro),
    priceLine: teaserPriceLine(plans, f, source),
    creditLine: copy.creditLine || '',
    // {minHours} in a perk is Cue's minimum booking length ("2 hours").
    perks: teaserPerks(copy, plans).map(p => ({ title: fillMinHours(p.title, minBookingHours), body: fillMinHours(p.body, minBookingHours) })),
    // The one founding line, as on /membership: the note, then the places left.
    founding: {
      show: isFounding && Boolean(copy.foundingPriceNote),
      note: copy.foundingPriceNote || '',
      remaining: founding?.remaining ?? null,
      cap: founding?.cap ?? 15,
    },
    /** The plan the block shows as a card: /membership's "Best value" plan. */
    heroKey: heroPlanKey(plans, f),
    /** Whether the founding terms show under the card. */
    isFounding,
    livePrices: source === 'cue',
    bestValueLabel: copy.bestValueLabel || fallback.bestValueLabel,
    foundingTerms: copy.foundingTerms || '',
    planJoinLabel: copy.joinLabel || 'Join Now',
    seeHref: MEMBERSHIP_PATH,
    joinHref: joinUrl(),
    joinLabel: copy.cta?.buttonLabel || 'Join the membership',
  }
}
