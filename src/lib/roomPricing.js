// A room's public price list, from Cue's bands (the tiers endpoint's
// rooms[].bands, access-hub #548): the pure part, so the node:test suite can
// check it. Nothing here hardcodes a price, a time or a minimum: when Cue sends
// no bands, every function returns its empty answer and the page falls back
// to the Sanity values.
//
// Plain JS with a .d.ts beside it, like membershipPlans.js.

import { formatPounds } from './membershipPlans.js'

const DAY_SHORT = { 0: 'Sun', 1: 'Mon', 2: 'Tue', 3: 'Wed', 4: 'Thu', 5: 'Fri', 6: 'Sat' }
/** Monday first, Sunday last: the order the days read in. */
const weekOrder = d => (d === 0 ? 7 : d)
const toMin = t => Number(t.slice(0, 2)) * 60 + Number(t.slice(3, 5))
/** Minutes in [start, end), an end at or before the start running past midnight. */
const spanMinutes = (start, end) => {
  const s = toMin(start)
  let e = toMin(end)
  if (e <= s) e += 1440
  return e - s
}

/** "Weekdays", "Weekends", "Every day", "Mon to Thu", "Mon, Wed" or "Fri". */
export function daysLabel(days) {
  const set = [...new Set(days)].sort((a, b) => weekOrder(a) - weekOrder(b))
  const key = set.join(',')
  if (key === '1,2,3,4,5') return 'Weekdays'
  if (key === '6,0') return 'Weekends'
  if (set.length === 7) return 'Every day'
  if (set.length === 1) return DAY_SHORT[set[0]]
  const run = set.every((d, i) => i === 0 || weekOrder(d) === weekOrder(set[i - 1]) + 1)
  return run ? `${DAY_SHORT[set[0]]} to ${DAY_SHORT[set[set.length - 1]]}` : set.map(d => DAY_SHORT[d]).join(', ')
}

/** "From" price: the lowest band, or null with no bands. */
export function fromPrice(bands) {
  const prices = (bands ?? []).map(b => b.price).filter(p => p > 0)
  return prices.length ? Math.min(...prices) : null
}

/**
 * One band's runs on one day, contiguous pieces joined: Cue can split a
 * price across two bands (Studio 4's Peak is 16:00 to 19:00 then 19:00 to
 * 02:00), which read as one window.
 */
function dayWindows(entries) {
  const out = []
  for (const e of [...entries].sort((a, b) => toMin(a.start) - toMin(b.start))) {
    const last = out[out.length - 1]
    if (last && last.end === e.start && last.end !== '00:00') last.end = e.end
    else out.push({ start: e.start, end: e.end })
  }
  return out
}

/**
 * The bands as rows people read, cheapest first: one per label and price,
 * each with its windows, one per set of days that share the same hours, in
 * week order. Studio 1's live Peak gives two windows:
 *   Peak  Weekdays 16:00 to 00:00
 *         Weekends 08:00 to 00:00
 * `start`/`end` are the usual window (the one most days share) and `days`
 * every day the band runs. `share` is the usual window as a fraction of all
 * rows' usual windows together, for the bar beside the row.
 */
