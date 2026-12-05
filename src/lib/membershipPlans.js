// Membership plans for /membership and the studio pages' membership
// blocks: the pure logic, with no React and no Sanity client, so the pages
// and the node:test suite share one copy. Plain JS with a .d.ts beside it,
// like studioFinder.js.
//
// Studio 808 sells ONE membership, for DJs and producers alike. Its plans
// (rolling monthly and the prepaid terms) come from Cue's public tiers
// endpoint at render time: names, prices, credit, discounts and perks. A
// plan with no perks shows the defaults in config/membershipPerks.js. The
// tiers stored on the Sanity membershipPage singleton are the fallback when
// that request fails.
//
// Nothing here reads a plan's NAME. Plans are told apart by Cue's tier id
// (founding prices, the Sanity fallback match), membership_type (which
// tiers are the membership) and billing_model / term_months (card order and
// anchors), so renaming a plan in Cue changes only the text on its card.
// Nothing here hardcodes a rate, a price or an opening time.

import { DEFAULT_PERKS } from '../config/membershipPerks.js'

/** Cue's API host. book.studio-808.com serves only the booking SPA, so an
 *  /api path there answers with index.html, never JSON. VITE_CUE_API_URL
 *  points a dev build at another Cue (a local one, say). */
const ENV_API_URL = typeof import.meta !== 'undefined' ? import.meta.env?.VITE_CUE_API_URL : undefined
export const CUE_API_URL = ENV_API_URL || 'https://access-hub-production.up.railway.app'

/** Studio 808's tenant on Cue. */
export const CUE_TENANT_ID = 'fcf37158-bb9e-4cc3-8573-f39e8cfe06b7'

/** Cue's membership page, where the Join buttons send people to sign up. */
export const CUE_MEMBERSHIP_URL = 'https://book.studio-808.com/membership'

/**
 * Cue's membership_type for the membership's plans. "dj" is Cue's stored
 * key from when there were two memberships; it is never shown. Every other
 * type is left out: "custom" (invite-only tiers such as 808 Creators) and
 * "producer" (the retired Studio 4 hours plans, should one be switched back
 * on in Cue).
 */
export const MEMBERSHIP_TYPE = 'dj'

/** Founding places when founding-status gives no cap. */
const DEFAULT_CAP = 15

const toNumber = v => (v === null || v === undefined || v === '' ? NaN : Number(v))
const cleanList = list =>
  (Array.isArray(list) ? list : []).filter(s => typeof s === 'string' && s.trim()).map(s => s.trim())
const cleanId = v => (typeof v === 'string' && v.trim() ? v.trim() : null)

/** Cue's join link. Cue's MembershipPage reads ?type= to open on the membership. */
export function joinUrl() {
  return `${CUE_MEMBERSHIP_URL}?type=${MEMBERSHIP_TYPE}`
}

/** The tiers endpoint URL for a tenant. */
export function tiersUrl(apiUrl = CUE_API_URL, tenantId = CUE_TENANT_ID) {
  return `${apiUrl}/api/membership/tiers?tenantId=${encodeURIComponent(tenantId)}`
}

/** The founding-status endpoint URL for a tenant. */
export function foundingStatusUrl(apiUrl = CUE_API_URL, tenantId = CUE_TENANT_ID) {
  return `${apiUrl}/api/membership/founding-status?tenant_id=${encodeURIComponent(tenantId)}`
}

/**
 * Cue's `{ tiers: [...] }` response as plans. Keeps only the membership's
 * tiers (MEMBERSHIP_TYPE) with an id, a name and a price above zero. Returns
 * [] for any body that is not the expected shape.
 */
