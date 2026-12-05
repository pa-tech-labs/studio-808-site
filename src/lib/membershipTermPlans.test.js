// Run: npm test
//
// /membership with prepaid term plans and the founding offer closing. The
// Cue responses come from lib/cueFixtures.js, the same ones a dev build
// renders with ?cue-fixture=<name>.

import { test } from 'node:test'
import assert from 'node:assert/strict'
import { cueFixture, fixtureFetch } from './cueFixtures.js'
import {
  fetchCueMembership, formatPounds, foundingPriceFor, heroPlanKey, mapCueRooms, mapCueTiers, mapSanityTiers,
  mergePlans, parseFoundingStatus, planCardModel, planSlug, roomsPhrase, showsFounding, sortPlans,
} from './membershipPlans.js'
import { membershipPageContent } from './membershipPageContent.js'

function load(name) {
  const fx = cueFixture(name)
  return {
    plans: mergePlans(mapCueTiers(fx.tiers), mapSanityTiers(membershipPageContent.tiers)).plans,
    rooms: mapCueRooms(fx.tiers),
    founding: parseFoundingStatus(fx.founding),
    body: fx.tiers,
  }
}
const card = (fx, key) => planCardModel(fx.plans.find(p => p.key === key), fx)

// ── Rolling plus two term plans, founding closed ─────────────────────────────

test('term plans, founding closed: rolling first, then the terms by length, and no producer plans', () => {
  const fx = load('term-plans')
  assert.deepEqual(sortPlans(fx.plans).map(p => p.key), ['dj-rolling', 'dj-3m', 'dj-6m'])
})

test('term plans, founding closed: the rolling card', () => {
  const m = card(load('term-plans'), 'dj-rolling')
  assert.deepEqual(m.headline, { amount: '£25', unit: '/mo' })
  assert.equal(m.was, '')
  assert.equal(m.subline, '')
  assert.deepEqual(m.credit, { amount: '£25 booking credit every month', note: 'Unused credit expires each month' })
  assert.deepEqual(m.perks, ['Member rates on all rooms', 'Members-only late-night hours'], 'Cue\'s own credit line gives way to the derived one')
  assert.equal(m.terms, 'Monthly rolling. Cancel anytime.')
  assert.equal(m.saving, '')
})

test('term plans, founding closed: the 3-month card', () => {
  const m = card(load('term-plans'), 'dj-3m')
  assert.deepEqual(m.headline, { amount: '£75', unit: 'for 3 months' })
  assert.equal(m.subline, '£25 a month, paid upfront')
  assert.deepEqual(m.credit, { amount: '£25 booking credit every month', note: 'Unused credit expires each month' })
  assert.equal(m.discount, '')
  assert.equal(m.terms, 'Paid upfront for the full term. Does not renew automatically.')
  assert.equal(m.saving, '', 'no saving line when the per-month cost matches monthly')
})

test('term plans, founding closed: the 6-month card', () => {
  const m = card(load('term-plans'), 'dj-6m')
  assert.deepEqual(m.headline, { amount: '£132', unit: 'for 6 months' })
  assert.equal(m.subline, '£22 a month, paid upfront')
  assert.deepEqual(m.credit, { amount: '£25 booking credit every month', note: 'Unused credit rolls over until your term ends' })
  assert.equal(m.discount, '10% off every booking in Studios 1, 2 and 3')
  assert.equal(m.saving, 'Save £18 against monthly over 6 months')
  assert.equal(m.terms, 'Paid upfront for the full term. Does not renew automatically.')
  assert.equal(m.termMonths, 6)
})

test('term plans, founding closed: Best value is the lowest per-month cost', () => {
  const fx = load('term-plans')
  assert.equal(heroPlanKey(fx.plans, fx.founding), 'dj-6m')
})

test('term plans, founding closed: nothing founding', () => {
  const fx = load('term-plans')
  assert.equal(fx.body.founding_offer_open, false)
  assert.equal(showsFounding(fx.plans, fx.founding), false)
  for (const p of fx.plans) assert.equal(foundingPriceFor(p, fx.founding), null, p.name)
})

