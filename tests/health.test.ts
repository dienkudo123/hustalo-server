import request from "supertest";
import { describe, expect, it } from "vitest";
process.env.MONGODB_URI = process.env.MONGODB_URI || "mongodb://127.0.0.1:27017/hustalo_test";
process.env.JWT_ACCESS_SECRET = process.env.JWT_ACCESS_SECRET || "01234567890123456789012345678901";
const { default: app } = await import("../src/app.js");
describe("health", () => { it("returns ok", async () => { const response = await request(app).get("/api/health"); expect(response.status).toBe(200); expect(response.body.status).toBe("success"); }); });
