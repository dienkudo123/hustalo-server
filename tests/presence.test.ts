import { beforeEach, describe, expect, it } from "vitest";
import {
  addUserSocket,
  clearPresenceStore,
  getOnlineUserIds,
  getOnlineUsersSnapshot,
  isUserOnline,
  removeUserSocket,
} from "../src/sockets/presence.js";

describe("socket presence store", () => {
  beforeEach(() => {
    clearPresenceStore();
  });

  it("tracks multi-tab connections for the same user", () => {
    const first = addUserSocket("user-1", "sock-a");
    expect(first).toEqual({ wasOffline: true, count: 1 });
    expect(isUserOnline("user-1")).toBe(true);

    const second = addUserSocket("user-1", "sock-b");
    expect(second).toEqual({ wasOffline: false, count: 2 });

    const closeFirst = removeUserSocket("user-1", "sock-a");
    expect(closeFirst).toEqual({ isNowOffline: false, count: 1 });
    expect(isUserOnline("user-1")).toBe(true);

    const closeSecond = removeUserSocket("user-1", "sock-b");
    expect(closeSecond).toEqual({ isNowOffline: true, count: 0 });
    expect(isUserOnline("user-1")).toBe(false);
  });

  it("returns full or filtered online user snapshots", () => {
    addUserSocket("user-1", "sock-1");
    addUserSocket("user-2", "sock-2");

    expect(getOnlineUserIds().sort()).toEqual(["user-1", "user-2"]);
    expect(getOnlineUsersSnapshot(["user-2", "user-3", "user-2"])).toEqual(["user-2"]);
    expect(getOnlineUsersSnapshot().sort()).toEqual(["user-1", "user-2"]);
  });

  it("handles removing an unknown socket safely", () => {
    expect(removeUserSocket("missing-user", "sock-x")).toEqual({ isNowOffline: false, count: 0 });
  });
});
