import type { Server as HttpServer } from "node:http";
import { Server } from "socket.io";
import { env } from "../config/env.js";
import { verifyAccessToken } from "../utils/jwt.js";
import { User } from "../models/user.model.js";
import {
  assertMember,
  assertNotBlockedInDirect,
  listActiveConversationIds,
} from "../services/conversation.service.js";
import * as messageService from "../services/message.service.js";
import * as callService from "../services/call.service.js";
import {
  reactMessageSchema,
  socketMessageSchema,
} from "../validators/message.validator.js";
import { conversationRoom, setIO, userRoom } from "./hub.js";
import {
  addUserSocket,
  getOnlineUserIds,
  getOnlineUsersSnapshot,
  removeUserSocket,
} from "./presence.js";
import { allowSocketAction } from "./rate-limit.js";
import type {
  ClientToServerEvents,
  ServerToClientEvents,
  SocketData,
  Ack,
} from "./types.js";

const callTimers = new Map<string, ReturnType<typeof setTimeout>>();
function clearCallTimer(callId: string) {
  const timer = callTimers.get(callId);
  if (timer) clearTimeout(timer);
  callTimers.delete(callId);
}
function ackError(ack: Ack | undefined, error: unknown) {
  if (!ack) return;
  const e = error as any;
  ack({
    ok: false,
    error: {
      code: e?.code || "SOCKET_ERROR",
      message: e?.message || "Socket operation failed",
    },
  });
}