export function mapCueTiers(body) {
  const tiers = Array.isArray(body?.tiers) ? body.tiers : []
  const plans = []
  for (const t of tiers) {
    if (!t || t.membership_type !== MEMBERSHIP_TYPE) continue
    const id = cleanId(t.id)
    const name = typeof t.name === 'string' ? t.name.trim() : ''
    const term = prepaidTerm(t)
    // A prepaid plan's price is its upfront term price; its monthly figure is
    // the per-month equivalent, whatever monthly_price holds.
    const monthlyPrice = term ? term.perMonth : toNumber(t.monthly_price)
    if (!id || !name || !(monthlyPrice > 0)) continue
    if (t.billing_model === 'prepaid_term' && !term) continue
    if (t.billing_model === 'one_off_pass') continue
    plans.push({
      key: id,
      name,
      monthlyPrice,
      commitmentMonths: term ? 0 : Math.max(0, toNumber(t.commitment_months) || 0),
      foundingPrice: null,
      // Booking credit each month in pounds (Cue sends pence), null when none.
      monthlyCredit: toNumber(t.monthly_credit_pence) > 0 ? toNumber(t.monthly_credit_pence) / 100 : null,
      included: cleanList(t.perks),
      billingModel: term ? 'prepaid_term' : 'subscription',
      termMonths: term ? term.months : null,
      termPrice: term ? term.price : null,
      creditRollover: Boolean(term) && t.credit_rollover === true,
      discountPercent: toNumber(t.member_discount_percent) > 0 ? toNumber(t.member_discount_percent) : null,
      discountRoomIds: toNumber(t.member_discount_percent) > 0 ? cleanList(t.member_discount_room_ids) : [],
      planFamily: cleanId(t.plan_family),
      // What a member on this plan pays per band, by room: Cue's member_rates,
      // priced server-side by effectiveRate, the function checkout charges with.
      memberRates: mapMemberRates(t.member_rates),
      // Whether a new joiner can get this plan's founding price right now.
      // Absent (a Cue that predates the flag) reads as closed.
      foundingOpen: t.founding_offer_open === true,
    })
  }
  return plans
}

/**
 * Cue's member_rates on a tier (access-hub server/utils/membershipTierPayload.ts
 * tierMemberRates): per discounted room, each public band with the rate a
 * member on this plan pays, already combined by checkout's rule (the band's
 * own member rate or the plan's percentage, whichever is lower). Unrounded,
 * as Cue sends it. [] for a tier without them.
 */
export function mapMemberRates(list) {
  const day = d => (Number.isInteger(toNumber(d)) && toNumber(d) >= 0 && toNumber(d) <= 6 ? toNumber(d) : null)
  const time = t => (typeof t === 'string' && HHMM.test(t) ? t.slice(0, 5) : null)
  return (Array.isArray(list) ? list : [])
    .filter(r => r && typeof r.room_id === 'string' && r.room_id)
    .map(r => ({
      roomId: r.room_id,
      bands: (Array.isArray(r.bands) ? r.bands : [])
        .map(b => ({
          day: day(b?.day_of_week), start: time(b?.start_time), end: time(b?.end_time),
          label: typeof b?.label === 'string' ? b.label.trim() : '',
          price: toNumber(b?.price_per_hour), memberPrice: toNumber(b?.member_price_per_hour),
        }))
        .filter(b => b.day != null && b.start && b.end && b.price > 0 && b.memberPrice > 0),
    }))
    .filter(r => r.bands.length > 0)
}

/**
 * A prepaid term plan's months, upfront price and per-month equivalent, all
 * in pounds, or null for any other plan. The per-month figure is Cue's
 * per_month_equivalent_pence, else the term price over the months.
 */
function prepaidTerm(t) {
  if (t?.billing_model !== 'prepaid_term') return null
  const months = toNumber(t.term_months)
  const pricePence = toNumber(t.term_price_pence)
  if (!Number.isInteger(months) || months < 1 || !(pricePence > 0)) return null
  const eqPence = toNumber(t.per_month_equivalent_pence)
  const perMonthPence = eqPence > 0 ? eqPence : Math.round(pricePence / months)
  return { months, price: pricePence / 100, perMonth: perMonthPence / 100 }
}

const HHMM = /^\d{2}:\d{2}/

/**
 * Cue's `rooms` (beside `tiers`) as rooms: id, name, public rate, opening
 * hours, gated members-only rows and public price bands. A room without a positive rate keeps
 * rate null rather than £0. Returns
 * [] for any body without rooms, such as a Cue that predates them.
 */
