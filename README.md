# HustAlo Server

Backend của dự án HustAlo - hệ thống nhắn tin, gọi thoại và gọi video trực tuyến.

## Công nghệ

- Node.js
- Express
- TypeScript
- Socket.IO
- MongoDB

## Cấu trúc thư mục

```text
src/
├── config/
├── controllers/
├── middlewares/
├── models/
├── routes/
├── services/
├── sockets/
├── utils/
├── app.ts
└── server.ts

Cài dependencies:
npm install

Tạo file .env:
PORT=5000

Chạy project:
npm run dev

Build:
npm run build

Chạy bản build:
npm start