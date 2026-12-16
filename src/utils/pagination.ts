import { Types } from "mongoose";
export function decodeCursor(
  cursor?: string,
): { createdAt: Date; id: Types.ObjectId } | null {
  if (!cursor) return null;
  try {
    const parsed = JSON.parse(
      Buffer.from(cursor, "base64url").toString("utf8"),
    ) as { createdAt: string; id: string };
    return {
      createdAt: new Date(parsed.createdAt),
      id: new Types.ObjectId(parsed.id),
    };
  } catch {
    return null;
  }
}
export function encodeCursor(doc: { createdAt: Date; _id: unknown }): string {
  return Buffer.from(
    JSON.stringify({
      createdAt: doc.createdAt.toISOString(),
      id: String(doc._id),
    }),
  ).toString("base64url");
}
