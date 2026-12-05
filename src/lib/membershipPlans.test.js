// Run: npm test

import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  fetchCueMembership, formatPounds, foundingOpenFor, foundingPriceFor, joinUrl, loadPlans, mapCueRooms,
  mapCueTiers, mapSanityTiers, mergePlans, parseFoundingStatus, sortPlans, tiersUrl, withDefaultPerks,
} from './membershipPlans.js'
import { DEFAULT_PERKS } from '../config/membershipPerks.js'
import { membershipPageContent } from './membershipPageContent.js'

// A trimmed copy of Cue's live /api/membership/tiers response (2026-12-05),
// plus a retired producer plan, should one be switched back on.
const CUE_BODY = {
  tiers: [
    { id: 'creators', name: '808 Creators', monthly_price: 0, membership_type: 'custom', perks: ['Invite-only'] },
    { id: 't6', name: '808 DJ - 6 Months', monthly_price: 22, membership_type: 'dj', billing_model: 'prepaid_term', term_months: 6, term_price_pence: 13200, per_month_equivalent_pence: 2200, monthly_credit_pence: 2500, credit_rollover: true, plan_family: 'fam', perks: [] },
    { id: 'rolling', name: '808 DJ', monthly_price: '25', commitment_months: 0, membership_type: 'dj', monthly_credit_pence: 2500, perks: ['Cue perk'] },
    { id: 't3', name: '808 DJ - 3 Months', monthly_price: 25, membership_type: 'dj', billing_model: 'prepaid_term', term_months: 3, term_price_pence: 7500, monthly_credit_pence: 2500, perks: null },
    { id: 'p8-6', name: 'Producer Membership - 8hrs/mo (6 Month)', monthly_price: 100, hours_per_month: 8, commitment_months: 6, membership_type: 'producer', perks: [] },
  ],
}
const RENAMED_BODY = { tiers: CUE_BODY.tiers.map(t => ({ ...t, name: t.name.replace('808 DJ', '808 Member') })) }

const okResponse = body => ({ ok: true, json: async () => body })

// ── Cue mapping ──────────────────────────────────────────────────────────────

test('mapCueTiers keeps only the membership\'s tiers, by membership_type', () => {
  assert.deepEqual(mapCueTiers(CUE_BODY).map(p => p.key), ['t6', 'rolling', 't3'])
  assert.deepEqual(mapCueTiers(RENAMED_BODY).map(p => p.key), ['t6', 'rolling', 't3'], 'the same plans after the rename')
})

test('mapCueTiers maps fields and coerces numeric strings', () => {
  const p = mapCueTiers(CUE_BODY).find(x => x.key === 'rolling')
  assert.deepEqual(p, {
    key: 'rolling', name: '808 DJ', monthlyPrice: 25, commitmentMonths: 0, foundingPrice: null, monthlyCredit: 25, included: ['Cue perk'],
    billingModel: 'subscription', termMonths: null, termPrice: null, creditRollover: false, discountPercent: null, discountRoomIds: [],
    planFamily: null, memberRates: [], foundingOpen: false,
  })
  const t6 = mapCueTiers(CUE_BODY).find(x => x.key === 't6')
  assert.deepEqual([t6.billingModel, t6.termMonths, t6.termPrice, t6.monthlyPrice, t6.creditRollover, t6.planFamily], ['prepaid_term', 6, 132, 22, true, 'fam'])
})

test('mapCueTiers drops tiers with no id, no name or no positive price', () => {
  const plans = mapCueTiers({ tiers: [
    { id: 'a', name: '', monthly_price: 25, membership_type: 'dj' },
    { id: 'b', name: 'Free', monthly_price: 0, membership_type: 'dj' },
    { id: 'c', name: 'Broken', monthly_price: 'abc', membership_type: 'dj' },
    { name: 'No id', monthly_price: 25, membership_type: 'dj' },
    null,
  ] })
  assert.deepEqual(plans, [])
})

test('mapCueTiers reads any unexpected body as no plans', () => {
  for (const body of [null, undefined, '<!doctype html>', {}, { tiers: 'nope' }, []]) {
    assert.deepEqual(mapCueTiers(body), [])
  }
})

