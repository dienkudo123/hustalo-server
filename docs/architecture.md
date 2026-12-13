# Backend architecture

```text
React Client
   | REST                          | Socket.IO
   v                               v
Express Routes                Socket handlers
   |                               |
Controller                         |
   |                               |
   +----------> Service <----------+
                   |
                 Model
                   |
                MongoDB
```

- REST and Socket.IO reuse the same service layer.
- WebRTC media does not pass through Express/Socket.IO; Socket.IO forwards signaling only.
- coturn provides relay media when peer-to-peer ICE connectivity fails.
- Uploads are local in development. Replace `storage.service.ts` / multer storage with S3 or Firebase in production.
