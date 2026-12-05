// Default "What's included" list for /membership plan cards. A plan shows
// its tier's own perks (Cue's membership_tiers.perks); a tier whose perks
// array is empty gets this list instead. This is the only place these
// defaults live, so they can move into Cue's admin later without touching
// the page. Studio 808 has one membership, so there is one list.

export const DEFAULT_PERKS = [
  'Monthly booking credit, spent at member rates',
  'Member rates in Studios 1, 2 and 3',
  'Members-only late-night hours',
]
