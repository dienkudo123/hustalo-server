import path from "node:path";
import cors from "cors";
import express from "express";
import helmet from "helmet";
import { rateLimit } from "express-rate-limit";
import { env } from "./config/env.js";
import routes from "./routes/index.js";
import { rejectNoSqlOperators } from "./middlewares/sanitize.middleware.js";
import { errorHandler } from "./middlewares/error.middleware.js";

const app = express();
app.disable("x-powered-by");
// Để rate limit tính theo IP thật của người dùng thay vì IP của reverse proxy.
app.set("trust proxy", env.TRUST_PROXY);
app.use(helmet({ crossOriginResourcePolicy: { policy: "cross-origin" } }));
app.use(cors({ origin: env.CLIENT_URL, credentials: true }));
app.use(express.json({ limit: "1mb" }));
app.use(express.urlencoded({ extended: false }));
app.use(rejectNoSqlOperators);
app.use(
  "/api/v1",
  rateLimit({
    windowMs: 10 * 60_000,
    limit: 300,
    standardHeaders: true,
    legacyHeaders: false,
  }),
);
app.use(
  "/api/v1/auth",
  rateLimit({
    windowMs: 60_000,
    limit: 30,
    standardHeaders: true,
    legacyHeaders: false,
  }),
);
app.use("/uploads", express.static(path.resolve(env.UPLOAD_DIR)));
app.get("/api/health", (_req, res) =>
  res.json({ status: "success", message: "HustAlo server is running" }),
);
app.use("/api/v1", routes);
app.use((_req, res) =>
  res
    .status(404)
    .json({
      success: false,
      error: { code: "NOT_FOUND", message: "Route not found" },
    }),
);
app.use(errorHandler);
export default app;
