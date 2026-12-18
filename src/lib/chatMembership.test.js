// Run: npm test
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { chatPlanLines, FALLBACK_PLAN_LINES } from './chatMembership.js'

const ROOMS = [{ id: 's1', name: 'Studio 1' }, { id: 's2', name: 'Studio 2' }, { id: 's3', name: 'Studio 3' }]
const tier = t => ({ membership_type: 'dj', monthly_credit_pence: 2500, perks: [], ...t })
const LIVE = {
  rooms: ROOMS,
  tiers: [
    tier({ id: 'six', name: '808 Member - 6 Months', monthly_price: 22, billing_model: 'prepaid_term', term_months: 6, term_price_pence: 13200, per_month_equivalent_pence: 2200, credit_rollover: true, member_discount_percent: 15, member_discount_room_ids: ['s1', 's2', 's3'] }),
    tier({ id: 'three', name: '808 Member - 3 Months', monthly_price: 25, billing_model: 'prepaid_term', term_months: 3, term_price_pence: 7500, per_month_equivalent_pence: 2500, credit_rollover: true, member_discount_percent: 10, member_discount_room_ids: ['s1', 's2', 's3'] }),
    tier({ id: 'monthly', name: '808 Member', monthly_price: 25, billing_model: 'subscription' }),
  ],
}

test('chatPlanLines reads names, prices, credit and discounts from Cue, monthly first', () => {
  assert.equal(chatPlanLines(LIVE), FALLBACK_PLAN_LINES, 'the fallback matches what Cue sends today')
})

test('chatPlanLines follows Cue when a plan changes', () => {
  const changed = { ...LIVE, tiers: LIVE.tiers.map(t => (t.id === 'six' ? { ...t, name: '808 Member - Half Year', term_price_pence: 12600, member_discount_percent: 20 } : t)) }
  const lines = chatPlanLines(changed)
  assert.match(lines, /808 Member - Half Year: £126 for 6 months\..*20% off every booking in Studios 1, 2 and 3\./)
})

test('every fallback plan has £25 credit, and the term plans roll it over', () => {
  const lines = FALLBACK_PLAN_LINES.split('\n')
  assert.equal(lines.length, 3)
  for (const l of lines) assert.match(l, /£25 booking credit every month\./)
  assert.equal(lines.filter(l => /Unused credit rolls over until the term ends\./.test(l)).length, 2)
})

test('chatPlanLines is empty without plans, and the chat then uses the fallback', () => {
  assert.equal(chatPlanLines(null), '')
  assert.equal(chatPlanLines({ tiers: [] }), '')
  const chat = readFileSync('api/chat.js', 'utf8')
  assert.match(chat, /chatPlanLines\(await res\.json\(\)\)/)
  assert.match(chat, /return FALLBACK_PLAN_LINES/)
})
