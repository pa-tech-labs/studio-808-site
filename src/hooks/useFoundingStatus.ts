// Live founding places and per-plan founding prices (keyed by Cue tier id,
// never by plan name) from Cue's founding-status endpoint on its API host
// (CORS-permitted for this origin). If the fetch fails the count stays
// unknown (null): the founding line keeps its note and drops the count,
// never showing a stale or made-up number (lib/membershipPlans.js,
// foundingSummary). Everything founding disappears at 0 remaining.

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