test('a plan whose offer is closed shows no founding price while another plan\'s is open', () => {
  const fx = load('founding-open')
  const founding = { ...fx.founding, plans: { ...fx.founding.plans, 'dj-resident': { open: false, price: null } } }
  assert.equal(foundingPriceFor(fx.plans.find(p => p.key === 'dj-rolling'), founding), 20)
  assert.equal(foundingPriceFor(fx.plans.find(p => p.key === 'dj-resident'), founding), null)
})

// ── Founding open: the page as it was ────────────────────────────────────────

test('founding open: founding prices, the founding line, and Best value on the entry plan, as today', () => {
  const fx = load('founding-open')
  assert.deepEqual(sortPlans(fx.plans).map(p => p.key), ['dj-rolling', 'dj-resident'])
  assert.equal(showsFounding(fx.plans, fx.founding), true)
  assert.equal(heroPlanKey(fx.plans, fx.founding), 'dj-rolling')
  const m = card(fx, 'dj-rolling')
  assert.deepEqual(m.headline, { amount: '£20', unit: '/mo' })
  assert.equal(m.was, '£25')
  assert.equal(m.terms, '', 'the founding terms in the footnote cover a founding card')
  assert.equal(foundingPriceFor(fx.plans.find(p => p.key === 'dj-resident'), fx.founding), 45)
})

test('founding open on the rolling plan: term plans never take a founding price, and the saving is against what monthly costs', () => {
  const fx = load('term-plans-founding-open')
  assert.equal(foundingPriceFor(fx.plans.find(p => p.key === 'dj-6m'), fx.founding), null)
  assert.equal(heroPlanKey(fx.plans, fx.founding), 'dj-rolling', '£20 founding beats £22 a month')
  assert.equal(card(fx, 'dj-6m').saving, '', '6 x £20 is less than £132, so no saving to claim')
})

// ── The Cue rename: "808 DJ" becomes "808 Member", same ids ─────────────────

test('renamed in Cue: same order, anchors, Best value and card lines, only the names change', () => {
  const before = load('term-plans')
  const after = load('renamed')
  const view = fx => sortPlans(fx.plans).map(p => {
    const { perks, ...m } = card(fx, p.key)
    return { key: p.key, slug: planSlug(p), m, perks: perks.length }
  })
  assert.deepEqual(view(after), view(before))
  assert.equal(heroPlanKey(after.plans, after.founding), heroPlanKey(before.plans, before.founding))
  assert.deepEqual(sortPlans(after.plans).map(p => p.name), ['808 Member', '808 Member - 3 Months', '808 Member - 6 Months'], 'names exactly as Cue returns them')
})

test('renamed in Cue with founding open: the founding price follows the tier id, not the name', () => {
  for (const name of ['founding-open', 'term-plans-founding-open', 'renamed-founding-open']) {
    const fx = load(name)
    assert.equal(foundingPriceFor(fx.plans.find(p => p.key === 'dj-rolling'), fx.founding), 20, name)
    assert.equal(showsFounding(fx.plans, fx.founding), true, name)
  }
  // The fixture's name-keyed `prices` holds a nonsense £0.01: never read.
  const fx = load('renamed-founding-open')
  assert.deepEqual(card(fx, 'dj-rolling').headline, { amount: '£20', unit: '/mo' })
})

// ── On sale or not ───────────────────────────────────────────────────────────

test('a plan off sale in Cue is not rendered: Cue leaves it out, and nothing else names it', () => {
  const fx = cueFixture('term-plans')
  const offSale = { ...fx.tiers, tiers: fx.tiers.tiers.filter(t => t.id !== 'dj-3m') }
  const plans = mapCueTiers(offSale)
  assert.deepEqual(sortPlans(plans).map(p => p.key), ['dj-rolling', 'dj-6m'])
  assert.ok(!plans.some(p => p.key === 'dj-resident'), '808 Resident is off sale in this fixture, so absent')
})

test('a prepaid plan without a term price, and a day pass, are never shown', () => {
  const plans = mapCueTiers({ tiers: [
    { id: 'broken', name: 'Broken term', membership_type: 'dj', monthly_price: 25, billing_model: 'prepaid_term', term_months: 3, term_price_pence: null },
    { id: 'pass', name: 'Day Pass', membership_type: 'dj', monthly_price: 15, billing_model: 'one_off_pass' },
  ] })
  assert.deepEqual(plans, [])
})

