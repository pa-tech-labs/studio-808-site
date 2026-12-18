// The chat's membership plans (api/chat.js), from the same live Cue tiers
// feed as /membership: plan names, prices, booking credit and discounts.
// When the feed cannot be reached, the chat uses FALLBACK_PLAN_LINES.

import { mapCueRooms, mapCueTiers, planCardModel, sortPlans } from './membershipPlans.js'

/**
 * Hand-written, not from Cue: Cue sends the monthly plan no discount, but
 * its checkout charges monthly members member rates on some peak bands.
 * Update this if the monthly plan changes.
 */
const MONTHLY_RATES = 'Member rates at selected peak times in Studios 1, 2 and 3.'

/**
 * HARD-CODED FALLBACK. Used only when Cue's tiers feed is unavailable.
 * These must be updated by hand whenever the plans change in Cue.
 * Last checked against Cue: 2026-12-18.
 */
export const FALLBACK_PLAN_LINES = [
  `- 808 Member (monthly): £25 a month. Monthly rolling. Cancel anytime. £25 booking credit every month. Unused credit expires each month. ${MONTHLY_RATES}`,
  '- 808 Member - 3 Months: £75 for 3 months. Paid upfront for the full term. Does not renew automatically. £25 booking credit every month. Unused credit rolls over until the term ends. 10% off every booking in Studios 1, 2 and 3.',
  '- 808 Member - 6 Months: £132 for 6 months. Paid upfront for the full term. Does not renew automatically. £25 booking credit every month. Unused credit rolls over until the term ends. 15% off every booking in Studios 1, 2 and 3.',
].join('\n')

const sentence = s => (s ? (/[.!?]$/.test(s) ? s : `${s}.`) : '')

/**
 * One line per plan, monthly first, from Cue's tiers response: name, price,
 * terms, credit and discount, worded as the plan cards word them. Empty
 * when the body holds no membership plans.
 */
export function chatPlanLines(body) {
  const plans = sortPlans(mapCueTiers(body))
  const rooms = mapCueRooms(body)
  return plans.map(plan => {
    const m = planCardModel(plan, { plans, rooms })
    const price = m.prepaid
      ? `${m.headline.amount} ${m.headline.unit}`
      : `${m.headline.amount} a month`
    const label = m.prepaid ? plan.name : `${plan.name} (monthly)`
    const parts = [
      `${price}.`,
      sentence(m.terms),
      m.credit ? sentence(m.credit.amount.replace(/^./, c => c.toUpperCase())) : '',
      m.credit ? sentence(m.credit.note.replace('your term', 'the term')) : '',
      m.discount ? sentence(m.discount.replace(/^./, c => c.toUpperCase())) : m.prepaid ? '' : MONTHLY_RATES,
    ].filter(Boolean)
    return `- ${label}: ${parts.join(' ')}`
  }).join('\n')
}
