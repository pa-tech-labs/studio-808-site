// Live founding places and per-plan founding prices (keyed by Cue tier id,
// never by plan name) from Cue's founding-status endpoint on its API host
// (CORS-permitted for this origin). Plan cards use it for a founding price
// while Cue says a plan's offer is open; the site shows no founding line or
// terms. Everything founding disappears at 0 remaining.

import { useEffect, useState } from 'react'
import { devCueFetch } from '../lib/cueFixtures.js'
import { foundingStatusUrl, parseFoundingStatus, type FoundingInfo } from '../lib/membershipPlans.js'

// remaining: places left, null = unknown (fetch failed). plans: per Cue tier
// id, whether its founding offer is open and its price in pounds.
export type FoundingStatus = FoundingInfo

const UNKNOWN: FoundingStatus = parseFoundingStatus(null)

export function useFoundingStatus(): FoundingStatus {
  const [status, setStatus] = useState<FoundingStatus>(UNKNOWN)
  useEffect(() => {
    let cancelled = false
    const doFetch = (import.meta.env.DEV ? devCueFetch() : null) ?? fetch
    doFetch(foundingStatusUrl())
      .then(r => (r.ok ? r.json() : null))
      .then(b => {
        if (cancelled || !b) return
        setStatus(parseFoundingStatus(b))
      })
      .catch(() => {})
    return () => { cancelled = true }
  }, [])
  return status
}
