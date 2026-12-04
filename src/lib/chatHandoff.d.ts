export declare const CONTACT_TRIGGERS: string[]
export declare function needsContactButton(text: string | null | undefined): boolean
export declare const MESSAGE_MAX: number
export declare function prefillMessage(messages: ReadonlyArray<{ role: string; content: string }> | null | undefined): string
export interface HandoffForm { name: string; email: string; phone: string; message: string }
export declare function buildHandoffFields(form: HandoffForm): {
  name: string
  email: string
  phone: string | null
  message: string | null
  selected_services: string[]
}
export declare function fillWaitMs(guardFetchedAt: number, minFillMs: number, now?: number): number
export declare const HANDOFF_SENT: string
