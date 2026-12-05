// Run: npm test

import { test } from 'node:test'
import assert from 'node:assert/strict'
import { foundingSummary, heroPlanKey, mapCueTiers, meterMonths, parseFoundingStatus, planSlug, planSlugs } from './membershipPlans.js'

// Cue's live tiers (2026-12-05), trimmed to the fields the cards read, plus
// a retired producer plan and an invite-only tier that must never show.
const TIERS = [
  { id: 'rolling', name: '808 DJ', monthly_price: 25, membership_type: 'dj', monthly_credit_pence: 2500 },
  { id: 't3', name: '808 DJ - 3 Months', monthly_price: 25, membership_type: 'dj', monthly_credit_pence: 2500, billing_model: 'prepaid_term', term_months: 3, term_price_pence: 7500 },
  { id: 't6', name: '808 DJ - 6 Months', monthly_price: 22, membership_type: 'dj', monthly_credit_pence: 2500, billing_model: 'prepaid_term', term_months: 6, term_price_pence: 13200, per_month_equivalent_pence: 2200 },
  { id: 'p8-6', name: 'Producer Membership - 8hrs/mo (6 Month)', monthly_price: 100, hours_per_month: 8, commitment_months: 6, membership_type: 'producer' },
  { id: 'creators', name: '808 Creators', monthly_price: 0, membership_type: 'custom' },
]
const PLANS = mapCueTiers({ tiers: TIERS })
const plan = key => PLANS.find(p => p.key === key)

test('only the membership\'s plans become cards: no producer or invite-only tiers', () => {
  assert.deepEqual(PLANS.map(p => p.key), ['rolling', 't3', 't6'])
})

test('planSlug anchors come from billing, never the name, and are distinct', () => {
  assert.equal(planSlug(plan('rolling')), 'plan-monthly')
  assert.equal(planSlug(plan('t3')), 'plan-3-months')
  assert.equal(planSlug(plan('t6')), 'plan-6-months')
  assert.equal(planSlug({ ...plan('rolling'), commitmentMonths: 3 }), 'plan-3-month-minimum')
  assert.equal(new Set(PLANS.map(planSlug)).size, PLANS.length)
  const renamed = mapCueTiers({ tiers: TIERS.map(t => ({ ...t, name: t.name.replace('808 DJ', '808 Member') })) })
  assert.deepEqual(renamed.map(planSlug), PLANS.map(planSlug))
  assert.equal(planSlug(null), '')
})

test('planSlugs keeps anchors unique when two plans share a billing shape', () => {
  const second = { ...plan('rolling'), key: 'rolling-2', monthlyPrice: 50 }
  assert.deepEqual([...planSlugs([...PLANS, second]).entries()], [
    ['rolling', 'plan-monthly'], ['rolling-2', 'plan-monthly-2'], ['t3', 'plan-3-months'], ['t6', 'plan-6-months'],
  ])
})

test('heroPlanKey picks the lowest per-month cost, the longer term on a tie', () => {
  assert.equal(heroPlanKey(PLANS), 't6')
  assert.equal(heroPlanKey(PLANS.filter(p => p.key !== 't6')), 't3', '£25 a month either way: the 3-month term wins the tie')
  assert.equal(heroPlanKey([]), null)
})

test('heroPlanKey counts an open founding price, found by tier id', () => {
  const founding = parseFoundingStatus({ cap: 15, remaining: 6, plans: [{ id: 'rolling', founding_offer_open: true, founding_price_pence: 2000 }] })
  assert.equal(heroPlanKey(PLANS, founding), 'rolling')
})

test('meterMonths is the longest term on offer, at least 1', () => {
  assert.equal(meterMonths(PLANS), 6)
  assert.equal(meterMonths([plan('rolling')]), 1)
  assert.equal(meterMonths([]), 1)
})

test('mapCueTiers reads monthly_credit_pence as pounds', () => {
  assert.equal(plan('rolling').monthlyCredit, 25)
  assert.equal(mapCueTiers({ tiers: [{ ...TIERS[0], monthly_credit_pence: null }] })[0].monthlyCredit, null)
})

test('foundingSummary: one line with a count and places taken, never a made-up count', () => {
  assert.deepEqual(foundingSummary('Founding price, locked for life', 2, 3), {
    show: true, label: 'Founding price, locked for life', count: '2 of 3 places left', taken: 1, cap: 3,
  })
  const unknown = foundingSummary('Founding price, locked for life', null, 3)
  assert.equal(unknown.show, true)
  assert.equal(unknown.count, '')
  assert.equal(unknown.taken, null)
  assert.equal(foundingSummary('Founding price, locked for life', 0, 3).show, false, 'gone once full')
  assert.equal(foundingSummary('', 2, 3).show, false, 'no copy, no line')
})
