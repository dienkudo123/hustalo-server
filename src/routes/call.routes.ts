import { Router } from "express";
import * as c from "../controllers/call.controller.js";
import { requireAuth } from "../middlewares/auth.middleware.js";
const r = Router();
r.use(requireAuth);
r.get("/", c.list);
r.get("/missed", c.missed);
r.get("/turn-credentials", c.turn);
export default r;
