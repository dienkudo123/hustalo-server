# Socket.IO events

Authentication handshake:

```ts
io(SERVER_URL, { auth: { token: accessToken } });
```

## Client -> Server

- `presence:list` `{ userIds?: string[] }` (ack trả `{ ok: true, data: { onlineUserIds } }`)
- `conversation:join` `{ conversationId }`
- `conversation:leave` `{ conversationId }`
- `message:send` `{ clientMessageId, conversationId, type, content?, file?, replyToMessageId? }`
- `message:delivered` `{ conversationId, messageId }`
- `message:seen` `{ conversationId, messageId }`
- `typing:start` / `typing:stop` `{ conversationId }`
- `call:invite` `{ receiverId, type, conversationId? }`
- `call:accept` `{ callId, callerId }`
- `call:reject` `{ callId, callerId }`
- `call:busy` `{ callId, callerId }`
- `call:offer` `{ targetUserId, callId, sdp }`
- `call:answer` `{ targetUserId, callId, sdp }`
- `call:ice` `{ targetUserId, callId, candidate }`
- `call:end` `{ callId, targetUserId }`

## Server -> Client

- `presence:list` `{ onlineUserIds: string[] }` (gửi ngay khi kết nối thành công)
- `presence:online`, `presence:offline`
- `message:new`, `message:updated`, `message:recalled`, `message:delivered`, `message:seen`
- `typing:start`, `typing:stop`
- `friend:request`, `friend:accepted`
- `conversation:member_added` `{ conversationId, userIds, addedBy }`
- `conversation:member_removed` `{ conversationId, userId, removedBy }`
- `call:invite`, `call:accept`, `call:reject`, `call:busy`, `call:offer`, `call:answer`, `call:ice`, `call:end`

Khi một trong hai người đã chặn người kia, `message:send` và `message:react` trong hội thoại 1-1 và `call:invite` trả ACK lỗi `USER_BLOCKED`; `typing:start` không được chuyển tiếp. Nhóm chung không bị ảnh hưởng.

A call that remains `RINGING` for 30 seconds is automatically marked `MISSED`.
