import type { Request, Response } from "express";
import * as s from "../services/friendship.service.js";
import { emitToUser } from "../sockets/hub.js";
import type { IdParams } from "../types/common.js";

export async function list(req: Request, res: Response) {
  res.json({ success: true, data: await s.listFriends(req.auth!.userId) });
}

export async function requests(req: Request, res: Response) {
  res.json({ success: true, data: await s.listRequests(req.auth!.userId) });
}

export async function blocked(req: Request, res: Response) {
  res.json({ success: true, data: await s.listBlocked(req.auth!.userId) });
}

export async function create(req: Request, res: Response) {
  const f = await s.requestFriend(req.auth!.userId, req.body.userId);
  emitToUser(req.body.userId, "friend:request", f);
  res.status(201).json({ success: true, data: f });
}

export async function accept(req: Request<IdParams>, res: Response) {
  const f = await s.accept(req.auth!.userId, req.params.id);
  emitToUser(String(f.requesterId), "friend:accepted", f);
  res.json({ success: true, data: f });
}

export async function reject(req: Request<IdParams>, res: Response) {
  res.json({
    success: true,
    data: await s.reject(req.auth!.userId, req.params.id),
  });
}

export async function cancel(req: Request<IdParams>, res: Response) {
  await s.cancel(req.auth!.userId, req.params.id);
  res.json({ success: true });
}

export async function block(req: Request<IdParams>, res: Response) {
  res.json({
    success: true,
    data: await s.block(req.auth!.userId, req.params.id),
  });
}

export async function unblock(req: Request<IdParams>, res: Response) {
  await s.unblock(req.auth!.userId, req.params.id);
  res.json({ success: true });
}
