// Run: npm test

import { test } from 'node:test'
import assert from 'node:assert/strict'
import { firstSentence, teaserModel, teaserPerks, teaserPriceLine } from './membershipTeaser.js'
import { mapCueTiers, mapSanityTiers, mergePlans, parseFoundingStatus } from './membershipPlans.js'
import { membershipPageContent } from './membershipPageContent.js'

const tiers = name => [
  { id: 'creators', name: '808 Creators', monthly_price: 0, membership_type: 'custom', perks: [] },
  { id: 'rolling', name, monthly_price: 25, commitment_months: 0, membership_type: 'dj', monthly_credit_pence: 2500, perks: [] },
  { id: 't6', name: `${name} - 6 Months`, monthly_price: 22, membership_type: 'dj', billing_model: 'prepaid_term', term_months: 6, term_price_pence: 13200, monthly_credit_pence: 2500, perks: [] },
  { id: 'p8-6', name: 'Producer Membership - 8hrs/mo (6 Month)', monthly_price: 100, hours_per_month: 8, commitment_months: 6, membership_type: 'producer', perks: [] },
]
const STORED = mapSanityTiers(membershipPageContent.tiers)
// The rolling plan's founding offer open, as Cue had it before it closed.
const open = list => list.map(t => ({ ...t, founding_offer_open: t.id === 'rolling' }))
const CUE_PLANS = mergePlans(mapCueTiers({ tiers: open(tiers('808 DJ')) }), STORED).plans
const RENAMED_PLANS = mergePlans(mapCueTiers({ tiers: open(tiers('808 Member')) }), STORED).plans
const CLOSED_PLANS = mergePlans(mapCueTiers({ tiers: tiers('808 DJ') }), STORED).plans
const SANITY_PLANS = mergePlans([], STORED).plans
const LIVE = parseFoundingStatus({ cap: 15, remaining: 8, prices: { '808 DJ': 1 }, plans: [{ id: 'rolling', founding_offer_open: true, founding_price_pence: 2000 }] })
const UNKNOWN = parseFoundingStatus(null)
const FULL = parseFoundingStatus({ cap: 15, remaining: 0 })

// ── The one membership ───────────────────────────────────────────────────────

test('the teaser takes the membership copy, perks, plans and join link', () => {
  const m = teaserModel({ content: membershipPageContent, plans: CUE_PLANS, founding: LIVE })
  assert.equal(m.heading, membershipPageContent.dj.heading)
  assert.deepEqual(m.perks.map(p => p.title), ['Play at 808 events', 'Get featured', 'Member-only discounts'])
  assert.equal(m.priceLine, 'From £20/mo founding, then £25/mo')
  assert.equal(m.creditLine, membershipPageContent.dj.creditLine)
  assert.equal(m.joinHref, 'https://book.studio-808.com/membership?type=dj')
  assert.equal(m.seeHref, '/membership')
  assert.equal(m.joinLabel, 'Join the membership')
  assert.equal(m.heroKey, 'rolling', '£20 founding beats £22 a month')
})

test('renamed in Cue: the teaser is unchanged, the founding price found by id', () => {
  const before = teaserModel({ content: membershipPageContent, plans: CUE_PLANS, founding: LIVE })
  const after = teaserModel({ content: membershipPageContent, plans: RENAMED_PLANS, founding: LIVE })
  assert.deepEqual(after, before)
})

test('never more than three perks', () => {
  const copy = { perks: [1, 2, 3, 4, 5].map(n => ({ title: `Perk ${n}`, icon: 'tag' })) }
  assert.equal(teaserPerks(copy, []).length, 3)
})

// ── Fallbacks ────────────────────────────────────────────────────────────────

test('missing copy falls back to the bundled copy', () => {
  for (const content of [null, { ...membershipPageContent, dj: null, eyebrow: '' }]) {
    const m = teaserModel({ content, plans: SANITY_PLANS, founding: UNKNOWN })
    assert.equal(m.heading, membershipPageContent.dj.heading)
    assert.equal(m.eyebrow, membershipPageContent.eyebrow)
    assert.equal(m.perks.length, 3)
  }
})