export function priceRows(bands) {
  const groups = new Map()
  for (const b of bands ?? []) {
    const key = `${b.label}|${b.price}`
    if (!groups.has(key)) groups.set(key, { label: b.label, price: b.price, entries: [] })
    groups.get(key).entries.push(b)
  }
  const rows = [...groups.values()].map(g => {
    const byDay = new Map()
    for (const e of g.entries) {
      if (!byDay.has(e.day)) byDay.set(e.day, [])
      byDay.get(e.day).push(e)
    }
    // Group each day's windows by their hours, so "Weekdays 16:00 to 00:00" reads once.
    const byWindow = new Map()
    for (const [day, list] of byDay) {
      for (const w of dayWindows(list)) {
        const k = `${w.start}-${w.end}`
        if (!byWindow.has(k)) byWindow.set(k, { start: w.start, end: w.end, days: [] })
        byWindow.get(k).days.push(day)
      }
    }
    const firstDay = w => Math.min(...w.days.map(weekOrder))
    const windows = [...byWindow.values()]
      .sort((a, b) => firstDay(a) - firstDay(b) || toMin(a.start) - toMin(b.start))
      .map(w => ({ days: daysLabel(w.days), start: w.start, end: w.end, count: new Set(w.days).size }))
    const usual = [...windows].sort((a, b) => b.count - a.count || toMin(a.start) - toMin(b.start))[0]
    return {
      label: g.label,
      price: g.price,
      start: usual.start,
      end: usual.end,
      days: daysLabel([...byDay.keys()]),
      windows: windows.map(({ count, ...w }) => w),
      minutes: spanMinutes(usual.start, usual.end),
    }
  })
  rows.sort((a, b) => a.price - b.price || toMin(a.start) - toMin(b.start))
  const total = rows.reduce((n, r) => n + r.minutes, 0)
  return rows.map(({ minutes, ...r }) => ({ ...r, share: total > 0 ? minutes / total : 0 }))
}

/**
 * The days every row shares ("Weekdays"), or '' when they differ. Shared only
 * when each row has a single window on the same days: the card then names the
 * days once, beside the minimum, and each row shows its hours alone.
 */
export function sharedDays(rows) {
  const list = rows ?? []
  if (list.length === 0 || list.some(r => (r.windows ?? []).length !== 1)) return ''
  const days = [...new Set(list.map(r => r.windows[0].days))]
  return days.length === 1 ? days[0] : ''
}

/** "Weekdays 16:00 to 00:00", or "16:00 to 00:00" when the card names the days once. */
export function windowText(w, sharedDaysLabel = '') {
  return sharedDaysLabel ? `${w.start} to ${w.end}` : `${w.days} ${w.start} to ${w.end}`
}

/**
 * The bands with a room's included add-on priced in (Studio 4 with its
 * engineer, config/includedAddOns.js): what the booking page charges per
 * hour. Bands unchanged without one.
 */
export function withIncludedRate(bands, ratePerHour) {
  const add = Number(ratePerHour)
  if (!(add > 0)) return bands ?? []
  return (bands ?? []).map(b => ({ ...b, price: Math.round((b.price + add) * 100) / 100 }))
}

/** An hourly rate to the penny, the way Cue rounds one (Math.round(x * 100) / 100). */
export function roundPence(x) {
  return Math.round(Number(x) * 100) / 100
}

/**
 * The plan whose member rates a room's card shows: the cheapest membership
 * plan (per month) that Cue sends member rates for in this room. Null when
 * none does.
 */
export function memberPlanFor(plans, roomId) {
  const covering = (plans ?? []).filter(p => (p?.memberRates ?? []).some(r => r.roomId === roomId))
  if (covering.length === 0) return null
  return covering.reduce((a, b) => (b.monthlyPrice < a.monthlyPrice ? b : a))
}

/**
 * Rows with what a member on `plan` pays: Cue's member_price_per_hour for the
 * row's bands (same label and public price), rounded to the penny as Cue's
 * booking page rounds it, and only where it is below the public rate.
 * `member` is null otherwise.
 */
export function withMemberRates(rows, plan, roomId) {
  const bands = (plan?.memberRates ?? []).find(r => r.roomId === roomId)?.bands ?? []
  return (rows ?? []).map(r => {
    const rates = bands.filter(b => b.label === r.label && b.price === r.price).map(b => roundPence(b.memberPrice))
    const m = rates.length ? Math.min(...rates) : null
    return { ...r, member: m != null && m < r.price ? m : null }
  })
}

/**
 * Hand-written, not from Cue: Cue sends the monthly plan no discount and no
 * member rates, but its checkout charges monthly members member rates on
 * some peak bands. Update this sentence if the monthly plan changes.
 */