export function mapCueRooms(body) {
  const rooms = Array.isArray(body?.rooms) ? body.rooms : []
  const day = d => (Number.isInteger(toNumber(d)) && toNumber(d) >= 0 && toNumber(d) <= 6 ? toNumber(d) : null)
  const time = t => (typeof t === 'string' && HHMM.test(t) ? t.slice(0, 5) : null)
  return rooms.filter(r => r && typeof r.id === 'string' && r.id).map(r => {
    const rate = toNumber(r.price_per_hour)
    return {
      id: r.id,
      name: typeof r.name === 'string' ? r.name.trim() : '',
      rate: rate > 0 ? rate : null,
      availability: (Array.isArray(r.availability) ? r.availability : [])
        .map(a => ({ day: day(a?.day_of_week), isOpen: !!a?.is_open, open: time(a?.open_time), close: time(a?.close_time) }))
        .filter(a => a.day != null && a.open && a.close),
      memberHours: (Array.isArray(r.member_hours) ? r.member_hours : [])
        .map(m => ({ day: day(m?.day_of_week), start: time(m?.start_time), end: time(m?.end_time), type: m?.min_membership_type ?? null, tierId: m?.min_tier_id ?? null }))
        .filter(m => m.day != null && m.start && m.end),
      // Public price bands (access-hub #548): [] from a Cue that predates them.
      bands: (Array.isArray(r.bands) ? r.bands : [])
        .map(b => ({ day: day(b?.day_of_week), start: time(b?.start_time), end: time(b?.end_time), label: typeof b?.label === 'string' ? b.label.trim() : '', price: toNumber(b?.price_per_hour) }))
        .filter(b => b.day != null && b.start && b.end && b.price > 0),
    }
  })
}

/** A plan's perks, or the membership's defaults when Cue gave it none. */
export function withDefaultPerks(plan, defaults = DEFAULT_PERKS) {
  if (!plan || plan.included.length > 0) return plan
  return { ...plan, included: cleanList(defaults) }
}

/**
 * The Sanity-stored tiers as plans, with the same validity rules. A tier
 * with a term length and a term price is a prepaid plan, like Cue's.
 */
export function mapSanityTiers(tiers) {
  const plans = []
  for (const t of Array.isArray(tiers) ? tiers : []) {
    // Tiers saved before the single membership carry a track; only the
    // membership's own ("dj", Cue's key) count. New tiers have none.
    if (!t || (t.track != null && t.track !== MEMBERSHIP_TYPE)) continue
    const name = typeof t.name === 'string' ? t.name.trim() : ''
    const months = toNumber(t.termMonths)
    const termPrice = toNumber(t.termPrice)
    const prepaid = Number.isInteger(months) && months > 0 && termPrice > 0
    const monthlyPrice = prepaid ? pence(termPrice / months) : toNumber(t.monthlyPrice)
    if (!name || !(monthlyPrice > 0)) continue
    const founding = toNumber(t.foundingPrice)
    const credit = toNumber(t.monthlyCredit)
    plans.push({
      key: cleanId(t.cueTierId) ?? t._key ?? `tier-${plans.length}`,
      cueTierId: cleanId(t.cueTierId),
      name,
      monthlyPrice,
      commitmentMonths: prepaid ? 0 : Math.max(0, toNumber(t.commitmentMonths) || 0),
      foundingPrice: !prepaid && founding > 0 ? founding : null,
      monthlyCredit: credit > 0 ? credit : null,
      included: cleanList(t.included),
      billingModel: prepaid ? 'prepaid_term' : 'subscription',
      termMonths: prepaid ? months : null,
      termPrice: prepaid ? termPrice : null,
      creditRollover: prepaid && t.creditRollover === true,
    })
  }
  return plans
}

/**
 * The plans to show. Cue's plans win whenever Cue returned any: names,
 * prices, terms and perks are Cue's, a tier with no perks gets the defaults
 * (config/membershipPerks.js), and each takes the founding price of the
 * Sanity tier with its Cue tier id (and its monthly credit when Cue sends
 * none). Matching is by id only, never by name, so a renamed plan keeps its
 * match. With nothing from Cue, the Sanity tiers are used as they are.
 */
export function mergePlans(cuePlans, sanityPlans) {
  const cue = Array.isArray(cuePlans) ? cuePlans : []
  const stored = Array.isArray(sanityPlans) ? sanityPlans : []
  if (cue.length === 0) return { plans: stored, source: 'sanity' }
  const byId = new Map(stored.filter(p => p.cueTierId).map(p => [p.cueTierId, p]))
  const plans = cue.map(p => {
    const match = byId.get(p.key)
    return withDefaultPerks({ ...p, foundingPrice: match?.foundingPrice ?? p.foundingPrice, monthlyCredit: p.monthlyCredit ?? match?.monthlyCredit ?? null })
  })
  return { plans, source: 'cue' }
}

