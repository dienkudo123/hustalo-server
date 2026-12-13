import type { Server } from "socket.io"; import type { ClientToServerEvents, ServerToClientEvents, SocketData } from "./types.js";
type IOServer = Server<ClientToServerEvents, ServerToClientEvents, Record<string, never>, SocketData>;
let ioRef: IOServer | null = null;
export function setIO(io: IOServer) { ioRef = io; }
export function emitToUser(userId: string, event: keyof ServerToClientEvents, payload: any) { (ioRef?.to(`user:${userId}`) as any)?.emit(event, payload); }
export function emitToConversation(conversationId: string, event: keyof ServerToClientEvents, payload: any) { (ioRef?.to(`conversation:${conversationId}`) as any)?.emit(event, payload); }