// ── Sanity mapping and merge ─────────────────────────────────────────────────

test('mapSanityTiers maps the stored tiers, term plans included, keyed by Cue tier id', () => {
  const plans = sortPlans(mapSanityTiers(membershipPageContent.tiers))
  assert.deepEqual(plans.map(p => [p.key, p.billingModel, p.termMonths, p.monthlyPrice]), [
    ['e782a93d-8bee-45ed-a8d5-5769e3a73783', 'subscription', null, 25],
    ['512521f1-a67d-4cba-81a0-0c1a2e58fda0', 'prepaid_term', 3, 25],
    ['ee2dda77-d87d-4920-b171-c7eae4e0350c', 'prepaid_term', 6, 22],
  ])
  assert.ok(plans.every(p => p.included.length > 0))
})

test('mapSanityTiers skips incomplete tiers and old producer tiers', () => {
  assert.deepEqual(mapSanityTiers([
    { name: 'X' },
    { track: 'producer', name: 'Producer Membership - 8hrs/mo (6 Month)', monthlyPrice: 100 },
    { track: 'band', name: 'Y', monthlyPrice: 5 },
  ]), [])
  assert.equal(mapSanityTiers([{ track: 'dj', name: 'Old DJ tier', monthlyPrice: 25 }]).length, 1, 'a tier saved with the dj track still counts')
  assert.deepEqual(mapSanityTiers(null), [])
})

test('mergePlans takes names, prices and perks from Cue, and the founding price from Sanity by Cue tier id', () => {
  const stored = mapSanityTiers([{ cueTierId: 'rolling', name: 'Whatever it was called', monthlyPrice: 25, foundingPrice: 20, included: ['Sanity perk'] }])
  for (const body of [CUE_BODY, RENAMED_BODY]) {
    const { plans, source } = mergePlans(mapCueTiers(body), stored)
    assert.equal(source, 'cue')
    const rolling = plans.find(p => p.key === 'rolling')
    assert.deepEqual(rolling.included, ['Cue perk'], 'perks are membership_tiers.perks')
    assert.equal(rolling.foundingPrice, 20, 'matched by id, whatever the name')
    assert.equal(plans.find(p => p.key === 't3').foundingPrice, null)
  }
})

test('mergePlans never matches by name', () => {
  const cue = mapCueTiers({ tiers: [{ id: 'x', name: '808 DJ', monthly_price: 25, membership_type: 'dj', perks: ['Cue'] }] })
  const stored = mapSanityTiers([{ name: '808 DJ', monthlyPrice: 25, foundingPrice: 20 }])
  assert.equal(mergePlans(cue, stored).plans[0].foundingPrice, null)
})

test('mergePlans gives a tier with empty perks the membership defaults', () => {
  const plans = mergePlans(mapCueTiers(CUE_BODY), []).plans
  assert.deepEqual(plans.find(p => p.key === 't6').included, DEFAULT_PERKS)
  assert.deepEqual(plans.find(p => p.key === 't3').included, DEFAULT_PERKS, 'null perks too')
  assert.deepEqual(withDefaultPerks({ included: ['Own'] }).included, ['Own'], 'own perks are kept')
})

test('mergePlans falls back to the Sanity tiers when Cue gave nothing', () => {
  const stored = mapSanityTiers(membershipPageContent.tiers)
  assert.deepEqual(mergePlans([], stored), { plans: stored, source: 'sanity' })
  assert.deepEqual(mergePlans(null, stored), { plans: stored, source: 'sanity' })
})

// ── Fetching with fallback ───────────────────────────────────────────────────

test('loadPlans uses Cue when the request succeeds', async () => {
  let calledWith
  const fetchImpl = async url => { calledWith = url; return okResponse(CUE_BODY) }
  const { plans, source } = await loadPlans({ fetchImpl, sanityTiers: membershipPageContent.tiers })
  assert.equal(source, 'cue')
  assert.equal(calledWith, tiersUrl())
  assert.equal(plans.length, 3)
})

