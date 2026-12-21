import { env } from "../config/env.js";
import { Session } from "../models/session.model.js";
import { User } from "../models/user.model.js";
import { ApiError } from "../utils/api-error.js";
import { signAccessToken } from "../utils/jwt.js";
import { comparePassword, hashPassword } from "../utils/password.js";
import {
  generateRefreshToken,
  hashRefreshToken,
} from "../utils/refresh-token.js";
import type {
  LoginInput,
  RegisterInput,
} from "../validators/auth.validator.js";
function refreshExpiry() {
  const d = new Date();
  d.setDate(d.getDate() + env.REFRESH_TOKEN_TTL_DAYS);
  return d;
}
async function tokens(userId: string) {
  const accessToken = signAccessToken(userId);
  const refreshToken = generateRefreshToken();
  await Session.create({
    userId,
    refreshTokenHash: hashRefreshToken(refreshToken),
    expiresAt: refreshExpiry(),
  });
  return { accessToken, refreshToken };
}
export function buildExactIgnoreCaseRegex(value: string): RegExp {
  const escaped = value.trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  return new RegExp(`^${escaped}$`, "i");
}
export async function checkAvailability(input: {
  username?: string;
  displayName?: string;
}) {
  const result: { usernameAvailable?: boolean; displayNameAvailable?: boolean } =
    {};
  if (input.username?.trim()) {
    const normalized = input.username.trim().toLowerCase();
    result.usernameAvailable = !(await User.exists({ username: normalized }));
  }
  if (input.displayName?.trim()) {
    result.displayNameAvailable = !(await User.exists({
      displayName: buildExactIgnoreCaseRegex(input.displayName),
    }));
  }
  return result;
}
export async function register(input: RegisterInput) {
  if (await User.exists({ email: input.email }))
    throw new ApiError(409, "EMAIL_ALREADY_EXISTS", "Email already exists");
  if (await User.exists({ username: input.username }))
    throw new ApiError(
      409,
      "USERNAME_ALREADY_EXISTS",
      "Username already exists",
    );
  if (
    await User.exists({
      displayName: buildExactIgnoreCaseRegex(input.displayName),
    })
  )
    throw new ApiError(
      409,
      "DISPLAY_NAME_ALREADY_EXISTS",
      "Display name already exists",
    );
  const { password, ...userData } = input;
  const user = await User.create({
    ...userData,
    passwordHash: await hashPassword(password),
  });
  return { user: publicUser(user), ...(await tokens(String(user._id))) };
}
export async function login(input: LoginInput) {
  const user = await User.findOne({ email: input.email }).select(
    "+passwordHash",
  );
  if (!user || !(await comparePassword(input.password, user.passwordHash)))
    throw new ApiError(
      401,
      "INVALID_CREDENTIALS",
      "Email or password is incorrect",
    );
  return { user: publicUser(user), ...(await tokens(String(user._id))) };
}
export async function refresh(refreshToken: string) {
  const session = await Session.findOne({
    refreshTokenHash: hashRefreshToken(refreshToken),
    expiresAt: { $gt: new Date() },
  });
  if (!session)
    throw new ApiError(
      401,
      "INVALID_REFRESH_TOKEN",
      "Refresh token is invalid or expired",
    );
  const user = await User.findById(session.userId);
  if (!user) {
    await session.deleteOne();
    throw new ApiError(401, "USER_NOT_FOUND", "User no longer exists");
  }
  const next = generateRefreshToken();
  session.refreshTokenHash = hashRefreshToken(next);
  session.expiresAt = refreshExpiry();
  await session.save();
  return { accessToken: signAccessToken(String(user._id)), refreshToken: next };
}
export async function logout(refreshToken: string) {
  await Session.deleteOne({ refreshTokenHash: hashRefreshToken(refreshToken) });
}
export function publicUser(user: any) {
  return {
    id: String(user._id),
    email: user.email,
    username: user.username,
    displayName: user.displayName,
    avatarUrl: user.avatarUrl,
    lastSeenAt: user.lastSeenAt,
  };
}
