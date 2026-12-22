import { createHash, randomInt, timingSafeEqual } from "node:crypto";
import { env } from "../config/env.js";
import { EmailOtp } from "../models/email-otp.model.js";
import { Session } from "../models/session.model.js";
import { User } from "../models/user.model.js";
import { ApiError } from "../utils/api-error.js";
import { signAccessToken } from "../utils/jwt.js";
import { comparePassword, hashPassword } from "../utils/password.js";
import {
  generateRefreshToken,
  hashRefreshToken,
} from "../utils/refresh-token.js";
import { sendOtpEmail } from "./mail.service.js";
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
const OTP_TTL_MS = 5 * 60 * 1000;
const OTP_MAX_ATTEMPTS = 5;

export function generateOtpCode(): string {
  return String(randomInt(100_000, 1_000_000));
}

export function hashOtpCode(email: string, code: string): string {
  return createHash("sha256")
    .update(`${email.trim().toLowerCase()}:${code.trim()}`)
    .digest("hex");
}

function hashesEqual(a: string, b: string): boolean {
  const ba = Buffer.from(a, "utf8");
  const bb = Buffer.from(b, "utf8");
  return ba.length === bb.length && timingSafeEqual(ba, bb);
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

export async function sendRegisterOtp(email: string) {
  const normalized = email.trim().toLowerCase();
  if (await User.exists({ email: normalized }))
    throw new ApiError(409, "EMAIL_ALREADY_EXISTS", "Email already exists");
  const code = generateOtpCode();
  const codeHash = hashOtpCode(normalized, code);
  const expiresAt = new Date(Date.now() + OTP_TTL_MS);
  await EmailOtp.findOneAndUpdate(
    { email: normalized },
    { $set: { codeHash, attempts: 0, verified: false, expiresAt } },
    { upsert: true, new: true },
  );
  const { delivered } = await sendOtpEmail(normalized, code, 5);
  return {
    sent: true,
    delivered,
    expiresInSec: OTP_TTL_MS / 1000,
    ...(delivered || env.NODE_ENV !== "development" ? {} : { devOtp: code }),
  };
}

export async function verifyRegisterOtp(email: string, code: string) {
  const normalized = email.trim().toLowerCase();
  const record = await EmailOtp.findOne({ email: normalized });
  if (!record || record.expiresAt.getTime() <= Date.now()) {
    throw new ApiError(400, "OTP_EXPIRED", "OTP has expired or does not exist");
  }
  if (record.attempts >= OTP_MAX_ATTEMPTS) {
    throw new ApiError(
      429,
      "OTP_TOO_MANY_ATTEMPTS",
      "Too many invalid OTP attempts",
    );
  }
  const incomingHash = hashOtpCode(normalized, code);
  if (!hashesEqual(record.codeHash, incomingHash)) {
    record.attempts += 1;
    await record.save();
    throw new ApiError(400, "OTP_INVALID", "Invalid OTP code");
  }
  record.verified = true;
  await record.save();
  return { verified: true };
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
  const { password, otp, ...userData } = input;
  if (env.REQUIRE_EMAIL_OTP || otp) {
    if (otp) {
      await verifyRegisterOtp(input.email, otp);
    } else {
      const verified = await EmailOtp.exists({
        email: input.email,
        verified: true,
        expiresAt: { $gt: new Date() },
      });
      if (!verified) {
        throw new ApiError(
          400,
          "OTP_REQUIRED",
          "Email verification OTP is required",
        );
      }
    }
  }
  const user = await User.create({
    ...userData,
    passwordHash: await hashPassword(password),
  });
  await EmailOtp.deleteOne({ email: input.email });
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
export async function changePassword(
  userId: string,
  currentPassword: string,
  newPassword: string,
) {
  const user = await User.findById(userId).select("+passwordHash");
  if (!user) throw new ApiError(404, "USER_NOT_FOUND", "User not found");
  if (!(await comparePassword(currentPassword, user.passwordHash))) {
    throw new ApiError(
      401,
      "INVALID_CURRENT_PASSWORD",
      "Current password is incorrect",
    );
  }
  if (currentPassword === newPassword) {
    throw new ApiError(
      400,
      "SAME_PASSWORD",
      "New password must differ from current password",
    );
  }
  user.passwordHash = await hashPassword(newPassword);
  await user.save();
  return { changed: true };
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