test('loadPlans falls back to Sanity on a network error, a non-2xx, HTML, or an empty list', async () => {
  const failures = {
    network: async () => { throw new TypeError('Failed to fetch') },
    status: async () => ({ ok: false, json: async () => ({ error: 'Server error.' }) }),
    html: async () => ({ ok: true, json: async () => { throw new SyntaxError('Unexpected token <') } }),
    empty: async () => okResponse({ tiers: [] }),
  }
  for (const [name, fetchImpl] of Object.entries(failures)) {
    const { plans, source } = await loadPlans({ fetchImpl, sanityTiers: membershipPageContent.tiers })
    assert.equal(source, 'sanity', name)
    assert.equal(plans.length, 3, name)
  }
})

test('fetchCueMembership gives up after the timeout', async () => {
  const fetchImpl = (_url, init) => new Promise((_resolve, reject) => {
    init.signal.addEventListener('abort', () => reject(new Error('aborted')))
  })
  assert.deepEqual((await fetchCueMembership({ fetchImpl, timeoutMs: 10 })).plans, [])
})

// ── Display helpers ──────────────────────────────────────────────────────────

test('sortPlans: rolling first, then term plans by length', () => {
  assert.deepEqual(sortPlans(mapCueTiers(CUE_BODY)).map(p => p.key), ['rolling', 't3', 't6'])
  assert.deepEqual(sortPlans(mapCueTiers(RENAMED_BODY)).map(p => p.key), ['rolling', 't3', 't6'])
})

test('formatPounds', () => {
  assert.equal(formatPounds(25), '£25')
  assert.equal(formatPounds(16.25), '£16.25')
})

test('joinUrl opens Cue on the membership', () => {
  assert.equal(joinUrl(), 'https://book.studio-808.com/membership?type=dj')
})

// ── Founding ─────────────────────────────────────────────────────────────────

// founding-status as access-hub #727 sends it: per-plan answers and prices
// keyed by tier id, beside the old name-keyed map.
const LIVE_STATUS = {
  cap: 15, taken: 7, remaining: 8,
  prices: { '808 DJ': 1 },
  prices_by_tier_id: { rolling: 2000 },
  plans: [
    { id: 'rolling', name: '808 DJ', membership_type: 'dj', founding_offer_open: true, founding_price_pence: 2000 },
    { id: 't3', name: '808 DJ - 3 Months', membership_type: 'dj', founding_offer_open: false, founding_price_pence: null },
  ],
}

test('parseFoundingStatus reads the count, the cap and per-id prices in pounds, ignoring name-keyed prices', () => {
  assert.deepEqual(parseFoundingStatus(LIVE_STATUS), {
    remaining: 8, cap: 15,
    plans: { rolling: { open: true, price: 20 }, t3: { open: false, price: null } },
  })
})

test('parseFoundingStatus takes a price from prices_by_tier_id alone, without opening the offer', () => {
  const s = parseFoundingStatus({ cap: 15, remaining: 3, prices_by_tier_id: { rolling: 1800 } })
  assert.deepEqual(s.plans, { rolling: { open: null, price: 18 } })
  const rolling = { key: 'rolling', name: '808 Member', monthlyPrice: 25, foundingPrice: null, foundingOpen: true }
  assert.equal(foundingOpenFor(rolling, s), true, 'the tier\'s own flag decides')
  assert.equal(foundingPriceFor(rolling, s), 18)
  assert.equal(foundingPriceFor({ ...rolling, foundingOpen: false }, s), null)
})

test('parseFoundingStatus reads a failed or HTML response as unknown', () => {
  for (const body of [null, '<!doctype html>', {}]) {
    assert.deepEqual(parseFoundingStatus(body), { remaining: null, cap: 15, plans: {} })
  }
})

test('foundingPriceFor: the live price by id, before and after the rename', () => {
  const founding = parseFoundingStatus(LIVE_STATUS)
  for (const body of [CUE_BODY, RENAMED_BODY]) {
    const plans = mergePlans(mapCueTiers(body), []).plans
    assert.equal(foundingPriceFor(plans.find(p => p.key === 'rolling'), founding), 20)
    assert.equal(foundingPriceFor(plans.find(p => p.key === 't3'), founding), null)
  }
  const rolling = mapCueTiers(RENAMED_BODY).find(p => p.key === 'rolling')
  assert.equal(foundingPriceFor(rolling, parseFoundingStatus({ ...LIVE_STATUS, remaining: 0 })), null, 'none once full')
})

