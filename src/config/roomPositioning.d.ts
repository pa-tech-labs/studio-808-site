export declare const STUDIO_4_PATH: string
export declare const STUDIO_4_LINK_TEXT: string
export interface RoomPositioning { text: string; short: string }
export declare const ROOM_POSITIONING: Record<string, RoomPositioning>
export declare function roomPositioning(
  roomName: string | null | undefined,
  sanity?: { positioning?: string | null; positioningShort?: string | null } | null,
): RoomPositioning
export interface TextPart { text: string; href?: string }
export declare function linkStudio4(text: string, selfPath?: string | null): TextPart[]
