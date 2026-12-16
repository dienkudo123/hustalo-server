const onlineSockets = new Map<string, Set<string>>();

export function addUserSocket(
  userId: string,
  socketId: string,
): { wasOffline: boolean; count: number } {
  let sockets = onlineSockets.get(userId);
  const wasOffline = !sockets || sockets.size === 0;
  if (!sockets) {
    sockets = new Set<string>();
    onlineSockets.set(userId, sockets);
  }
  sockets.add(socketId);
  return { wasOffline, count: sockets.size };
}

export function removeUserSocket(
  userId: string,
  socketId: string,
): { isNowOffline: boolean; count: number } {
  const sockets = onlineSockets.get(userId);
  if (!sockets) {
    return { isNowOffline: false, count: 0 };
  }
  sockets.delete(socketId);
  if (sockets.size === 0) {
    onlineSockets.delete(userId);
    return { isNowOffline: true, count: 0 };
  }
  return { isNowOffline: false, count: sockets.size };
}

export function isUserOnline(userId: string): boolean {
  const sockets = onlineSockets.get(userId);
  return Boolean(sockets && sockets.size > 0);
}

export function getOnlineUserIds(): string[] {
  return Array.from(onlineSockets.keys());
}

export function getOnlineUsersSnapshot(userIds?: string[]): string[] {
  if (!userIds || userIds.length === 0) {
    return getOnlineUserIds();
  }
  const uniqueIds = new Set(userIds);
  return Array.from(uniqueIds).filter((id) => isUserOnline(id));
}

export function clearPresenceStore(): void {
  onlineSockets.clear();
}
