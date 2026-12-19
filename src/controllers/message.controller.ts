import type { Request, Response } from "express";
import * as s from "../services/message.service.js";
import { emitToConversation } from "../sockets/hub.js";
import type { IdParams } from "../types/common.js";

export async function history(req: Request<IdParams>, res: Response) {
  res.json({
    success: true,
    data: await s.history(
      req.auth!.userId,
      req.params.id,
      req.query.cursor ? String(req.query.cursor) : undefined,
      Number(req.query.limit || 30),
    ),
  });
}

export async function search(req: Request<IdParams>, res: Response) {
  res.json({
    success: true,
    data: await s.search(
      req.auth!.userId,
      req.params.id,
      String(req.query.q || ""),
    ),
  });
}

export async function edit(req: Request<IdParams>, res: Response) {
  const m = await s.edit(req.auth!.userId, req.params.id, req.body.content);
  emitToConversation(String(m.conversationId), "message:updated", m);
  res.json({ success: true, data: m });
}

export async function revoke(req: Request<IdParams>, res: Response) {
  const m = await s.revoke(req.auth!.userId, req.params.id);
  emitToConversation(String(m.conversationId), "message:recalled", m);
  res.json({ success: true, data: m });
}

export async function react(req: Request<IdParams>, res: Response) {
  const m = await s.toggleReaction(
    req.auth!.userId,
    req.params.id,
    req.body.emoji,
  );
  emitToConversation(String(m.conversationId), "message:reacted", m);
  res.json({ success: true, data: m });
}
