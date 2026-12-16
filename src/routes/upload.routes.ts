import { Router } from "express";
import * as c from "../controllers/upload.controller.js";
import { requireAuth } from "../middlewares/auth.middleware.js";
import { uploadFile } from "../config/upload.js";
const r = Router();
r.use(requireAuth);
r.post("/", uploadFile.single("file"), c.upload);
export default r;
