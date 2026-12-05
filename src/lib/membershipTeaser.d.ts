import type { MembershipPageContent, TrackCopy } from './membershipPageContent.js'
import type { FoundingInfo, MembershipPlan } from './membershipPlans.js'

export interface TeaserPerk { title: string; body: string }

export interface TeaserModel {
  eyebrow: string
  heading: string
  intro: string
  priceLine: string
  creditLine: string
  perks: TeaserPerk[]
  founding: { show: boolean; note: string; remaining: number | null; cap: number }
  heroKey: string | null
  isFounding: boolean
  /** False with only the Sanity fallback: the card links to Cue's prices instead. */
  livePrices: boolean
  bestValueLabel: string
  foundingTerms: string
  planJoinLabel: string
  seeHref: string
  joinHref: string
  joinLabel: string
}

export declare function firstSentence(text: string | null | undefined): string
export declare function teaserPriceLine(
  plans: MembershipPlan[] | null | undefined,
  founding: Partial<FoundingInfo> | null | undefined,
  source?: 'cue' | 'sanity',
): string
export declare function teaserPerks(
  copy: TrackCopy | null | undefined,
  plans: MembershipPlan[] | null | undefined,
): TeaserPerk[]
export declare function teaserModel(input: {
  content: MembershipPageContent | null | undefined
  plans: MembershipPlan[] | null | undefined
  founding: Partial<FoundingInfo> | null | undefined
  minBookingHours?: number | null
  source?: 'cue' | 'sanity'
}): TeaserModel