export function initSocket(httpServer: HttpServer) {
  const io = new Server<
    ClientToServerEvents,
    ServerToClientEvents,
    Record<string, never>,
    SocketData
  >(httpServer, { cors: { origin: env.CLIENT_URL, credentials: true } });
  setIO(io);
  io.use((socket, next) => {
    try {
      const token = socket.handshake.auth?.token;
      if (!token || typeof token !== "string")
        return next(new Error("AUTH_REQUIRED"));
      socket.data.userId = verifyAccessToken(token);
      next();
    } catch {
      next(new Error("INVALID_ACCESS_TOKEN"));
    }
  });
  io.on("connection", async (socket) => {
    const userId = socket.data.userId;
    await socket.join(userRoom(userId));
    try {
      const conversationIds = await listActiveConversationIds(userId);
      if (conversationIds.length > 0) {
        await socket.join(conversationIds.map(conversationRoom));
      }
    } catch {}
    const { wasOffline } = addUserSocket(userId, socket.id);
    socket.emit("presence:list", { onlineUserIds: getOnlineUserIds() });
    if (wasOffline) io.emit("presence:online", { userId });

    socket.on("presence:list", (payload, ack) => {
      ack?.({
        ok: true,
        data: { onlineUserIds: getOnlineUsersSnapshot(payload?.userIds) },
      });
    });

    socket.on("conversation:join", async ({ conversationId }, ack) => {
      try {
        await assertMember(conversationId, userId);
        await socket.join(conversationRoom(conversationId));
        ack?.({ ok: true });
      } catch (e) {
        ackError(ack, e);
      }
    });
    socket.on("conversation:leave", async ({ conversationId }, ack) => {
      try {
        await socket.leave(conversationRoom(conversationId));
        ack?.({ ok: true });
      } catch (e) {
        ackError(ack, e);
      }
    });
    socket.on("message:send", async (payload, ack) => {
      try {
        if (!allowSocketAction(`msg:${userId}`))
          throw Object.assign(new Error("Too many messages"), {
            code: "RATE_LIMITED",
          });
        const parsed = socketMessageSchema.parse(payload);
        const message = await messageService.createMessage(userId, parsed);
        io.to(`conversation:${parsed.conversationId}`).emit(
          "message:new",
          message,
        );
        ack?.({ ok: true, data: message });
      } catch (e) {
        ackError(ack, e);
      }
    });
    socket.on("message:react", async (payload, ack) => {
      try {
        if (!allowSocketAction(`react:${userId}`))
          throw Object.assign(new Error("Too many reactions"), {
            code: "RATE_LIMITED",
          });
        const parsed = reactMessageSchema.parse({ emoji: payload?.emoji });
        const message = await messageService.toggleReaction(
          userId,
          payload.messageId,
          parsed.emoji,
        );
        io.to(conversationRoom(String(message.conversationId))).emit(
          "message:reacted",
          message,
        );
        ack?.({ ok: true, data: message });
      } catch (e) {
        ackError(ack, e);
      }
    });
    socket.on("message:delivered", async (p) => {
      try {
        await assertMember(p.conversationId, userId);
        socket
          .to(`conversation:${p.conversationId}`)
          .emit("message:delivered", { ...p, userId });
      } catch {}
    });
    socket.on("message:seen", async (p, ack) => {
      try {
        await messageService.markSeen(userId, p.conversationId, p.messageId);
        socket
          .to(`conversation:${p.conversationId}`)
          .emit("message:seen", { ...p, userId });
        ack?.({ ok: true });
      } catch (e) {
        ackError(ack, e);
      }
    });
    socket.on("typing:start", async (p) => {
      try {
        await assertMember(p.conversationId, userId);
        await assertNotBlockedInDirect(p.conversationId);
        socket
          .to(`conversation:${p.conversationId}`)
          .emit("typing:start", { ...p, userId });
      } catch {}
    });
    socket.on("typing:stop", async (p) => {
      try {
        await assertMember(p.conversationId, userId);
        socket
          .to(`conversation:${p.conversationId}`)
          .emit("typing:stop", { ...p, userId });
      } catch {}
    });

    socket.on("call:invite", async (p, ack) => {
      try {
        const call = await callService.createCall(
          userId,
          p.receiverId,
          p.type,
          p.conversationId,
        );
        const callId = String(call._id);
        io.to(`user:${p.receiverId}`).emit("call:invite", {
          callId,
          callerId: userId,
          type: p.type,
          conversationId: p.conversationId,
        });
        const timer = setTimeout(async () => {
          try {
            const current = await callService.finishCall(
              callId,
              userId,
              "MISSED",
            );
            io.to(`user:${p.receiverId}`).emit("call:end", {
              callId,
              fromUserId: userId,
              status: "MISSED",
            });
            io.to(`user:${userId}`).emit("call:end", {
              callId,
              fromUserId: userId,
              status: "MISSED",
            });
          } catch {
          } finally {
            clearCallTimer(callId);
          }
        }, 30_000);
        callTimers.set(callId, timer);
        ack?.({ ok: true, data: call });
      } catch (e) {
        ackError(ack, e);
      }
    });
    socket.on("call:accept", async (p, ack) => {
      try {
        clearCallTimer(p.callId);
        const call = await callService.answerCall(p.callId, userId);
        io.to(`user:${p.callerId}`).emit("call:accept", {
          callId: p.callId,
          receiverId: userId,
        });
        ack?.({ ok: true, data: call });
      } catch (e) {
        ackError(ack, e);
      }
    });
    socket.on("call:reject", async (p, ack) => {
      try {
        clearCallTimer(p.callId);
        const call = await callService.finishCall(p.callId, userId, "REJECTED");
        io.to(`user:${p.callerId}`).emit("call:reject", {
          callId: p.callId,
          receiverId: userId,
        });
        ack?.({ ok: true, data: call });
      } catch (e) {
        ackError(ack, e);
      }
    });
    socket.on("call:busy", async (p, ack) => {
      try {
        clearCallTimer(p.callId);
        const call = await callService.finishCall(p.callId, userId, "BUSY");
        io.to(`user:${p.callerId}`).emit("call:busy", {
          callId: p.callId,
          receiverId: userId,
        });
        ack?.({ ok: true, data: call });
      } catch (e) {
        ackError(ack, e);
      }
    });
    socket.on("call:offer", (p) =>
      io
        .to(`user:${p.targetUserId}`)
        .emit("call:offer", { ...p, fromUserId: userId }),
    );
    socket.on("call:answer", (p) =>
      io
        .to(`user:${p.targetUserId}`)
        .emit("call:answer", { ...p, fromUserId: userId }),
    );
    socket.on("call:ice", (p) =>
      io
        .to(`user:${p.targetUserId}`)
        .emit("call:ice", { ...p, fromUserId: userId }),
    );
    socket.on("call:end", async (p, ack) => {
      try {
        clearCallTimer(p.callId);
        const call = await callService.finishCall(
          p.callId,
          userId,
          "COMPLETED",
        );
        io.to(`user:${p.targetUserId}`).emit("call:end", {
          callId: p.callId,
          fromUserId: userId,
        });
        ack?.({ ok: true, data: call });
      } catch (e) {
        ackError(ack, e);
      }
    });

    socket.on("disconnect", async () => {
      const { isNowOffline } = removeUserSocket(userId, socket.id);
      if (isNowOffline) {
        const lastSeenAt = new Date();
        await User.findByIdAndUpdate(userId, { lastSeenAt });
        io.emit("presence:offline", {
          userId,
          lastSeenAt: lastSeenAt.toISOString(),
        });
      }
    });
  });
  return io;
}