test('foundingPriceFor falls back to the stored price while the count is unknown, and never raises a price', () => {
  const plan = { key: 'rolling', name: 'x', monthlyPrice: 25, foundingPrice: 20, foundingOpen: true }
  assert.equal(foundingPriceFor(plan, parseFoundingStatus(null)), 20)
  assert.equal(foundingPriceFor({ ...plan, monthlyPrice: 15 }, parseFoundingStatus(null)), null)
  assert.equal(foundingPriceFor({ ...plan, billingModel: 'prepaid_term' }, parseFoundingStatus(null)), null, 'term plans have no founding price')
})

// ── Seed content ─────────────────────────────────────────────────────────────

test('membership copy has no em dashes', () => {
  assert.ok(!JSON.stringify(membershipPageContent).includes('\u2014'))
})

test('every array item in the seed content has a unique _key', () => {
  const walk = (node, path) => {
    if (Array.isArray(node)) {
      const objects = node.filter(x => x && typeof x === 'object')
      const keys = objects.map(x => x._key)
      assert.ok(keys.every(Boolean), `${path}: item without _key`)
      assert.equal(new Set(keys).size, keys.length, `${path}: duplicate _key`)
      node.forEach((x, i) => walk(x, `${path}[${i}]`))
    } else if (node && typeof node === 'object') {
      for (const [k, v] of Object.entries(node)) walk(v, `${path}.${k}`)
    }
  }
  walk(membershipPageContent, 'membershipPage')
})

test('the bundled copy is one membership: no producer track, picker or hours', () => {
  const c = membershipPageContent
  assert.equal(c.producer, undefined)
  assert.equal(c.selector, undefined)
  const text = JSON.stringify(c)
  for (const gone of ['I\'m a producer', 'Studio 4 only', 'WhatsApp', 'hours a month', 'Producer Membership', 'Two memberships']) {
    assert.ok(!text.includes(gone), gone)
  }
  assert.equal(c.dj.planLabel, 'Membership')
  assert.ok(c.dj.perks.some(p => /Studio 2/.test(p.body)), 'a perk for producers in Studio 2')
  assert.ok(/Studio 4/.test(c.studio4Note.body))
})

// ── Rooms ────────────────────────────────────────────────────────────────────

test('mapCueRooms maps the rate, hours and gates, and reads no rooms as []', () => {
  const [room] = mapCueRooms({ rooms: [{
    id: 's1', name: 'Studio 1', price_per_hour: 25,
    availability: [{ day_of_week: 1, is_open: true, open_time: '10:00', close_time: '23:00' }],
    member_hours: [{ day_of_week: 1, start_time: '02:00', end_time: '04:00', min_membership_type: 'dj', min_tier_id: null }],
  }] })
  assert.equal(room.rate, 25)
  assert.equal(room.availability.length, 1)
  assert.deepEqual(room.memberHours[0], { day: 1, start: '02:00', end: '04:00', type: 'dj', tierId: null })
  assert.equal(mapCueRooms({ rooms: [{ id: 'x', price_per_hour: 0 }] })[0].rate, null, 'no £0 rate')
  for (const body of [null, CUE_BODY, { rooms: 'nope' }]) assert.deepEqual(mapCueRooms(body), [])
})

test('fetchCueMembership returns plans, rooms and the minimum, and empties on failure', async () => {
  const ok = await fetchCueMembership({ fetchImpl: async () => okResponse({ ...CUE_BODY, rooms: [{ id: 's1', name: 'Studio 1', price_per_hour: 25 }], min_booking_hours: 2 }) })
  assert.equal(ok.plans.length, 3)
  assert.equal(ok.rooms[0].name, 'Studio 1')
  assert.equal(ok.minBookingHours, 2)
  assert.deepEqual(await fetchCueMembership({ fetchImpl: async () => { throw new Error('x') } }), { plans: [], rooms: [], minBookingHours: null })
})
