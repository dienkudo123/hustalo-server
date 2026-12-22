import { Router } from "express";
import * as c from "../controllers/auth.controller.js";
import { requireAuth } from "../middlewares/auth.middleware.js";
import { validateBody } from "../middlewares/validate.middleware.js";
import {
  changePasswordSchema,
  loginSchema,
  refreshSchema,
  registerSchema,
  sendOtpSchema,
  verifyOtpSchema,
} from "../validators/auth.validator.js";
const r = Router();
r.get("/check-availability", c.checkAvailability);
r.post("/send-otp", validateBody(sendOtpSchema), c.sendOtp);
r.post("/verify-otp", validateBody(verifyOtpSchema), c.verifyOtp);
r.post("/register", validateBody(registerSchema), c.register);
r.post("/login", validateBody(loginSchema), c.login);
r.post("/refresh", validateBody(refreshSchema), c.refresh);
r.post("/logout", validateBody(refreshSchema), c.logout);
r.post(
  "/change-password",
  requireAuth,
  validateBody(changePasswordSchema),
  c.changePassword,
);
export default r;