test('with Cue down, the teaser shows no live prices', () => {
  const m = teaserModel({ content: null, plans: SANITY_PLANS, founding: LIVE, source: 'sanity' })
  assert.equal(m.priceLine, '')
  assert.equal(m.livePrices, false)
})

test('with every founding offer closed in Cue, the teaser shows standard prices', () => {
  const closed = parseFoundingStatus({ cap: 15, remaining: 8, plans: [{ id: 'rolling', founding_offer_open: false }] })
  const m = teaserModel({ content: null, plans: CLOSED_PLANS, founding: closed })
  assert.equal(m.priceLine, 'From £22/mo')
  assert.equal(m.heroKey, 't6')
})

test('the price line is empty while plans load, and the rest still renders', () => {
  const m = teaserModel({ content: membershipPageContent, plans: undefined, founding: UNKNOWN })
  assert.equal(m.priceLine, '')
  assert.ok(m.heading && m.perks.length === 3)
})

test('once founding places are gone, the founding price goes', () => {
  const m = teaserModel({ content: null, plans: CUE_PLANS, founding: FULL })
  assert.equal(m.priceLine, 'From £22/mo')
})

test('a single plan drops "From"', () => {
  const one = CUE_PLANS.filter(p => p.key === 'rolling')
  assert.equal(teaserPriceLine(one, FULL), '£25/mo')
})

test('with no cards, the entry plan\'s included list fills the teaser', () => {
  const content = { ...membershipPageContent, dj: { ...membershipPageContent.dj, perks: [] } }
  const m = teaserModel({ content, plans: CLOSED_PLANS, founding: LIVE })
  assert.equal(m.perks[0].title, 'Monthly booking credit, spent at member rates')
})

// ── Copy ─────────────────────────────────────────────────────────────────────

test('firstSentence', () => {
  assert.equal(firstSentence('One line. Two lines.'), 'One line.')
  assert.equal(firstSentence('No full stop'), 'No full stop')
  assert.equal(firstSentence('£25.00 credit, member rates. Then more.'), '£25.00 credit, member rates.')
  assert.equal(firstSentence(null), '')
})

test('the teaser copy makes none of the retired claims', () => {
  const retired = /resets? on the 1st|on the 1st of|bonus daytime|daytime session|undiscovered|casting|producer membership|DJ membership|Studio 4 only/i
  const m = teaserModel({ content: membershipPageContent, plans: CUE_PLANS, founding: LIVE })
  assert.ok(!retired.test(JSON.stringify(m)))
  assert.ok(!JSON.stringify(m).includes('—'), 'em dash')
  assert.ok(!retired.test(JSON.stringify(membershipPageContent)))
})

test('the teaser labels fall back to the bundled copy', () => {
  const content = { ...membershipPageContent, dj: { ...membershipPageContent.dj, bestValueLabel: '' } }
  assert.equal(teaserModel({ content, plans: CUE_PLANS, founding: LIVE }).bestValueLabel, 'Best value')
})

test('founding copy from Sanity is ignored, and the bundled copy has none', () => {
  const content = { ...membershipPageContent, dj: { ...membershipPageContent.dj, foundingPriceNote: 'Founding price, locked for life', foundingTerms: 'Founding memberships: 3-month initial term.' } }
  const text = JSON.stringify(teaserModel({ content, plans: CLOSED_PLANS, founding: LIVE }))
  assert.ok(!/locked for life|Founding memberships/.test(text))
  const bundled = JSON.stringify(membershipPageContent)
  for (const gone of ['ounding', 'YouTube', 'free session']) assert.ok(!bundled.includes(gone), gone)
  assert.ok(membershipPageContent.dj.perks.some(p => p.title === 'Priority WhatsApp support'))
})
