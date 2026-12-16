import type { Request, Response } from "express";
import * as s from "../services/call.service.js";
import { createTurnCredentials } from "../utils/turn.js";
export async function list(req: Request, res: Response) {
  res.json({ success: true, data: await s.listCalls(req.auth!.userId) });
}
export async function missed(req: Request, res: Response) {
  res.json({ success: true, data: await s.listCalls(req.auth!.userId, true) });
}
export async function turn(req: Request, res: Response) {
  res.json({ success: true, data: createTurnCredentials(req.auth!.userId) });
}
