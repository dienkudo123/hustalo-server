import { Message } from "../models/message.model.js";
import { Conversation } from "../models/conversation.model.js";
import { ConversationMember } from "../models/conversation-member.model.js";
import { ApiError } from "../utils/api-error.js";
import { decodeCursor, encodeCursor } from "../utils/pagination.js";
import {
  assertMember,
  assertNotBlockedInDirect,
} from "./conversation.service.js";
import type { SocketMessageInput } from "../validators/message.validator.js";
export async function createMessage(userId: string, input: SocketMessageInput) {
  await assertMember(input.conversationId, userId);
  if (
    input.replyToMessageId &&
    !(await Message.exists({
      _id: input.replyToMessageId,
      conversationId: input.conversationId,
    }))
  )
    throw new ApiError(400, "INVALID_REPLY", "Reply message is invalid");
  const existing = await Message.findOne({
    senderId: userId,
    clientMessageId: input.clientMessageId,
  });
  if (existing) return existing;
  await assertNotBlockedInDirect(input.conversationId);
  const msg = await Message.create({
    ...input,
    senderId: userId,
    content: input.content?.trim() || null,
  });
  await Conversation.findByIdAndUpdate(input.conversationId, {
    lastMessageId: msg._id,
    updatedAt: new Date(),
  });
  return msg.populate("senderId", "username displayName avatarUrl");
}
export async function history(
  userId: string,
  conversationId: string,
  cursor?: string,
  limit = 30,
) {
  await assertMember(conversationId, userId);
  const c = decodeCursor(cursor);
  const query: any = { conversationId };
  if (c)
    query.$or = [
      { createdAt: { $lt: c.createdAt } },
      { createdAt: c.createdAt, _id: { $lt: c.id } },
    ];
  const docs = await Message.find(query)
    .populate("senderId", "username displayName avatarUrl")
    .sort({ createdAt: -1, _id: -1 })
    .limit(Math.min(limit, 50) + 1);
  const hasMore = docs.length > Math.min(limit, 50);
  const items = docs.slice(0, Math.min(limit, 50));
  const last = items.at(-1) as any;
  return {
    items,
    meta: { hasMore, nextCursor: hasMore && last ? encodeCursor(last) : null },
  };
}
export async function search(
  userId: string,
  conversationId: string,
  q: string,
) {
  await assertMember(conversationId, userId);
  if (!q.trim()) return [];
  return Message.find(
    { conversationId, recalledAt: null, $text: { $search: q.trim() } },
    { score: { $meta: "textScore" } },
  )
    .sort({ score: { $meta: "textScore" } })
    .limit(50)
    .populate("senderId", "username displayName avatarUrl");
}
export async function edit(userId: string, messageId: string, content: string) {
  const m = await Message.findById(messageId);
  if (!m) throw new ApiError(404, "MESSAGE_NOT_FOUND", "Message not found");
  if (String(m.senderId) !== userId)
    throw new ApiError(
      403,
      "MESSAGE_FORBIDDEN",
      "Only sender can edit message",
    );
  if (m.recalledAt)
    throw new ApiError(409, "MESSAGE_RECALLED", "Message was recalled");
  if (Date.now() - m.createdAt.getTime() > 15 * 60 * 1000)
    throw new ApiError(
      409,
      "EDIT_WINDOW_EXPIRED",
      "Message can only be edited within 15 minutes",
    );
  await assertNotBlockedInDirect(String(m.conversationId));
  m.content = content;
  m.editedAt = new Date();
  await m.save();
  return m;
}
export async function revoke(userId: string, messageId: string) {
  const m = await Message.findById(messageId);
  if (!m) throw new ApiError(404, "MESSAGE_NOT_FOUND", "Message not found");
  if (String(m.senderId) !== userId)
    throw new ApiError(
      403,
      "MESSAGE_FORBIDDEN",
      "Only sender can recall message",
    );
  if (Date.now() - m.createdAt.getTime() > 24 * 60 * 60 * 1000)
    throw new ApiError(
      409,
      "RECALL_WINDOW_EXPIRED",
      "Message can only be recalled within 24 hours",
    );
  m.content = null;
  m.file = undefined as any;
  m.reactions = [] as any;
  m.recalledAt = new Date();
  await m.save();
  return m;
}
export interface ReactionItem {
  emoji: string;
  userId: string;
}
export function applyReactionToggle(
  current: readonly { emoji: string; userId: unknown }[],
  userId: string,
  emoji: string,
): { reactions: ReactionItem[]; added: boolean } {
  const normalized: ReactionItem[] = current.map((r) => ({
    emoji: r.emoji,
    userId: String(r.userId),
  }));
  const idx = normalized.findIndex(
    (r) => r.userId === userId && r.emoji === emoji,
  );
  if (idx >= 0) {
    normalized.splice(idx, 1);
    return { reactions: normalized, added: false };
  }
  normalized.push({ emoji, userId });
  return { reactions: normalized, added: true };
}
export async function toggleReaction(
  userId: string,
  messageId: string,
  emoji: string,
) {
  const m = await Message.findById(messageId);
  if (!m) throw new ApiError(404, "MESSAGE_NOT_FOUND", "Message not found");
  await assertMember(String(m.conversationId), userId);
  if (m.recalledAt)
    throw new ApiError(409, "MESSAGE_RECALLED", "Message was recalled");
  await assertNotBlockedInDirect(String(m.conversationId));
  const { reactions } = applyReactionToggle(m.reactions ?? [], userId, emoji);
  m.set("reactions", reactions);
  await m.save();
  return m.populate("senderId", "username displayName avatarUrl");
}
export async function markSeen(
  userId: string,
  conversationId: string,
  messageId: string,
) {
  await assertMember(conversationId, userId);
  if (!(await Message.exists({ _id: messageId, conversationId })))
    throw new ApiError(404, "MESSAGE_NOT_FOUND", "Message not found");
  await ConversationMember.updateOne(
    { conversationId, userId },
    { lastReadMessageId: messageId },
  );
}
