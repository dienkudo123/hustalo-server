import type { SocketMessageInput } from "../validators/message.validator.js";
export type Ack<T = unknown> = (
  response:
    | { ok: true; data?: T }
    | { ok: false; error: { code: string; message: string } },
) => void;
export interface ClientToServerEvents {
  "presence:list": (
    payload: { userIds?: string[] } | undefined,
    ack?: Ack<{ onlineUserIds: string[] }>,
  ) => void;
  "conversation:join": (payload: { conversationId: string }, ack?: Ack) => void;
  "conversation:leave": (
    payload: { conversationId: string },
    ack?: Ack,
  ) => void;
  "message:send": (payload: SocketMessageInput, ack?: Ack) => void;
  "message:react": (
    payload: { messageId: string; emoji: string },
    ack?: Ack,
  ) => void;
  "message:delivered": (payload: {
    conversationId: string;
    messageId: string;
  }) => void;
  "message:seen": (
    payload: { conversationId: string; messageId: string },
    ack?: Ack,
  ) => void;
  "typing:start": (payload: { conversationId: string }) => void;
  "typing:stop": (payload: { conversationId: string }) => void;
  "call:invite": (
    payload: {
      receiverId: string;
      type: "AUDIO" | "VIDEO";
      conversationId?: string;
    },
    ack?: Ack,
  ) => void;
  "call:accept": (
    payload: { callId: string; callerId: string },
    ack?: Ack,
  ) => void;
  "call:reject": (
    payload: { callId: string; callerId: string },
    ack?: Ack,
  ) => void;
  "call:offer": (payload: {
    targetUserId: string;
    callId: string;
    sdp: unknown;
  }) => void;
  "call:answer": (payload: {
    targetUserId: string;
    callId: string;
    sdp: unknown;
  }) => void;
  "call:ice": (payload: {
    targetUserId: string;
    callId: string;
    candidate: unknown;
  }) => void;
  "call:busy": (
    payload: { callId: string; callerId: string },
    ack?: Ack,
  ) => void;
  "call:end": (
    payload: { callId: string; targetUserId: string },
    ack?: Ack,
  ) => void;
}
export interface ServerToClientEvents {
  "presence:list": (payload: { onlineUserIds: string[] }) => void;
  "presence:online": (payload: { userId: string }) => void;
  "presence:offline": (payload: { userId: string; lastSeenAt: string }) => void;
  "message:new": (payload: unknown) => void;
  "message:updated": (payload: unknown) => void;
  "message:recalled": (payload: unknown) => void;
  "message:reacted": (payload: unknown) => void;
  "message:delivered": (payload: {
    conversationId: string;
    messageId: string;
    userId: string;
  }) => void;
  "message:seen": (payload: {
    conversationId: string;
    messageId: string;
    userId: string;
  }) => void;
  "typing:start": (payload: { conversationId: string; userId: string }) => void;
  "typing:stop": (payload: { conversationId: string; userId: string }) => void;
  "friend:request": (payload: unknown) => void;
  "friend:accepted": (payload: unknown) => void;
  "conversation:member_added": (payload: {
    conversationId: string;
    userIds: string[];
    addedBy: string;
  }) => void;
  "conversation:member_removed": (payload: {
    conversationId: string;
    userId: string;
    removedBy: string;
  }) => void;
  "call:invite": (payload: unknown) => void;
  "call:accept": (payload: unknown) => void;
  "call:reject": (payload: unknown) => void;
  "call:offer": (payload: unknown) => void;
  "call:answer": (payload: unknown) => void;
  "call:ice": (payload: unknown) => void;
  "call:busy": (payload: unknown) => void;
  "call:end": (payload: unknown) => void;
}
export interface SocketData {
  userId: string;
}
