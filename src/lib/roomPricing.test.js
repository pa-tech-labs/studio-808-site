// Run: npm test

import { test } from 'node:test'
import assert from 'node:assert/strict'
import { mapCueRooms, mapMemberRates, minBookingHoursOf } from './membershipPlans.js'
import { includedAddOn, STUDIO_4_ENGINEER_RATE } from '../config/includedAddOns.js'
import { daysLabel, fillMinHours, MONTHLY_MEMBER_RATES_LINE, memberPlanFor, memberSavingsLines, memberWindowLine, roundPence, windowText, withIncludedRate, withMemberRates, fromPrice, fromPriceLine, hoursText, minimumText, priceRows, sharedDays } from './roomPricing.js'

// Studio 4 as Cue's tiers endpoint returns it (2026-10-04, after access-hub #548).
const weekday = d => [
  { day_of_week: d, start_time: '10:00', end_time: '14:00', label: 'Super Off-Peak', price_per_hour: 37.5 },
  { day_of_week: d, start_time: '14:00', end_time: '16:00', label: 'Off-Peak', price_per_hour: 40 },
  { day_of_week: d, start_time: '16:00', end_time: d === 5 ? '21:00' : '19:00', label: 'Peak', price_per_hour: 55 },
]
const BODY = {
  min_booking_hours: 2,
  rooms: [{ id: 's4', name: 'Studio 4', price_per_hour: 55, availability: [], member_hours: [], bands: [1, 2, 3, 4, 5].flatMap(weekday) }],
}
const BANDS = mapCueRooms(BODY)[0].bands

test('mapCueRooms reads the bands, and [] from a Cue without them', () => {
  assert.equal(BANDS.length, 15)
  assert.deepEqual(BANDS[0], { day: 1, start: '10:00', end: '14:00', label: 'Super Off-Peak', price: 37.5 })
  assert.deepEqual(mapCueRooms({ rooms: [{ id: 'x', name: 'X', price_per_hour: 30 }] })[0].bands, [])
})

test('mapCueRooms drops bands with no price or no times', () => {
  const bands = mapCueRooms({ rooms: [{ id: 'x', bands: [
    { day_of_week: 1, start_time: '10:00', end_time: '12:00', label: 'Free', price_per_hour: 0 },
    { day_of_week: 1, start_time: null, end_time: '12:00', label: 'Broken', price_per_hour: 20 },
  ] }] })[0].bands
  assert.deepEqual(bands, [])
})

test('minBookingHoursOf reads Cue\'s minimum, null when absent', () => {
  assert.equal(minBookingHoursOf(BODY), 2)
  assert.equal(minBookingHoursOf({}), null)
  assert.equal(minBookingHoursOf({ min_booking_hours: 0 }), null)
})

test('priceRows: Studio 4\'s weekday bands, cheapest first, Friday\'s late peak on its own line', () => {
  const rows = priceRows(BANDS)
  assert.deepEqual(rows.map(r => [r.label, r.price, r.start, r.end, r.days]), [
    ['Super Off-Peak', 37.5, '10:00', '14:00', 'Weekdays'],
    ['Off-Peak', 40, '14:00', '16:00', 'Weekdays'],
    ['Peak', 55, '16:00', '19:00', 'Weekdays'],
  ])
  assert.deepEqual(rows[2].windows, [
    { days: 'Mon to Thu', start: '16:00', end: '19:00' },
    { days: 'Fri', start: '16:00', end: '21:00' },
  ])
  assert.deepEqual(rows.map(r => Math.round(r.share * 9)), [4, 2, 3], 'shares of the 9-hour weekday')
  assert.equal(sharedDays(rows), '', 'Peak runs two windows, so each row names its days')
  assert.equal(sharedDays(rows.slice(0, 2)), 'Weekdays')
})

// Studio 1 as Cue's tiers endpoint returns it (2026-12-05): Peak runs
// different hours on weekdays and weekends.
const STUDIO_1 = mapCueRooms({ rooms: [{ id: 's1', name: 'Studio 1', bands: [0, 1, 2, 3, 4, 5, 6].flatMap(d => [
  { day_of_week: d, start_time: '00:00', end_time: '02:00', label: 'Super Peak', price_per_hour: 20 },
  ...(d === 0 || d === 6
    ? [{ day_of_week: d, start_time: '08:00', end_time: '00:00', label: 'Peak', price_per_hour: 18.75 }]
    : [
        { day_of_week: d, start_time: '08:00', end_time: '14:00', label: 'Super Off-Peak', price_per_hour: 12.5 },
        { day_of_week: d, start_time: '14:00', end_time: '16:00', label: 'Off-Peak', price_per_hour: 15 },
        { day_of_week: d, start_time: '16:00', end_time: '00:00', label: 'Peak', price_per_hour: 18.75 },
      ]),
]) }] })[0].bands

