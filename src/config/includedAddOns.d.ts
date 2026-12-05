export declare const STUDIO_4_ENGINEER_RATE: number
export interface IncludedAddOn { line: string; ratePerHour: number }
export declare const INCLUDED_ADD_ONS: Record<string, IncludedAddOn>
export declare function includedAddOn(roomName: string | null | undefined): IncludedAddOn | null