/**
 * Cue's live plans and rooms. Never throws: a network error, a timeout, a
 * non-2xx or a non-JSON body (the SPA's index.html) all come back empty,
 * which mergePlans reads as "use the Sanity tiers".
 */
export async function fetchCueMembership({ fetchImpl = globalThis.fetch, apiUrl = CUE_API_URL, tenantId = CUE_TENANT_ID, timeoutMs = 6000 } = {}) {
  const controller = typeof AbortController === 'function' ? new AbortController() : null
  const timer = controller ? setTimeout(() => controller.abort(), timeoutMs) : null
  try {
    const res = await fetchImpl(tiersUrl(apiUrl, tenantId), controller ? { signal: controller.signal } : undefined)
    if (!res?.ok) return { plans: [], rooms: [], minBookingHours: null }
    const body = await res.json()
    return { plans: mapCueTiers(body), rooms: mapCueRooms(body), minBookingHours: minBookingHoursOf(body) }
  } catch {
    return { plans: [], rooms: [], minBookingHours: null }
  } finally {
    if (timer) clearTimeout(timer)
  }
}

/** Cue's minimum booking length in hours (the one checkout enforces), null when absent. */
export function minBookingHoursOf(body) {
  const n = toNumber(body?.min_booking_hours)
  return n > 0 ? n : null
}

/** Cue's live plans merged with the Sanity tiers, falling back to them. Never throws. */
export async function loadPlans({ sanityTiers, ...opts } = {}) {
  const { plans } = await fetchCueMembership(opts)
  return mergePlans(plans, mapSanityTiers(sanityTiers))
}

export const isPrepaid = plan => plan?.billingModel === 'prepaid_term'

/**
 * The membership's plans in display order: rolling and minimum-term plans
 * first (by commitment, then price), then prepaid term plans by length.
 */
export function sortPlans(plans) {
  return [...(plans ?? [])].sort((a, b) =>
    Number(isPrepaid(a)) - Number(isPrepaid(b))
    || (a.termMonths ?? 0) - (b.termMonths ?? 0)
    || a.commitmentMonths - b.commitmentMonths || a.monthlyPrice - b.monthlyPrice)
}

/** £25, £16.25: whole pounds without pence. */
export function formatPounds(amount) {
  const n = Number(amount)
  if (!Number.isFinite(n)) return ''
  return Number.isInteger(n) ? `£${n}` : `£${n.toFixed(2)}`
}

/**
 * Cue's founding-status body. `remaining` is places left, null when unknown.
 * `plans` is keyed by Cue tier id: whether the offer is open to new joiners
 * and its price in pounds (Cue sends pence), from `plans[]` and from
 * `prices_by_tier_id` (access-hub #727). The older `prices` map, keyed by
 * tier NAME, is ignored: a renamed plan would lose its price. Any other
 * body, including the SPA's index.html, reads as unknown.
 */
export function parseFoundingStatus(body) {
  const remaining = v => (Number.isFinite(toNumber(v)) ? Math.max(0, toNumber(v)) : null)
  const plans = {}
  for (const p of Array.isArray(body?.plans) ? body.plans : []) {
    const id = cleanId(p?.id)
    if (!id) continue
    const pence = toNumber(p.founding_price_pence)
    plans[id] = { open: p.founding_offer_open === true, price: p.founding_offer_open === true && pence > 0 ? pence / 100 : null }
  }
  const byId = body && typeof body.prices_by_tier_id === 'object' && body.prices_by_tier_id ? body.prices_by_tier_id : {}
  for (const [rawId, pence] of Object.entries(byId)) {
    const id = cleanId(rawId)
    const n = toNumber(pence)
    if (!id || !(n > 0)) continue
    // A price alone does not open an offer: plans[] (or the tier's own flag) says whether it is open.
    plans[id] = { open: plans[id]?.open ?? null, price: plans[id]?.price ?? n / 100 }
  }
  return {
    remaining: remaining(body?.remaining),
    cap: toNumber(body?.cap) > 0 ? toNumber(body.cap) : DEFAULT_CAP,
    plans,
  }
}

/**
 * Whether a plan's founding offer is open to new joiners: founding-status's
 * per-plan answer when it gave one, else the tiers endpoint's
 * founding_offer_open on the plan. A plan from the Sanity fallback never has
 * an open offer, so the fallback shows nothing founding.
 */
export function foundingOpenFor(plan, founding) {
  if (!plan) return false
  const open = founding?.plans?.[plan.key]?.open
  return typeof open === 'boolean' ? open : plan.foundingOpen === true
}

