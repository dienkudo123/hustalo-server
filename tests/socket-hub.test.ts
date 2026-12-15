import { afterEach, describe, expect, it, vi } from "vitest";
import {
  conversationRoom,
  emitToConversation,
  emitToUser,
  joinUserToConversationRoom,
  removeUserFromConversationRoom,
  setIO,
  userRoom,
} from "../src/sockets/hub.js";

describe("socket hub room membership helpers", () => {
  afterEach(() => {
    setIO(null);
  });

  it("formats user and conversation room names consistently", () => {
    expect(userRoom("u1")).toBe("user:u1");
    expect(conversationRoom("c1")).toBe("conversation:c1");
  });

  it("joins and removes all user sockets from a conversation room", async () => {
    const socketsJoin = vi.fn().mockResolvedValue(undefined);
    const socketsLeave = vi.fn().mockResolvedValue(undefined);
    const inMock = vi.fn().mockReturnValue({ socketsJoin, socketsLeave });

    setIO({ in: inMock } as any);

    await joinUserToConversationRoom("u1", "c1");
    expect(inMock).toHaveBeenCalledWith("user:u1");
    expect(socketsJoin).toHaveBeenCalledWith("conversation:c1");

    await removeUserFromConversationRoom("u1", "c1");
    expect(inMock).toHaveBeenCalledWith("user:u1");
    expect(socketsLeave).toHaveBeenCalledWith("conversation:c1");
  });

  it("emits events to user and conversation rooms", () => {
    const emit = vi.fn();
    const toMock = vi.fn().mockReturnValue({ emit });

    setIO({ to: toMock } as any);

    emitToUser("u2", "conversation:member_removed", { conversationId: "c2", userId: "u2", removedBy: "u1" });
    expect(toMock).toHaveBeenCalledWith("user:u2");
    expect(emit).toHaveBeenCalledWith("conversation:member_removed", {
      conversationId: "c2",
      userId: "u2",
      removedBy: "u1",
    });

    emitToConversation("c2", "conversation:member_added", { conversationId: "c2", userIds: ["u3"], addedBy: "u1" });
    expect(toMock).toHaveBeenCalledWith("conversation:c2");
    expect(emit).toHaveBeenCalledWith("conversation:member_added", {
      conversationId: "c2",
      userIds: ["u3"],
      addedBy: "u1",
    });
  });

  it("is a no-op when IO server is not initialized", async () => {
    await expect(joinUserToConversationRoom("u1", "c1")).resolves.toBeUndefined();
    await expect(removeUserFromConversationRoom("u1", "c1")).resolves.toBeUndefined();
  });
});
