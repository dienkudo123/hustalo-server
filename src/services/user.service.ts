import { User } from "../models/user.model.js";
import { ApiError } from "../utils/api-error.js";
import { buildExactIgnoreCaseRegex, publicUser } from "./auth.service.js";
export async function getMe(userId: string) {
  const u = await User.findById(userId);
  if (!u) throw new ApiError(404, "USER_NOT_FOUND", "User not found");
  return publicUser(u);
}
export async function getById(id: string) {
  const u = await User.findById(id);
  if (!u) throw new ApiError(404, "USER_NOT_FOUND", "User not found");
  return publicUser(u);
}
export async function searchUsers(keyword: string, currentUserId: string) {
  const q = keyword.trim();
  if (!q) return [];
  const escaped = q.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const users = await User.find({
    _id: { $ne: currentUserId },
    $or: [
      { username: { $regex: escaped, $options: "i" } },
      { displayName: { $regex: escaped, $options: "i" } },
    ],
  }).limit(20);
  return users.map(publicUser);
}
export async function updateProfile(
  userId: string,
  input: { displayName?: string; username?: string },
) {
  if (
    input.username &&
    (await User.exists({ username: input.username, _id: { $ne: userId } }))
  )
    throw new ApiError(
      409,
      "USERNAME_ALREADY_EXISTS",
      "Username already exists",
    );
  if (
    input.displayName &&
    (await User.exists({
      displayName: buildExactIgnoreCaseRegex(input.displayName),
      _id: { $ne: userId },
    }))
  )
    throw new ApiError(
      409,
      "DISPLAY_NAME_ALREADY_EXISTS",
      "Display name already exists",
    );
  const u = await User.findByIdAndUpdate(userId, input, { new: true });
  if (!u) throw new ApiError(404, "USER_NOT_FOUND", "User not found");
  return publicUser(u);
}
export async function setAvatar(userId: string, avatarUrl: string | null) {
  const u = await User.findByIdAndUpdate(userId, { avatarUrl }, { new: true });
  if (!u) throw new ApiError(404, "USER_NOT_FOUND", "User not found");
  return publicUser(u);
}