/**
 * The founding price to show on a plan, or null for the standard price.
 * Only while the plan's offer is open (foundingOpenFor), and not once the
 * pool is KNOWN to be full (remaining 0); an unknown count keeps it. Cue's
 * live price for the plan's id wins over the Sanity-stored one. A prepaid
 * term plan has no founding price (it is one upfront payment, not a monthly
 * one).
 */
export function foundingPriceFor(plan, founding) {
  if (!plan || isPrepaid(plan)) return null
  if (!foundingOpenFor(plan, founding)) return null
  if (founding?.remaining === 0) return null
  const live = founding?.plans?.[plan.key]?.price
  const price = live > 0 ? live : plan.foundingPrice
  return price > 0 && price < plan.monthlyPrice ? price : null
}

/** Whether the founding line and founding terms show: while any plan shows a founding price. */
export function showsFounding(plans, founding) {
  return (plans ?? []).some(p => foundingPriceFor(p, founding) != null)
}

const pence = n => Math.round(n * 100) / 100

// ── Plan cards ───────────────────────────────────────────────────────────────

/**
 * A stable anchor for a plan card, from its billing, never its name:
 * "plan-monthly", "plan-3-months" (prepaid), "plan-6-month-minimum".
 */
export function planSlug(plan) {
  if (!plan) return ''
  if (isPrepaid(plan)) return `plan-${plan.termMonths}-months`
  return plan.commitmentMonths > 0 ? `plan-${plan.commitmentMonths}-month-minimum` : 'plan-monthly'
}

/**
 * Every plan's anchor, unique across the set: planSlug, with "-2", "-3" on
 * a repeat (two rolling plans, say), in display order. Keyed by plan key.
 */
export function planSlugs(plans) {
  const seen = new Map()
  const out = new Map()
  for (const p of sortPlans(plans)) {
    const base = planSlug(p)
    const n = (seen.get(base) ?? 0) + 1
    seen.set(base, n)
    out.set(p.key, n === 1 ? base : `${base}-${n}`)
  }
  return out
}

/**
 * The one plan that gets the "Best value" treatment: the lowest per-month
 * cost, the founding price counting while it is on offer; on a tie, the
 * longer term.
 */
export function heroPlanKey(plans, founding = null) {
  const list = sortPlans(plans)
  if (list.length === 0) return null
  const perMonth = p => foundingPriceFor(p, founding) ?? p.monthlyPrice
  const months = p => p.termMonths ?? p.commitmentMonths
  return list.reduce((a, b) => (perMonth(b) < perMonth(a) || (perMonth(b) === perMonth(a) && months(b) > months(a)) ? b : a)).key
}

/** Months the longest plan covers, at least 1: the length of every card's term meter. */
export function meterMonths(plans) {
  return Math.max(1, ...(plans ?? []).map(p => (isPrepaid(p) ? p.termMonths ?? 1 : Math.max(1, p.commitmentMonths))))
}

/**
 * The one founding line above the plans. Hidden once the pool is known
 * to be full. `remaining` null (count unknown) keeps the note and drops the
 * count and the bar, never a made-up number.
 */
export function foundingSummary(note, remaining, cap) {
  const label = String(note ?? '').trim()
  if (remaining === 0 || !label) return { show: false, label: '', count: '', taken: null, cap }
  if (remaining == null || !(cap > 0)) return { show: true, label, count: '', taken: null, cap }
  const left = Math.min(remaining, cap)
  return { show: true, label, count: `${left} of ${cap} places left`, taken: cap - left, cap }
}

// ── Plan card model: rolling and prepaid term ──────────────────────────────────

/** "Studio 1", "Studios 1, 2 and 3", "Studio 4 and The Loft": room names as one phrase. */
export function roomsPhrase(names) {
  const list = (Array.isArray(names) ? names : []).map(n => String(n ?? '').trim()).filter(Boolean)
  if (list.length === 0) return ''
  const join = parts => (parts.length === 1 ? parts[0] : `${parts.slice(0, -1).join(', ')} and ${parts[parts.length - 1]}`)
  const nums = list.map(n => n.match(/^Studio\s+(\S+)$/i)?.[1])
  if (list.length > 1 && nums.every(Boolean)) return `Studios ${join(nums)}`
  return join(list)
}

