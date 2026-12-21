import { describe, expect, it } from "vitest";
import { pickNextOwner } from "../src/services/conversation.service.js";

describe("pickNextOwner", () => {
  it("chọn thành viên tham gia sớm nhất còn lại làm trưởng nhóm mới", () => {
    const next = pickNextOwner(
      [
        { userId: "owner-1", joinedAt: "2026-01-01T00:00:00.000Z" },
        { userId: "member-late", joinedAt: "2026-01-03T00:00:00.000Z" },
        { userId: "member-early", joinedAt: "2026-01-02T00:00:00.000Z" },
      ],
      "owner-1",
    );
    expect(next).toBe("member-early");
  });

  it("trả về null khi trưởng nhóm là người cuối cùng rời nhóm", () => {
    const next = pickNextOwner(
      [{ userId: "owner-1", joinedAt: "2026-01-01T00:00:00.000Z" }],
      "owner-1",
    );
    expect(next).toBeNull();
  });
});
