// A room's live price list from Cue (the tiers endpoint's rooms[].bands and
// min_booking_hours, access-hub #548), found by the room's name ("Studio 4").
// Shares useMembershipData's one Cue read per page load. `bands` is empty
// until Cue answers, and stays empty when Cue sends none: callers then show
// the Sanity price, so a price never comes from a stale copy when Cue has one.
//
// A room bookable only with an add-on (Studio 4 and its in-house engineer,
// config/includedAddOns.js) has the add-on's rate priced into every band, so
// every price shown is what the booking page charges.

import { useMembershipData, type MembershipPlans } from './useMembershipData'
import { memberHoursWeek, plansForTrack, type MembershipRoom, type PriceBand } from '../lib/membershipPlans.js'
import { withIncludedRate } from '../lib/roomPricing.js'
import { includedAddOn } from '../config/includedAddOns.js'

export type RoomPricing = {
  room: MembershipRoom | null
  bands: PriceBand[]
  minBookingHours: number | null
  /** "Evenings and weekends" when the room has producer-only hours, else null. */
  membersOnlyWhen: string | null
  /** "Includes in-house engineer" for a room booked with an included add-on, else null. */
  includedLine: string | null
}

const EMPTY: RoomPricing = { room: null, bands: [], minBookingHours: null, membersOnlyWhen: null, includedLine: null }

/**
 * A room's pricing from already-loaded plans: the pure part of the hook, so a
 * page with several rooms (/dj-studio) reads them all from one
 * useMembershipData without calling a hook in a loop.
 */
export function roomPricingFor(plans: MembershipPlans | undefined, roomName: string | null | undefined): RoomPricing {
  const addOn = includedAddOn(roomName)
  const includedLine = addOn?.line ?? null
  if (!plans || plans.source !== 'cue' || !roomName) return { ...EMPTY, includedLine }
  const key = roomName.trim().toLowerCase()
  const room = plans.rooms.find(r => r.name.trim().toLowerCase() === key) ?? null
  if (!room) return { ...EMPTY, minBookingHours: plans.minBookingHours, includedLine }
  const week = memberHoursWeek(room, plansForTrack(plans.plans, 'producer').map(p => p.key))
  const membersOnlyWhen = week.hasEvenings && week.hasWeekends ? 'Evenings and weekends'
    : week.hasWeekends ? 'Weekends' : week.hasEvenings ? 'Evenings' : null
  return { room, bands: withIncludedRate(room.bands, addOn?.ratePerHour), minBookingHours: plans.minBookingHours, membersOnlyWhen, includedLine }
}

export function useRoomPricing(roomName: string | null | undefined): RoomPricing {
  const { plans } = useMembershipData()
  return roomPricingFor(plans, roomName)
}