export const MONTHLY_MEMBER_RATES_LINE = 'Monthly members get member rates at selected peak times.'

/**
 * The price card's member-savings lines for a room, from Cue's plans:
 *   heading  "Members save up to 15%": the highest discount of any plan that
 *            covers the room
 *   note     "15% off every booking on the 6 month plan. 10% on 3 months."
 *            the prepaid plans' discounts, highest first, then the
 *            hand-written monthly line when there is a monthly plan
 * Both empty when no plan discounts the room.
 */
export function memberSavingsLines(plans, roomId) {
  const discounted = (plans ?? [])
    .filter(p => p?.discountPercent > 0 && p.termMonths > 0 && (p.discountRoomIds ?? []).includes(roomId))
    .sort((a, b) => b.discountPercent - a.discountPercent || b.termMonths - a.termMonths)
  if (discounted.length === 0) return { heading: '', note: '' }
  const [top, ...rest] = discounted
  const parts = [
    `${top.discountPercent}% off every booking on the ${top.termMonths} month plan.`,
    ...rest.map(p => `${p.discountPercent}% on ${p.termMonths} month${p.termMonths === 1 ? '' : 's'}.`),
  ]
  if ((plans ?? []).some(p => p && !(p.termMonths > 0))) parts.push(MONTHLY_MEMBER_RATES_LINE)
  return { heading: `Members save up to ${top.discountPercent}%`, note: parts.join(' ') }
}

/** "2 hours", "1 hour", "1.5 hours". */
export function hoursText(hours) {
  const n = Math.round(Number(hours) * 100) / 100
  return `${n} hour${n === 1 ? '' : 's'}`
}

/** "2-hour minimum". Empty without a minimum. */
export function minimumText(hours) {
  const n = Math.round(Number(hours) * 100) / 100
  return n > 0 ? `${n}-hour minimum` : ''
}

/** "From £37.50/hr · 2hr min": the short price line for cards and bars. Empty with no bands. */
export function fromPriceLine(bands, minHours) {
  const from = fromPrice(bands)
  if (from == null) return ''
  return minHours > 0 ? `From ${formatPounds(from)}/hr · ${minHours}hr min` : `From ${formatPounds(from)}/hr`
}

/**
 * Fills {minHours} in Sanity copy with Cue's minimum ("2 hours"). Without a
 * minimum, "sessions of {minHours} or more, any combination," reads as
 * "sessions in any combination,", and any other {minHours} is dropped, so
 * the sentence never shows a raw placeholder.
 */
export function fillMinHours(text, minHours) {
  const t = String(text ?? '')
  if (!t.includes('{minHours}')) return t
  if (Number(minHours) > 0) return t.replace(/\{minHours\}/g, hoursText(minHours))
  return t
    .replace(/sessions of \{minHours\} or more, any combination/g, 'sessions in any combination')
    .replace(/\s*\{minHours\}/g, '')
}

/**
 * A room's members-only hours for one membership type, as one short line:
 * "Every day, 02:00 to 04:00" when every gated day shares a window, else the
 * windows joined ("Weekdays 02:00 to 04:00, Sat 01:00 to 05:00"). Empty when
 * the room has no hours gated to that type. Studios 1 to 3 gate 02:00 to
 * 04:00 to members every night.
 */
export function memberWindowLine(memberHours, type) {
  const byWindow = new Map()
  for (const m of memberHours ?? []) {
    if (m?.type !== type || !m.start || !m.end) continue
    const k = `${m.start}-${m.end}`
    if (!byWindow.has(k)) byWindow.set(k, { start: m.start, end: m.end, days: [] })
    byWindow.get(k).days.push(m.day)
  }
  const windows = [...byWindow.values()]
  if (windows.length === 0) return ''
  if (windows.length === 1) return `${daysLabel(windows[0].days)}, ${windows[0].start} to ${windows[0].end}`
  return windows.map(w => `${daysLabel(w.days)} ${w.start} to ${w.end}`).join(', ')
}
