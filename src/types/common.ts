export type MessageType = "TEXT" | "IMAGE" | "FILE" | "SYSTEM";
export type ConversationType = "DIRECT" | "GROUP";
export type MemberRole = "OWNER" | "MEMBER";
export type FriendshipStatus = "PENDING" | "ACCEPTED" | "REJECTED" | "BLOCKED";
export type CallType = "AUDIO" | "VIDEO";
export type CallStatus =
  | "RINGING"
  | "COMPLETED"
  | "MISSED"
  | "REJECTED"
  | "BUSY"
  | "FAILED";

export type IdParams = { id: string };
export type IdUserParams = { id: string; userId: string };
