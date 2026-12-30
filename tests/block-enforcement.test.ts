import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { CallLog } from "../src/models/call-log.model.js";
import { ConversationMember } from "../src/models/conversation-member.model.js";
import { Conversation } from "../src/models/conversation.model.js";
import { Friendship } from "../src/models/friendship.model.js";
import { Message } from "../src/models/message.model.js";
import { createCall } from "../src/services/call.service.js";
import * as messages from "../src/services/message.service.js";

const ALICE = "6720a1b2c3d4e5f601234501";
const BOB = "6720a1b2c3d4e5f601234502";
const CONV = "6720a1b2c3d4e5f6012345aa";
const KEY = `${ALICE}:${BOB}`;
const input = {
  clientMessageId: "c-1",
  conversationId: CONV,
  type: "TEXT" as const,
  content: "xin chào",
};
const blocked = { code: "USER_BLOCKED", statusCode: 403 };

let isBlocked = true;
let type: "DIRECT" | "GROUP" = "DIRECT";
const stored = () => ({
  _id: "m-1",
  conversationId: CONV,
  senderId: BOB,
  content: "cũ",
  recalledAt: null,
  createdAt: new Date(),
  reactions: [],
  set: vi.fn(),
  save: vi.fn(),
  populate: vi.fn(),
});

beforeEach(() => {
  isBlocked = true;
  type = "DIRECT";
  vi.spyOn(ConversationMember, "findOne").mockResolvedValue({} as never);
  vi.spyOn(Conversation, "findById").mockImplementation(
    () =>
      ({
        select: () =>
          Promise.resolve({
            type,
            directKey: type === "DIRECT" ? KEY : undefined,
          }),
      }) as never,
  );
  vi.spyOn(Conversation, "findByIdAndUpdate").mockResolvedValue(null);
  vi.spyOn(Friendship, "exists").mockImplementation(
    (q: any) =>
      Promise.resolve(
        isBlocked && q.pairKey === KEY && q.status === "BLOCKED"
          ? { _id: "f-1" }
          : null,
      ) as never,
  );
  vi.spyOn(Message, "findOne").mockResolvedValue(null);
  vi.spyOn(Message, "create").mockResolvedValue({
    _id: "m-1",
    populate: async () => ({ _id: "m-1" }),
  } as never);
  vi.spyOn(CallLog, "create").mockResolvedValue({ _id: "call-1" } as never);
});
afterEach(() => {
  vi.restoreAllMocks();
});

describe("chặn người dùng", () => {
  it.each([ALICE, BOB])("chat 1-1: %s không gửi được tin", async (sender) => {
    await expect(messages.createMessage(sender, input)).rejects.toMatchObject(
      blocked,
    );
    expect(Message.create).not.toHaveBeenCalled();
  });

  it("nhóm chung vẫn gửi được tin", async () => {
    type = "GROUP";
    await messages.createMessage(BOB, input);
    expect(Message.create).toHaveBeenCalledOnce();
  });

  it("chưa chặn hoặc đã bỏ chặn thì nhắn và gọi bình thường", async () => {
    isBlocked = false;
    await messages.createMessage(BOB, input);
    await createCall(BOB, ALICE, "AUDIO");
    expect(Message.create).toHaveBeenCalledOnce();
    expect(CallLog.create).toHaveBeenCalledOnce();
  });

  it("gửi lại tin đã lưu trước khi bị chặn vẫn nhận lại tin đó", async () => {
    const m = stored();
    vi.mocked(Message.findOne).mockResolvedValue(m as never);
    expect(await messages.createMessage(BOB, input)).toBe(m);
  });

  it("không sửa tin, không thả cảm xúc, nhưng vẫn thu hồi được", async () => {
    const m = stored();
    vi.spyOn(Message, "findById").mockResolvedValue(m as never);
    await expect(messages.edit(BOB, "m-1", "mới")).rejects.toMatchObject(
      blocked,
    );
    await expect(
      messages.toggleReaction(BOB, "m-1", "👍"),
    ).rejects.toMatchObject(blocked);
    expect(m.save).not.toHaveBeenCalled();
    await messages.revoke(BOB, "m-1");
    expect(m.save).toHaveBeenCalledOnce();
  });

  it.each([
    [ALICE, BOB],
    [BOB, ALICE],
  ])("không gọi được: %s → %s", async (caller, receiver) => {
    await expect(createCall(caller, receiver, "VIDEO")).rejects.toMatchObject(
      blocked,
    );
    expect(CallLog.create).not.toHaveBeenCalled();
  });
});
