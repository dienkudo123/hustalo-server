import { Router } from "express";
import * as c from "../controllers/conversation.controller.js";
import * as m from "../controllers/message.controller.js";
import { requireAuth } from "../middlewares/auth.middleware.js";
import { validateBody } from "../middlewares/validate.middleware.js";
import {
  addMembersSchema,
  directConversationSchema,
  groupConversationSchema,
  updateConversationSchema,
} from "../validators/conversation.validator.js";
const r = Router();
r.use(requireAuth);
r.post("/direct", validateBody(directConversationSchema), c.direct);
r.post("/group", validateBody(groupConversationSchema), c.group);
r.get("/", c.list);
r.get("/:id/messages/search", m.search);
r.get("/:id/messages", m.history);
r.get("/:id", c.get);
r.patch("/:id", validateBody(updateConversationSchema), c.update);
r.post("/:id/members", validateBody(addMembersSchema), c.addMembers);
r.delete("/:id/members/:userId", c.removeMember);
r.post("/:id/leave", c.leaveGroup);
export default r;
