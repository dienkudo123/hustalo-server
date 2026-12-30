# HustAlo Server

Backend cho hệ thống nhắn tin/gọi điện HustAlo. Stack: Node.js, Express 5, TypeScript, MongoDB/Mongoose, Socket.IO, JWT, Zod, WebRTC signaling và coturn.

## Chức năng đã cài

- Auth: register/login/refresh/logout, access JWT + refresh session rotation (refresh token trong cookie `HttpOnly`, `SameSite=Strict`)
- User: profile, search, update, avatar upload
- Friendship: list/request/accept/reject/cancel/block/unblock
- Conversation: direct/group/list/detail/update/add-remove member
- Message: realtime send, history cursor, search, edit 15 phút, recall 24 giờ, seen, typing
- Presence: nhiều tab/socket cho cùng user, online/offline, lastSeen
- Calls: audio/video signaling, CallLog, missed calls, TURN HMAC credentials
- Upload: local storage hoặc AWS S3, chặn executable, size limits
- Security: Helmet, CORS, REST auth rate-limit, socket message rate-limit, reject Mongo operator keys, JWT authorization
- Docker: server + MongoDB + coturn
- DevOps: GitHub Actions CI + mẫu Nginx HTTPS/WSS + hướng dẫn EC2
- Test: health endpoint với Vitest/Supertest

## Cài đặt

```bash
npm install
cp .env.example .env
npm run dev
```

MongoDB local mặc định: `mongodb://127.0.0.1:27017/hustalo`.

## REST API chính

### Auth
- `POST /api/v1/auth/register`
- `POST /api/v1/auth/login`
- `POST /api/v1/auth/refresh`
- `POST /api/v1/auth/logout`

### User
- `GET /api/v1/users/me`
- `PATCH /api/v1/users/me`
- `POST /api/v1/users/me/avatar` (`multipart/form-data`, field `avatar`)
- `GET /api/v1/users?keyword=...`
- `GET /api/v1/users/:id`

### Friendship
- `GET /api/v1/friendships`
- `GET /api/v1/friendships/requests`
- `POST /api/v1/friendships/requests` body `{ "userId": "..." }`
- `PATCH /api/v1/friendships/requests/:id/accept`
- `PATCH /api/v1/friendships/requests/:id/reject`
- `DELETE /api/v1/friendships/requests/:id`
- `POST /api/v1/friendships/users/:id/block`
- `DELETE /api/v1/friendships/users/:id/block`

### Conversation
- `POST /api/v1/conversations/direct`
- `POST /api/v1/conversations/group`
- `GET /api/v1/conversations`
- `GET /api/v1/conversations/:id`
- `PATCH /api/v1/conversations/:id`
- `POST /api/v1/conversations/:id/members`
- `DELETE /api/v1/conversations/:id/members/:userId`

### Message
- `GET /api/v1/conversations/:id/messages?cursor=&limit=30`
- `GET /api/v1/conversations/:id/messages/search?q=...`
- `PATCH /api/v1/messages/:id`
- `POST /api/v1/messages/:id/revoke`

### Calls / Upload
- `GET /api/v1/calls`
- `GET /api/v1/calls/missed`
- `GET /api/v1/calls/turn-credentials`
- `POST /api/v1/uploads` (`multipart/form-data`, field `file`)

Protected REST endpoints use `Authorization: Bearer <accessToken>`.

## Socket.IO

Connect with:
```ts
io(SERVER_URL, { auth: { token: accessToken } });
```

Client -> server events:
- `conversation:join`
- `message:send`
- `message:delivered`, `message:seen`
- `typing:start`, `typing:stop`
- `call:invite`, `call:accept`, `call:reject`, `call:busy`, `call:end`
- `call:offer`, `call:answer`, `call:ice`

Server -> client additionally emits:
- `presence:online`, `presence:offline`
- `message:new`, `message:updated`, `message:recalled`, `message:seen`
- `friend:request`, `friend:accepted`

## Build / test

```bash
npm run build
npm test
npm start
```

## Docker

Copy `.env.example` -> `.env`, đặt `TURN_SECRET` và sửa cùng giá trị trong `coturn/turnserver.conf`.

```bash
docker compose up --build
```

> Production: đặt `STORAGE_PROVIDER=s3` nếu dùng AWS S3; dùng Nginx/HTTPS/WSS, mở UDP/TCP 3478 và relay port range của coturn. Nếu scale Socket.IO nhiều instance, bổ sung Redis adapter.
