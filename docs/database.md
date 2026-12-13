# Database

Collections:

- `users`: tài khoản, hồ sơ, avatar, lastSeenAt
- `sessions`: refresh-token hash + TTL
- `friendships`: lời mời, accepted, rejected, blocked; `pairKey` đảm bảo một quan hệ/cặp user
- `conversations`: DIRECT/GROUP, directKey, group metadata, lastMessageId
- `conversationmembers`: role OWNER/MEMBER, lastReadMessageId, leftAt
- `messages`: text/image/file/system, reply, edit, recall, cursor history
- `calllogs`: audio/video, ringing/completed/missed/rejected/busy/failed, duration

Important indexes:

- users.email unique
- users.username unique
- sessions.refreshTokenHash unique + TTL expiresAt
- friendships.pairKey unique
- conversations.directKey partial unique
- conversationmembers(conversationId,userId) unique
- messages(conversationId,createdAt)
- messages(senderId,clientMessageId) unique for idempotency
- messages(conversationId,content text)
