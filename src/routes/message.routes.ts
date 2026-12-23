import { Router } from "express";
import * as c from "../controllers/message.controller.js";
import { requireAuth } from "../middlewares/auth.middleware.js";
import { validateBody } from "../middlewares/validate.middleware.js";
import {
  editMessageSchema,
  reactMessageSchema,
} from "../validators/message.validator.js";
const r = Router();
r.use(requireAuth);
r.patch("/:id", validateBody(editMessageSchema), c.edit);
r.post("/:id/revoke", c.revoke);
r.post("/:id/reactions", validateBody(reactMessageSchema), c.react);
export default r;