/**
 * The rolling plan a prepaid plan is measured against: the one in the same
 * plan family, else the one with the same monthly credit, else the cheapest
 * rolling plan. Null when there is no rolling plan.
 */
export function rollingCounterpart(plan, plans) {
  const rolling = sortPlans(plans).filter(p => !isPrepaid(p) && p.commitmentMonths === 0)
  if (!plan || rolling.length === 0) return null
  return (plan.planFamily && rolling.find(p => p.planFamily === plan.planFamily))
    ?? (plan.monthlyCredit > 0 && rolling.find(p => p.monthlyCredit === plan.monthlyCredit))
    ?? rolling.reduce((a, b) => (b.monthlyPrice < a.monthlyPrice ? b : a))
}

/** True for a perk line like "15% off every booking..." with this percentage. */
function isSameDiscount(line, percent) {
  const m = String(line ?? '').match(/(\d+(?:\.\d+)?)\s*%\s*off\b/i)
  return m != null && Number(m[1]) === Number(percent)
}

/**
 * Everything a plan card says, from the plan's own data. `rooms` names the
 * discount rooms; `founding` decides the founding price. Prices in pounds.
 *
 *   headline  { amount, unit }   "£25" "/mo", or "£75" "for 3 months"
 *   was       the struck-through standard price while a founding price shows
 *   subline   "£25 a month, paid upfront" on a prepaid plan
 *   credit    { amount: "£25 booking credit every month", note }
 *   discount  "10% off every booking in Studios 1, 2 and 3"
 *   perks     the plan's perks from Cue, minus its credit and discount lines (shown above)
 *   saving    "Save £18 against monthly over 6 months"
 *   terms     "Monthly rolling. Cancel anytime." or the prepaid terms
 *   termMonths  months the plan covers (1 for rolling), for the term meter
 */
export function planCardModel(plan, { plans = [], rooms = [], founding = null } = {}) {
  if (!plan) return null
  const prepaid = isPrepaid(plan)
  const founder = foundingPriceFor(plan, founding)
  const credit = plan.monthlyCredit > 0
    ? {
        amount: `${formatPounds(plan.monthlyCredit)} booking credit every month`,
        note: plan.creditRollover ? 'Unused credit rolls over until your term ends' : 'Unused credit expires each month',
      }
    : null
  const roomName = id => (Array.isArray(rooms) ? rooms : []).find(r => r.id === id)?.name ?? ''
  const where = roomsPhrase((plan.discountRoomIds ?? []).map(roomName))
  const discount = plan.discountPercent > 0
    ? `${plan.discountPercent}% off every booking${where ? ` in ${where}` : ''}`
    : ''

  let saving = ''
  if (prepaid) {
    const base = rollingCounterpart(plan, plans)
    if (base) {
      const baseMonthly = foundingPriceFor(base, founding) ?? base.monthlyPrice
      const save = pence(baseMonthly * plan.termMonths - plan.termPrice)
      if (save > 0 && plan.monthlyPrice < baseMonthly) saving = `Save ${formatPounds(save)} against monthly over ${plan.termMonths} months`
    }
  }

  // The rolling plan's terms line gives way to the founding terms in the
  // footnote while it shows a founding price (founding members have an
  // initial term), exactly as the page read before term plans.
  const terms = prepaid
    ? 'Paid upfront for the full term. Does not renew automatically.'
    : founder != null ? ''
      : plan.commitmentMonths > 0 ? `${plan.commitmentMonths}-month minimum, then monthly rolling.` : 'Monthly rolling. Cancel anytime.'

  return {
    prepaid,
    headline: prepaid
      ? { amount: formatPounds(plan.termPrice), unit: `for ${plan.termMonths} months` }
      : { amount: formatPounds(founder ?? plan.monthlyPrice), unit: '/mo' },
    was: founder != null ? formatPounds(plan.monthlyPrice) : '',
    subline: prepaid ? `${formatPounds(plan.monthlyPrice)} a month, paid upfront` : '',
    credit,
    discount,
    // Cue's perks often repeat the discount line built above from
    // member_discount_percent ("15% off every booking in Studios 1, 2 and 3"),
    // so a perk naming the same percentage off is dropped: it shows once.
    perks: plan.included.filter(line => !/credit/i.test(line) && !(discount && isSameDiscount(line, plan.discountPercent))),
    saving,
    terms,
    termMonths: prepaid ? plan.termMonths : Math.max(1, plan.commitmentMonths),
  }
}
