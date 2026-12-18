import type { StoredTier } from './membershipPlans.js'

/** A Sanity image with an asset reference. */
export interface MembershipImage {
  asset?: { _ref: string; _type: string }
  _type?: 'image'
}

export interface FaqItem { _key?: string; q?: string | null; a?: string | null }

export interface PerkCard { _key?: string; title?: string | null; body?: string | null; icon?: string | null }

/** One photo in the room strip under the intro. */
export interface RoomPhoto { _key?: string; image?: MembershipImage | null; alt?: string | null; caption?: string | null }

export interface JoinCta { heading?: string | null; body?: string | null; buttonLabel?: string | null }

/** The membership's copy (the singleton's `dj` field). */
export interface TrackCopy {
  heading?: string | null
  intro?: string | null
  highlight?: string | null
  stats?: string[] | null
  image?: MembershipImage | null
  imageAlt?: string | null
  perksLabel?: string | null
  perks?: PerkCard[] | null
  planLabel?: string | null
  planIntro?: string | null
  bestValueLabel?: string | null
  creditLine?: string | null
  joinLabel?: string | null
  faqLabel?: string | null
  faqHeading?: string | null
  faq?: FaqItem[] | null
  cta?: JoinCta | null
}

/** The "Membership page" singleton (schemaTypes/membershipPage.ts). */
export interface MembershipPageContent {
  seoTitle?: string | null
  seoDescription?: string | null
  eyebrow?: string | null
  heading?: string | null
  intro?: string | null
  /** Who the membership is for, in place of the old DJ / producer picker. */
  audiences?: PerkCard[] | null
  /** Up to three room photos with captions, under the intro and above the plans. */
  roomPhotos?: RoomPhoto[] | null
  dj?: TrackCopy | null
  socials?: {
    eyebrow?: string | null
    heading?: string | null
    body?: string | null
    image?: MembershipImage | null
    imageAlt?: string | null
  } | null
  studio4Note?: {
    eyebrow?: string | null
    heading?: string | null
    body?: string | null
    linkLabel?: string | null
    image?: MembershipImage | null
    imageAlt?: string | null
  } | null
  tiers?: StoredTier[] | null
}

export declare const membershipPageContent: MembershipPageContent & { _id: string; _type: string }
