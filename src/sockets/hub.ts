import type { Server } from "socket.io";
import type {
  ClientToServerEvents,
  ServerToClientEvents,
  SocketData,
} from "./types.js";

type IOServer = Server<
  ClientToServerEvents,
  ServerToClientEvents,
  Record<string, never>,
  SocketData
>;

let ioRef: IOServer | null = null;

export function setIO(io: IOServer | null) {
  ioRef = io;
}

export function userRoom(userId: string): string {
  return `user:${userId}`;
}

export function conversationRoom(conversationId: string): string {
  return `conversation:${conversationId}`;
}

export function emitToUser(
  userId: string,
  event: keyof ServerToClientEvents,
  payload: any,
) {
  (ioRef?.to(userRoom(userId)) as any)?.emit(event, payload);
}

export function emitToConversation(
  conversationId: string,
  event: keyof ServerToClientEvents,
  payload: any,
) {
  (ioRef?.to(conversationRoom(conversationId)) as any)?.emit(event, payload);
}

export async function joinUserToConversationRoom(
  userId: string,
  conversationId: string,
): Promise<void> {
  if (!ioRef) return;
  await ioRef
    .in(userRoom(userId))
    .socketsJoin(conversationRoom(conversationId));
}

export async function removeUserFromConversationRoom(
  userId: string,
  conversationId: string,
): Promise<void> {
  if (!ioRef) return;
  await ioRef
    .in(userRoom(userId))
    .socketsLeave(conversationRoom(conversationId));
}
