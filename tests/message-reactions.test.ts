import { describe, expect, it } from "vitest";
import { applyReactionToggle } from "../src/services/message.service.js";
import { reactMessageSchema } from "../src/validators/message.validator.js";

describe("message reactions", () => {
  it("thêm cảm xúc mới khi user chưa thả emoji đó", () => {
    const first = applyReactionToggle([], "user-1", "👍");
    expect(first.added).toBe(true);
    expect(first.reactions).toEqual([{ emoji: "👍", userId: "user-1" }]);

    const second = applyReactionToggle(first.reactions, "user-2", "👍");
    expect(second.added).toBe(true);
    expect(second.reactions).toHaveLength(2);
  });

  it("gỡ cảm xúc khi cùng user bấm lại cùng emoji (toggle)", () => {
    const initial = [
      { emoji: "👍", userId: "user-1" },
      { emoji: "❤️", userId: "user-1" },
      { emoji: "👍", userId: "user-2" },
    ];
    const next = applyReactionToggle(initial, "user-1", "👍");
    expect(next.added).toBe(false);
    expect(next.reactions).toEqual([
      { emoji: "❤️", userId: "user-1" },
      { emoji: "👍", userId: "user-2" },
    ]);
  });

  it("kiểm tra hợp lệ dữ liệu emoji bằng reactMessageSchema", () => {
    expect(reactMessageSchema.safeParse({ emoji: "🔥" }).success).toBe(true);
    expect(reactMessageSchema.safeParse({ emoji: "   " }).success).toBe(false);
    expect(
      reactMessageSchema.safeParse({ emoji: "a".repeat(17) }).success,
    ).toBe(false);
  });
});