test('priceRows: one clean line per day group, never "(Weekends ...), Every day"', () => {
  const rows = priceRows(STUDIO_1)
  const text = rows.map(r => [r.label, r.windows.map(w => windowText(w)).join(' | ')])
  assert.deepEqual(text, [
    ['Super Off-Peak', 'Weekdays 08:00 to 14:00'],
    ['Off-Peak', 'Weekdays 14:00 to 16:00'],
    ['Peak', 'Weekdays 16:00 to 00:00 | Weekends 08:00 to 00:00'],
    ['Super Peak', 'Every day 00:00 to 02:00'],
  ])
  assert.equal(windowText(rows[0].windows[0], 'Weekdays'), '08:00 to 14:00', 'days named once on the card')
})

test('priceRows joins a band Cue splits in two on the same day', () => {
  const split = [1, 2].flatMap(d => [
    { day: d, start: '16:00', end: '19:00', label: 'Peak', price: 55 },
    { day: d, start: '19:00', end: '02:00', label: 'Peak', price: 55 },
  ])
  assert.deepEqual(priceRows(split)[0].windows, [{ days: 'Mon to Tue', start: '16:00', end: '02:00' }])
})

test('withIncludedRate prices Studio 4\'s engineer into every band', () => {
  const rows = priceRows(withIncludedRate(BANDS, STUDIO_4_ENGINEER_RATE))
  assert.deepEqual(rows.map(r => r.price), [82.5, 85, 100])
  assert.equal(fromPriceLine(withIncludedRate(BANDS, includedAddOn('Studio 4').ratePerHour), 2), 'From £82.50/hr · 2hr min')
  assert.equal(includedAddOn('studio 4 ').line, 'Includes in-house engineer')
  assert.equal(includedAddOn('Studio 1'), null)
  assert.deepEqual(withIncludedRate(BANDS, null), BANDS)
})

test('member rates: the cheapest membership plan Cue prices the room for, rounded as Cue rounds', () => {
  const memberRates = rate => [{ roomId: 's1', bands: STUDIO_1.map(b => ({ ...b, memberPrice: (b.price * (100 - rate)) / 100 })) }]
  const plans = [
    { key: 'rolling', monthlyPrice: 25, memberRates: [] },
    { key: '3m', monthlyPrice: 25, discountPercent: 10, memberRates: memberRates(10) },
    { key: '6m', monthlyPrice: 22, discountPercent: 15, memberRates: memberRates(15) },
  ]
  const plan = memberPlanFor(plans, 's1')
  assert.equal(plan.key, '6m')
  assert.equal(memberPlanFor(plans, 's4'), null)
  const rows = withMemberRates(priceRows(STUDIO_1), plan, 's1')
  // 12.50 x 0.85 = 10.625 and 18.75 x 0.85 = 15.9375: Cue shows £10.63 and £15.94.
  assert.deepEqual(rows.map(r => [r.label, r.price, r.member]), [
    ['Super Off-Peak', 12.5, 10.63],
    ['Off-Peak', 15, 12.75],
    ['Peak', 18.75, 15.94],
    ['Super Peak', 20, 17],
  ])
  assert.equal(roundPence(14.875), 14.88)
})

test('withMemberRates leaves rows without a lower member rate at null', () => {
  const same = { key: 'x', monthlyPrice: 20, memberRates: [{ roomId: 's1', bands: STUDIO_1.map(b => ({ ...b, memberPrice: b.price })) }] }
  assert.ok(withMemberRates(priceRows(STUDIO_1), same, 's1').every(r => r.member === null))
  assert.ok(withMemberRates(priceRows(STUDIO_1), null, 's1').every(r => r.member === null))
})

test('priceRows follows a price change in Cue, never a stored copy', () => {
  const cheaper = BANDS.map(b => (b.label === 'Super Off-Peak' ? { ...b, price: 35 } : b))
  assert.equal(priceRows(cheaper)[0].price, 35)
  assert.equal(fromPrice(cheaper), 35)
})

test('fromPrice and fromPriceLine lead with the lowest band, empty with none', () => {
  assert.equal(fromPrice(BANDS), 37.5)
  assert.equal(fromPriceLine(BANDS, 2), 'From £37.50/hr · 2hr min')
  assert.equal(fromPriceLine(BANDS, null), 'From £37.50/hr')
  assert.equal(fromPrice([]), null)
  assert.equal(fromPriceLine([], 2), '')
})

