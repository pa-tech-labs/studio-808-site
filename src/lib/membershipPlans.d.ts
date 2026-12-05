export interface MembershipPlan {
  /** Cue's tier id (or, for a Sanity fallback tier, its Cue tier id or _key). */
  key: string
  name: string
  monthlyPrice: number
  commitmentMonths: number
  /** Founding price in pounds, null when there is none. */
  foundingPrice: number | null
  /** Booking credit each month in pounds, null when there is none. */
  monthlyCredit?: number | null
  included: string[]
  /** 'prepaid_term' for a plan paid upfront for a fixed term. */
  billingModel?: 'subscription' | 'prepaid_term'
  /** Prepaid plans: the term in months and its upfront price in pounds. monthlyPrice is the per-month equivalent. */
  termMonths?: number | null
  termPrice?: number | null
  /** Prepaid plans: unused monthly credit carries over until the term ends. */
  creditRollover?: boolean
  /** Member discount on room bookings, percent, and the rooms it applies to. */
  discountPercent?: number | null
  discountRoomIds?: string[]
  planFamily?: string | null
  /** Cue's founding_offer_open: a new joiner can get the founding price now. */
  foundingOpen?: boolean
  /** Cue's member_rates: per room, what a member on this plan pays per band. */
  memberRates?: MemberRoomRates[]
  /** Sanity fallback tiers: the Cue tier id the tier stands in for. */
  cueTierId?: string | null
}

export interface MemberBandRate { day: number; start: string; end: string; label: string; price: number; memberPrice: number }
export interface MemberRoomRates { roomId: string; bands: MemberBandRate[] }
export declare function mapMemberRates(list: unknown): MemberRoomRates[]

/** A tier room from Cue: public rate, opening hours and gated rows. */
export interface MembershipRoom {
  id: string
  name: string
  /** venues.price_per_hour in pounds, null when Cue has none. */
  rate: number | null
  availability: { day: number; isOpen: boolean; open: string; close: string }[]
  memberHours: { day: number; start: string; end: string; type: string | null; tierId: string | null }[]
  /** Public price bands from Cue; [] when Cue sends none. */
  bands: PriceBand[]
}

/** One public price band: a day, a window and its £/hr. */
export interface PriceBand { day: number; start: string; end: string; label: string; price: number }

/** A tier as stored on the Sanity membershipPage singleton. */
export interface StoredTier {
  _key?: string
  /** Set on tiers saved before the single membership; only "dj" counts. */
  track?: string | null
  cueTierId?: string | null
  name?: string | null
  monthlyPrice?: number | null
  foundingPrice?: number | null
  monthlyCredit?: number | null
  commitmentMonths?: number | null
  termMonths?: number | null
  termPrice?: number | null
  creditRollover?: boolean | null
  included?: string[] | null
}

export interface FoundingInfo {
  /** Founding places left, null when unknown. */
  remaining: number | null
  cap: number
  /** Per Cue tier id: whether its founding offer is open (null: not said), and its price in pounds. */
  plans: Record<string, { open: boolean | null; price: number | null }>
}

export interface PlanCardModel {
  prepaid: boolean
  headline: { amount: string; unit: string }
  was: string
  subline: string
  credit: { amount: string; note: string } | null
  discount: string
  perks: string[]
  saving: string
  terms: string
  termMonths: number
}

export declare const CUE_API_URL: string
export declare const CUE_TENANT_ID: string
export declare const CUE_MEMBERSHIP_URL: string
export declare const MEMBERSHIP_TYPE: string

export declare function joinUrl(): string
export declare function tiersUrl(apiUrl?: string, tenantId?: string): string
export declare function foundingStatusUrl(apiUrl?: string, tenantId?: string): string
export declare function mapCueTiers(body: unknown): MembershipPlan[]
export declare function mapSanityTiers(tiers: StoredTier[] | null | undefined): MembershipPlan[]
export declare function mapCueRooms(body: unknown): MembershipRoom[]
export declare function withDefaultPerks(plan: MembershipPlan, defaults?: string[]): MembershipPlan
export declare function mergePlans(
  cuePlans: MembershipPlan[] | null | undefined,
  sanityPlans: MembershipPlan[] | null | undefined,
): { plans: MembershipPlan[]; source: 'cue' | 'sanity' }
export interface CueFetchOptions {
  fetchImpl?: (url: string, init?: { signal?: AbortSignal }) => Promise<{ ok: boolean; json(): Promise<unknown> }>
  apiUrl?: string
  tenantId?: string
  timeoutMs?: number
}
export declare function fetchCueMembership(opts?: CueFetchOptions): Promise<{ plans: MembershipPlan[]; rooms: MembershipRoom[]; minBookingHours: number | null }>
export declare function minBookingHoursOf(body: unknown): number | null
export declare function loadPlans(opts?: CueFetchOptions & { sanityTiers?: StoredTier[] | null }): Promise<{ plans: MembershipPlan[]; source: 'cue' | 'sanity' }>
export declare function isPrepaid(plan: MembershipPlan | null | undefined): boolean
export declare function sortPlans(plans: MembershipPlan[] | null | undefined): MembershipPlan[]
export declare function formatPounds(amount: number): string
export declare function parseFoundingStatus(body: unknown): FoundingInfo
export declare function foundingOpenFor(plan: MembershipPlan | null | undefined, founding: Partial<FoundingInfo> | null | undefined): boolean
export declare function foundingPriceFor(plan: MembershipPlan | null | undefined, founding: Partial<FoundingInfo> | null | undefined): number | null
export declare function showsFounding(plans: MembershipPlan[] | null | undefined, founding: Partial<FoundingInfo> | null | undefined): boolean
export declare function planSlug(plan: MembershipPlan | null | undefined): string
export declare function planSlugs(plans: MembershipPlan[] | null | undefined): Map<string, string>
export declare function heroPlanKey(plans: MembershipPlan[] | null | undefined, founding?: Partial<FoundingInfo> | null): string | null
export declare function meterMonths(plans: MembershipPlan[] | null | undefined): number
export declare function foundingSummary(
  note: string | null | undefined,
  remaining: number | null,
  cap: number,
): { show: boolean; label: string; count: string; taken: number | null; cap: number }
export declare function roomsPhrase(names: string[] | null | undefined): string
export declare function rollingCounterpart(plan: MembershipPlan | null | undefined, plans: MembershipPlan[] | null | undefined): MembershipPlan | null
export declare function planCardModel(
  plan: MembershipPlan | null | undefined,
  opts?: { plans?: MembershipPlan[] | null; rooms?: MembershipRoom[] | null; founding?: Partial<FoundingInfo> | null },
): PlanCardModel | null
