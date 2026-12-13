import type { Request, Response } from "express";
import * as s from "../services/conversation.service.js";
import type { IdParams, IdUserParams } from "../types/common.js";

export async function direct(req: Request, res: Response) {
  res.status(201).json({
    success: true,
    data: await s.createDirect(req.auth!.userId, req.body.userId),
  });
}

export async function group(req: Request, res: Response) {
  res.status(201).json({
    success: true,
    data: await s.createGroup(req.auth!.userId, req.body.name, req.body.memberIds),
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
  res.json({
    success: true,
    data: await s.addMembers(req.params.id, req.auth!.userId, req.body.userIds),
  });
}

export async function removeMember(req: Request<IdUserParams>, res: Response) {
  await s.removeMember(req.params.id, req.auth!.userId, req.params.userId);
  res.json({ success: true });
}
