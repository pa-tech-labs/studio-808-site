import type { MembershipPlan, PriceBand } from './membershipPlans.js'

export interface PriceWindow {
  /** "Weekdays", "Sat", "Every day" ... the days that share these hours. */
  days: string
  start: string
  end: string
}

export interface PriceRow {
  label: string
  price: number
  start: string
  end: string
  /** "Weekdays", "Mon to Thu", ... across every day the band runs. */
  days: string
  /** One window per set of days sharing the same hours, in week order. */
  windows: PriceWindow[]
  /** What a member pays per hour, below the public rate; null or absent otherwise (withMemberRates). */
  member?: number | null
  /** The row's usual window as a fraction of all rows' windows together. */
  share: number
}

export declare function daysLabel(days: number[]): string
export declare function fromPrice(bands: PriceBand[] | null | undefined): number | null
export declare function priceRows(bands: PriceBand[] | null | undefined): PriceRow[]
export declare function sharedDays(rows: PriceRow[] | null | undefined): string
export declare function hoursText(hours: number): string
export declare function minimumText(hours: number | null | undefined): string
export declare function fromPriceLine(bands: PriceBand[] | null | undefined, minHours: number | null | undefined): string
export declare function fillMinHours(text: string | null | undefined, minHours: number | null | undefined): string
export declare function memberWindowLine(memberHours: { day: number; start: string; end: string; type: string | null }[] | null | undefined, type: string): string
export declare function windowText(w: PriceWindow, sharedDaysLabel?: string): string
export declare function withIncludedRate(bands: PriceBand[] | null | undefined, ratePerHour: number | null | undefined): PriceBand[]
export declare function roundPence(x: number): number
export declare function memberPlanFor(plans: MembershipPlan[] | null | undefined, roomId: string): MembershipPlan | null
export declare function withMemberRates(rows: PriceRow[], plan: MembershipPlan | null | undefined, roomId: string): PriceRow[]
export declare const MONTHLY_MEMBER_RATES_LINE: string
export declare function memberSavingsLines(plans: MembershipPlan[] | null | undefined, roomId: string): { heading: string; note: string }
