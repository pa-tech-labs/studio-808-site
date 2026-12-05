// Add-ons a room is only bookable with, so every public price for the room
// includes them. Studio 4 is booked with the in-house engineer only: Cue's
// booking page charges the room band plus the engineer, so the site does too.
//
// Cue's public tiers endpoint (the one the site reads) sends each room's
// bands but not its included add-on or that add-on's rate, so the rate lives
// here, in one place. When Cue exposes it, read it from there and delete this.
//
// Keyed by room name as Cue and Sanity spell it, case-insensitively.

/** The in-house engineer's hourly rate in pounds, added to every Studio 4 band. */
export const STUDIO_4_ENGINEER_RATE = 45

export const INCLUDED_ADD_ONS = {
  'studio 4': { line: 'Includes in-house engineer', ratePerHour: STUDIO_4_ENGINEER_RATE },
}

/** The room's included add-on, { line, ratePerHour }, or null. */
export function includedAddOn(roomName) {
  const key = String(roomName ?? '').trim().toLowerCase()
  return INCLUDED_ADD_ONS[key] ?? null
}
