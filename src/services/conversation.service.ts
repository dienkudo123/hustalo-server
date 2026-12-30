import { Conversation } from "../models/conversation.model.js";
import { ConversationMember } from "../models/conversation-member.model.js";
import { User } from "../models/user.model.js";
import { ApiError } from "../utils/api-error.js";
import { pairKey } from "../utils/ids.js";
import { assertPairNotBlocked } from "./friendship.service.js";
export async function assertMember(conversationId: string, userId: string) {
  const m = await ConversationMember.findOne({
    conversationId,
    userId,
    leftAt: null,
  });
  if (!m)
    throw new ApiError(
      403,
      "CONVERSATION_FORBIDDEN",
      "You are not a member of this conversation",
    );
  return m;
}
/** Hội thoại 1-1 mà một bên đã chặn bên kia → 403 USER_BLOCKED. Nhóm không bị ảnh hưởng. */
export async function assertNotBlockedInDirect(conversationId: string) {
  const c = await Conversation.findById(conversationId).select(
    "type directKey",
  );
  if (c?.type === "DIRECT" && c.directKey)
    await assertPairNotBlocked(c.directKey);
}
export async function listActiveConversationIds(
  userId: string,
): Promise<string[]> {
  const memberships = await ConversationMember.find({
    userId,
    leftAt: null,
  }).select("conversationId");
  return memberships.map((m) => String(m.conversationId));
}
export async function createDirect(userId: string, targetId: string) {
  if (userId === targetId)
    throw new ApiError(
      400,
      "INVALID_TARGET",
      "Cannot create direct conversation with yourself",
    );
  if (!(await User.exists({ _id: targetId })))
    throw new ApiError(404, "USER_NOT_FOUND", "User not found");
  const key = pairKey(userId, targetId);
  let c = await Conversation.findOne({ directKey: key });
  if (!c) {
    c = await Conversation.create({
      type: "DIRECT",
      directKey: key,
      createdBy: userId,
    });
    await ConversationMember.insertMany([
      { conversationId: c._id, userId, role: "MEMBER" },
      { conversationId: c._id, userId: targetId, role: "MEMBER" },
    ]);
  }
  return getConversation(String(c._id), userId);
}
export async function createGroup(
  userId: string,
  name: string,
  memberIds: string[],
) {
  const unique = [...new Set(memberIds.filter((id) => id !== userId))];
  if (unique.length < 2)
    throw new ApiError(
      400,
      "NOT_ENOUGH_MEMBERS",
      "Group requires at least 3 users including owner",
    );
  const count = await User.countDocuments({ _id: { $in: unique } });
  if (count !== unique.length)
    throw new ApiError(
      400,
      "INVALID_MEMBERS",
      "One or more members do not exist",
    );
  const c = await Conversation.create({
    type: "GROUP",
    name,
    createdBy: userId,
  });
  await ConversationMember.insertMany([
    { conversationId: c._id, userId, role: "OWNER" },
    ...unique.map((id) => ({
      conversationId: c!._id,
      userId: id,
      role: "MEMBER",
    })),
  ]);
  return getConversation(String(c._id), userId);
}
export async function listConversations(userId: string) {
  const memberships = await ConversationMember.find({
    userId,
    leftAt: null,
  }).select("conversationId");
  const ids = memberships.map((m) => m.conversationId);
  return Conversation.find({ _id: { $in: ids } })
    .populate("lastMessageId")
    .sort({ updatedAt: -1 });
}
export async function getConversation(id: string, userId: string) {
  await assertMember(id, userId);
  const c = await Conversation.findById(id);
  if (!c)
    throw new ApiError(404, "CONVERSATION_NOT_FOUND", "Conversation not found");
  const members = await ConversationMember.find({
    conversationId: id,
    leftAt: null,
  }).populate("userId", "username displayName avatarUrl lastSeenAt");
  return { conversation: c, members };
}
export async function updateConversation(
  id: string,
  userId: string,
  input: { name?: string; avatarUrl?: string | null },
) {
  const m = await assertMember(id, userId);
  const c = await Conversation.findById(id);
  if (!c)
    throw new ApiError(404, "CONVERSATION_NOT_FOUND", "Conversation not found");
  if (c.type !== "GROUP" || m.role !== "OWNER")
    throw new ApiError(
      403,
      "OWNER_REQUIRED",
      "Only group owner can update group",
    );
  Object.assign(c, input);
  await c.save();
  return c;
}
export async function addMembers(
  id: string,
  userId: string,
  userIds: string[],
) {
  const m = await assertMember(id, userId);
  const c = await Conversation.findById(id);
  if (!c || c.type !== "GROUP")
    throw new ApiError(400, "GROUP_REQUIRED", "Group conversation required");
  if (m.role !== "OWNER")
    throw new ApiError(
      403,
      "OWNER_REQUIRED",
      "Only group owner can add members",
    );
  for (const uid of [...new Set(userIds)])
    await ConversationMember.updateOne(
      { conversationId: id, userId: uid },
      { $set: { leftAt: null, role: "MEMBER", joinedAt: new Date() } },
      { upsert: true },
    );
  return getConversation(id, userId);
}
export async function removeMember(
  id: string,
  userId: string,
  targetId: string,
) {
  const m = await assertMember(id, userId);
  if (m.role !== "OWNER")
    throw new ApiError(
      403,
      "OWNER_REQUIRED",
      "Only group owner can remove members",
    );
  if (targetId === userId)
    throw new ApiError(
      400,
      "OWNER_CANNOT_REMOVE_SELF",
      "Owner cannot remove self",
    );
  const target = await ConversationMember.findOne({
    conversationId: id,
    userId: targetId,
    leftAt: null,
  });
  if (!target) throw new ApiError(404, "MEMBER_NOT_FOUND", "Member not found");
  target.leftAt = new Date();
  await target.save();
}
export interface ActiveMemberLike {
  userId: unknown;
  joinedAt?: Date | string | null;
}
/** Chọn thành viên tham gia sớm nhất còn lại để kế nhiệm quyền trưởng nhóm. */
export function pickNextOwner(
  members: readonly ActiveMemberLike[],
  leavingUserId: string,
): string | null {
  const candidates = members
    .filter((item) => String(item.userId) !== leavingUserId)
    .sort((a, b) => {
      const ta = a.joinedAt ? new Date(a.joinedAt).getTime() : 0;
      const tb = b.joinedAt ? new Date(b.joinedAt).getTime() : 0;
      if (ta !== tb) return ta - tb;
      return String(a.userId).localeCompare(String(b.userId));
    });
  const next = candidates[0];
  return next ? String(next.userId) : null;
}
export async function leaveGroup(id: string, userId: string) {
  const m = await assertMember(id, userId);
  const c = await Conversation.findById(id);
  if (!c)
    throw new ApiError(404, "CONVERSATION_NOT_FOUND", "Conversation not found");
  if (c.type !== "GROUP")
    throw new ApiError(400, "GROUP_REQUIRED", "Group conversation required");
  m.leftAt = new Date();
  await m.save();
  let newOwnerId: string | null = null;
  if (m.role === "OWNER") {
    const remaining = await ConversationMember.find({
      conversationId: id,
      leftAt: null,
    }).sort({ joinedAt: 1 });
    newOwnerId = pickNextOwner(remaining, userId);
    if (newOwnerId) {
      await ConversationMember.updateOne(
        { conversationId: id, userId: newOwnerId, leftAt: null },
        { $set: { role: "OWNER" } },
      );
    }
  }
  return { left: true, newOwnerId };
}