test('a prepaid plan is read from its term price, whatever monthly_price holds', () => {
  const [p] = mapCueTiers({ tiers: [
    { id: 't', name: 'DJ 6', membership_type: 'dj', monthly_price: 0, billing_model: 'prepaid_term', term_months: 6, term_price_pence: 13250, per_month_equivalent_pence: null, monthly_credit_pence: 2500 },
  ] })
  assert.equal(p.termPrice, 132.5)
  assert.equal(p.monthlyPrice, 22.08)
  const m = planCardModel(p, { plans: [p] })
  assert.deepEqual(m.headline, { amount: '£132.50', unit: 'for 6 months' })
  assert.equal(m.subline, '£22.08 a month, paid upfront')
})

// ── Cue unreachable ──────────────────────────────────────────────────────────

test('Cue down: the Sanity plans show, with nothing founding even though they store founding prices', async () => {
  const cue = await fetchCueMembership({ fetchImpl: fixtureFetch('cue-down') })
  assert.deepEqual(cue.plans, [])
  const merged = mergePlans(cue.plans, mapSanityTiers(membershipPageContent.tiers))
  assert.equal(merged.source, 'sanity')
  assert.deepEqual(sortPlans(merged.plans).map(p => [p.name, planSlug(p)]), [
    ['808 Member', 'plan-monthly'], ['808 Member - 3 Months', 'plan-3-months'], ['808 Member - 6 Months', 'plan-6-months'],
  ])
  const live = parseFoundingStatus(cueFixture('founding-open').founding)
  assert.equal(showsFounding(merged.plans, live), false)
  for (const p of merged.plans) assert.equal(foundingPriceFor(p, live), null, p.name)
})

// ── Formatting ───────────────────────────────────────────────────────────────

test('money keeps whole pounds whole and otherwise shows pence', () => {
  assert.equal(formatPounds(75), '£75')
  assert.equal(formatPounds(132.5), '£132.50')
  assert.equal(formatPounds(18), '£18')
})

test('roomsPhrase', () => {
  assert.equal(roomsPhrase(['Studio 1', 'Studio 2', 'Studio 3']), 'Studios 1, 2 and 3')
  assert.equal(roomsPhrase(['Studio 4']), 'Studio 4')
  assert.equal(roomsPhrase(['Studio 4', 'The Loft']), 'Studio 4 and The Loft')
  assert.equal(roomsPhrase([]), '')
})

// ── Discount shown once ──────────────────────────────────────────────────────

test('a card shows the discount once when Cue also lists it as a perk', () => {
  const [p] = mapCueTiers({ tiers: [
    { id: 't6', name: '808 DJ - 6 Months', membership_type: 'dj', monthly_price: 0, billing_model: 'prepaid_term', term_months: 6, term_price_pence: 13200, monthly_credit_pence: 2500,
      member_discount_percent: 15, member_discount_room_ids: ['s1', 's2', 's3'],
      perks: ['£25.00 booking credit every month of your term.', '15% off every booking in Studios 1, 2 and 3', 'Access to members-only DJ hours'] },
  ] })
  const rooms = [{ id: 's1', name: 'Studio 1' }, { id: 's2', name: 'Studio 2' }, { id: 's3', name: 'Studio 3' }]
  const m = planCardModel(p, { plans: [p], rooms })
  assert.equal(m.discount, '15% off every booking in Studios 1, 2 and 3')
  assert.deepEqual(m.perks, ['Access to members-only DJ hours'])
})

test('a perk with a different percentage off still shows', () => {
  const [p] = mapCueTiers({ tiers: [
    { id: 't', name: 'DJ', membership_type: 'dj', monthly_price: 25, member_discount_percent: 10, member_discount_room_ids: [],
      perks: ['20% off merch', 'Members-only hours'] },
  ] })
  assert.deepEqual(planCardModel(p, { plans: [p] }).perks, ['20% off merch', 'Members-only hours'])
})
