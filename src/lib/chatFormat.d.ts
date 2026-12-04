export interface ReplySegment {
  text: string
  bold: boolean
  /** Always https: or mailto: */
  href?: string
  newTab?: boolean
}
export declare function formatReply(text: string | null | undefined): ReplySegment[]
