import { Router } from "express";
import * as c from "../controllers/auth.controller.js";
import { validateBody } from "../middlewares/validate.middleware.js";
import {
  loginSchema,
  refreshSchema,
  registerSchema,
} from "../validators/auth.validator.js";
const r = Router();
r.get("/check-availability", c.checkAvailability);
r.post("/register", validateBody(registerSchema), c.register);
r.post("/login", validateBody(loginSchema), c.login);
r.post("/refresh", validateBody(refreshSchema), c.refresh);
r.post("/logout", validateBody(refreshSchema), c.logout);
export default r;
