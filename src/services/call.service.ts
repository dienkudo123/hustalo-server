import { CallLog } from "../models/call-log.model.js";
import { ApiError } from "../utils/api-error.js";
import { pairKey } from "../utils/ids.js";
import { assertPairNotBlocked } from "./friendship.service.js";
export async function listCalls(userId: string, missedOnly = false) {
  const query: any = { $or: [{ callerId: userId }, { receiverId: userId }] };
  if (missedOnly)
    Object.assign(query, { receiverId: userId, status: "MISSED" });
  return CallLog.find(query)
    .populate("callerId receiverId", "username displayName avatarUrl")
    .sort({ createdAt: -1 })
    .limit(100);
}
export async function createCall(
  callerId: string,
  receiverId: string,
  type: "AUDIO" | "VIDEO",
  conversationId?: string,
) {
  if (callerId === receiverId)
    throw new ApiError(400, "INVALID_TARGET", "Cannot call yourself");
  await assertPairNotBlocked(pairKey(callerId, receiverId));
  return CallLog.create({
    callerId,
    receiverId,
    type,
    conversationId: conversationId || null,
    status: "RINGING",
    startedAt: new Date(),
  });
}
export async function answerCall(callId: string, userId: string) {
  const c = await CallLog.findOne({
    _id: callId,
    receiverId: userId,
    status: "RINGING",
  });
  if (!c) throw new ApiError(404, "CALL_NOT_FOUND", "Call not found");
  c.answeredAt = new Date();
  await c.save();
  return c;
}
export async function finishCall(
  callId: string,
  userId: string,
  status: "COMPLETED" | "MISSED" | "REJECTED" | "BUSY" | "FAILED",
) {
  const c = await CallLog.findOne({
    _id: callId,
    $or: [{ callerId: userId }, { receiverId: userId }],
  });
  if (!c) throw new ApiError(404, "CALL_NOT_FOUND", "Call not found");
  c.status = status;
  c.endedAt = new Date();
  if (c.answeredAt)
    c.duration = Math.max(
      0,
      Math.floor((c.endedAt.getTime() - c.answeredAt.getTime()) / 1000),
    );
  await c.save();
  return c;
}
