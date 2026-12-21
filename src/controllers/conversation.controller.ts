import type { Request, Response } from "express";
import * as s from "../services/conversation.service.js";
import {
  emitToConversation,
  emitToUser,
  joinUserToConversationRoom,
  removeUserFromConversationRoom,
} from "../sockets/hub.js";
import type { IdParams, IdUserParams } from "../types/common.js";

export async function direct(req: Request, res: Response) {
  const data = await s.createDirect(req.auth!.userId, req.body.userId);
  const conversationId = String(data.conversation._id);
  await Promise.all([
    joinUserToConversationRoom(req.auth!.userId, conversationId),
    joinUserToConversationRoom(req.body.userId, conversationId),
  ]);
  res.status(201).json({
    success: true,
    data,
  });
}

export async function group(req: Request, res: Response) {
  const data = await s.createGroup(
    req.auth!.userId,
    req.body.name,
    req.body.memberIds,
  );
  const conversationId = String(data.conversation._id);
  const memberIds = new Set<string>([req.auth!.userId, ...req.body.memberIds]);
  await Promise.all(
    Array.from(memberIds).map((uid) =>
      joinUserToConversationRoom(uid, conversationId),
    ),
  );
  res.status(201).json({
    success: true,
    data,
  });
}

export async function list(req: Request, res: Response) {
  res.json({
    success: true,
    data: await s.listConversations(req.auth!.userId),
  });
}

export async function get(req: Request<IdParams>, res: Response) {
  res.json({
    success: true,
    data: await s.getConversation(req.params.id, req.auth!.userId),
  });
}

export async function update(req: Request<IdParams>, res: Response) {
  res.json({
    success: true,
    data: await s.updateConversation(req.params.id, req.auth!.userId, req.body),
  });
}

export async function addMembers(req: Request<IdParams>, res: Response) {
  const data = await s.addMembers(
    req.params.id,
    req.auth!.userId,
    req.body.userIds,
  );
  const addedUserIds: string[] = Array.from(new Set(req.body.userIds));
  await Promise.all(
    addedUserIds.map((uid) => joinUserToConversationRoom(uid, req.params.id)),
  );
  emitToConversation(req.params.id, "conversation:member_added", {
    conversationId: req.params.id,
    userIds: addedUserIds,
    addedBy: req.auth!.userId,
  });
  res.json({
    success: true,
    data,
  });
}

export async function removeMember(req: Request<IdUserParams>, res: Response) {
  await s.removeMember(req.params.id, req.auth!.userId, req.params.userId);
  await removeUserFromConversationRoom(req.params.userId, req.params.id);
  const payload = {
    conversationId: req.params.id,
    userId: req.params.userId,
    removedBy: req.auth!.userId,
  };
  emitToConversation(req.params.id, "conversation:member_removed", payload);
  emitToUser(req.params.userId, "conversation:member_removed", payload);
  res.json({ success: true });
}

export async function leaveGroup(req: Request<IdParams>, res: Response) {
  const data = await s.leaveGroup(req.params.id, req.auth!.userId);
  await removeUserFromConversationRoom(req.auth!.userId, req.params.id);
  const payload = {
    conversationId: req.params.id,
    userId: req.auth!.userId,
    removedBy: req.auth!.userId,
  };
  emitToConversation(req.params.id, "conversation:member_removed", payload);
  emitToUser(req.auth!.userId, "conversation:member_removed", payload);
  res.json({ success: true, data });
}
