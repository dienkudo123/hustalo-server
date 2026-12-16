import { createHmac } from "node:crypto";
import { env } from "../config/env.js";
export function createTurnCredentials(userId: string) {
  const expires = Math.floor(Date.now() / 1000) + env.TURN_TTL_SECONDS;
  const username = `${expires}:${userId}`;
  const credential = createHmac("sha1", env.TURN_SECRET)
    .update(username)
    .digest("base64");
  return {
    urls: [env.TURN_URL],
    username,
    credential,
    expiresAt: new Date(expires * 1000).toISOString(),
  };
}