test('daysLabel names day sets the way people say them', () => {
  assert.equal(daysLabel([1, 2, 3, 4, 5]), 'Weekdays')
  assert.equal(daysLabel([0, 6]), 'Weekends')
  assert.equal(daysLabel([1, 2, 3, 4]), 'Mon to Thu')
  assert.equal(daysLabel([5]), 'Fri')
  assert.equal(daysLabel([1, 3]), 'Mon, Wed')
  assert.equal(daysLabel([0, 1, 2, 3, 4, 5, 6]), 'Every day')
})

test('hoursText and minimumText', () => {
  assert.equal(hoursText(2), '2 hours')
  assert.equal(hoursText(1), '1 hour')
  assert.equal(minimumText(2), '2-hour minimum')
  assert.equal(minimumText(null), '')
})

test('fillMinHours derives the minimum from Cue, and never shows a raw placeholder', () => {
  const copy = 'Book sessions of {minHours} or more, any combination, until your hours are used.'
  assert.equal(fillMinHours(copy, 2), 'Book sessions of 2 hours or more, any combination, until your hours are used.')
  assert.equal(fillMinHours(copy, 3), 'Book sessions of 3 hours or more, any combination, until your hours are used.')
  assert.equal(fillMinHours(copy, null), 'Book sessions in any combination, until your hours are used.')
  assert.equal(fillMinHours('No placeholder here.', 2), 'No placeholder here.')
  assert.ok(!fillMinHours('At least {minHours}.', null).includes('{'))
})

test('memberWindowLine: Studios 1 to 3 gate 02:00 to 04:00 to DJ members every night', () => {
  const nightly = [0, 1, 2, 3, 4, 5, 6].map(day => ({ day, start: '02:00', end: '04:00', type: 'dj', tierId: null }))
  assert.equal(memberWindowLine(nightly, 'dj'), 'Every day, 02:00 to 04:00')
  assert.equal(memberWindowLine(nightly, 'producer'), '')
  assert.equal(memberWindowLine([], 'dj'), '')
  const mixed = [
    ...[1, 2, 3, 4, 5].map(day => ({ day, start: '02:00', end: '04:00', type: 'dj' })),
    { day: 6, start: '01:00', end: '05:00', type: 'dj' },
  ]
  assert.equal(memberWindowLine(mixed, 'dj'), 'Weekdays 02:00 to 04:00, Sat 01:00 to 05:00')
})

test('mapMemberRates reads Cue\'s member_rates and drops broken bands', () => {
  const rates = mapMemberRates([
    { room_id: 's1', bands: [
      { day_of_week: 1, start_time: '08:00', end_time: '14:00', label: 'Super Off-Peak', price_per_hour: 12.5, member_price_per_hour: 10.625 },
      { day_of_week: 1, start_time: null, end_time: '14:00', label: 'Broken', price_per_hour: 12.5, member_price_per_hour: 10 },
    ] },
    { room_id: '', bands: [] },
  ])
  assert.deepEqual(rates, [{ roomId: 's1', bands: [{ day: 1, start: '08:00', end: '14:00', label: 'Super Off-Peak', price: 12.5, memberPrice: 10.625 }] }])
  assert.deepEqual(mapMemberRates(undefined), [])
})

test('memberSavingsLines builds the savings heading and plan note from Cue\'s plans', () => {
  const rooms = ['s1', 's2', 's3']
  const plans = [
    { key: 'rolling', monthlyPrice: 25, termMonths: null, discountPercent: null, discountRoomIds: [] },
    { key: '3m', monthlyPrice: 25, termMonths: 3, discountPercent: 10, discountRoomIds: rooms },
    { key: '6m', monthlyPrice: 22, termMonths: 6, discountPercent: 15, discountRoomIds: rooms },
  ]
  assert.deepEqual(memberSavingsLines(plans, 's1'), {
    heading: 'Members save up to 15%',
    note: `15% off every booking on the 6 month plan. 10% on 3 months. ${MONTHLY_MEMBER_RATES_LINE}`,
  })
  assert.equal(memberSavingsLines(plans.slice(1), 's1').note, '15% off every booking on the 6 month plan. 10% on 3 months.')
  assert.deepEqual(memberSavingsLines(plans, 's4'), { heading: '', note: '' })
  assert.deepEqual(memberSavingsLines(null, 's1'), { heading: '', note: '' })
})
