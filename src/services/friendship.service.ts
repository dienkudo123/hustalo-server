import { Friendship } from "../models/friendship.model.js";
import { User } from "../models/user.model.js";
import { ApiError } from "../utils/api-error.js";
import { pairKey } from "../utils/ids.js";
export async function listFriends(userId: string) {
  return Friendship.find({
    status: "ACCEPTED",
    $or: [{ requesterId: userId }, { addresseeId: userId }],
  })
    .populate("requesterId", "username displayName avatarUrl lastSeenAt")
    .populate("addresseeId", "username displayName avatarUrl lastSeenAt")
    .sort({ updatedAt: -1 });
}
export async function listRequests(userId: string) {
  return Friendship.find({ addresseeId: userId, status: "PENDING" })
    .populate("requesterId", "username displayName avatarUrl")
    .sort({ createdAt: -1 });
}
export async function listBlocked(userId: string) {
  return Friendship.find({ status: "BLOCKED", blockedBy: userId })
    .populate("requesterId", "username displayName avatarUrl lastSeenAt")
    .populate("addresseeId", "username displayName avatarUrl lastSeenAt")
    .sort({ updatedAt: -1 });
}
/** Chặn có hiệu lực hai chiều: ai chặn ai thì cả hai đều không nhắn tin, gọi cho nhau được. */
export async function assertPairNotBlocked(key: string) {
  if (await Friendship.exists({ pairKey: key, status: "BLOCKED" }))
    throw new ApiError(
      403,
      "USER_BLOCKED",
      "One of the users has blocked the other",
    );
}
export async function requestFriend(userId: string, targetId: string) {
  if (userId === targetId)
    throw new ApiError(400, "INVALID_TARGET", "Cannot add yourself");
  if (!(await User.exists({ _id: targetId })))
    throw new ApiError(404, "USER_NOT_FOUND", "User not found");
  const key = pairKey(userId, targetId);
  const existing = await Friendship.findOne({ pairKey: key });
  if (existing?.status === "ACCEPTED")
    throw new ApiError(409, "ALREADY_FRIENDS", "Users are already friends");
  if (existing?.status === "BLOCKED")
    throw new ApiError(403, "FRIENDSHIP_BLOCKED", "Friendship is blocked");
  if (existing?.status === "PENDING")
    throw new ApiError(409, "REQUEST_EXISTS", "Friend request already exists");
  if (existing) {
    existing.requesterId = userId as any;
    existing.addresseeId = targetId as any;
    existing.status = "PENDING";
    existing.blockedBy = null;
    await existing.save();
    return existing;
  }
  return Friendship.create({
    requesterId: userId,
    addresseeId: targetId,
    pairKey: key,
    status: "PENDING",
  });
}
export async function accept(userId: string, requestId: string) {
  const f = await Friendship.findOne({
    _id: requestId,
    addresseeId: userId,
    status: "PENDING",
  });
  if (!f)
    throw new ApiError(404, "REQUEST_NOT_FOUND", "Friend request not found");
  f.status = "ACCEPTED";
  await f.save();
  return f;
}
export async function reject(userId: string, requestId: string) {
  const f = await Friendship.findOne({
    _id: requestId,
    addresseeId: userId,
    status: "PENDING",
  });
  if (!f)
    throw new ApiError(404, "REQUEST_NOT_FOUND", "Friend request not found");
  f.status = "REJECTED";
  await f.save();
  return f;
}
export async function cancel(userId: string, requestId: string) {
  const r = await Friendship.deleteOne({
    _id: requestId,
    requesterId: userId,
    status: "PENDING",
  });
  if (!r.deletedCount)
    throw new ApiError(404, "REQUEST_NOT_FOUND", "Friend request not found");
}
export async function block(userId: string, targetId: string) {
  if (userId === targetId)
    throw new ApiError(400, "INVALID_TARGET", "Cannot block yourself");
  const key = pairKey(userId, targetId);
  return Friendship.findOneAndUpdate(
    { pairKey: key },
    {
      requesterId: userId,
      addresseeId: targetId,
      pairKey: key,
      status: "BLOCKED",
      blockedBy: userId,
    },
    { upsert: true, new: true },
  );
}
export async function unblock(userId: string, targetId: string) {
  const r = await Friendship.deleteOne({
    pairKey: pairKey(userId, targetId),
    status: "BLOCKED",
    blockedBy: userId,
  });
  if (!r.deletedCount)
    throw new ApiError(404, "BLOCK_NOT_FOUND", "Block relationship not found");
}
