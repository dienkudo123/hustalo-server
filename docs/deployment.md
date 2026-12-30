# EC2 deployment checklist

> Cách khuyến nghị: dùng bộ cấu hình trong [`deploy/`](../deploy/README.md) (Docker Compose + Caddy, HTTPS tự động).
> Nếu làm theo cách thủ công dưới đây, đặt thêm `TRUST_PROXY=1` trong `.env`.

1. Ubuntu EC2, install Docker + Docker Compose plugin.
2. Open TCP 80/443, TCP+UDP 3478, and coturn relay range 49160-49200 in Security Group.
3. Point domain DNS A record to EC2 public IP.
4. Copy `.env.example` -> `.env`; use strong JWT/TURN secrets. Production requires `REQUIRE_EMAIL_OTP=true`, `SMTP_USER` and `SMTP_PASS`; the server refuses to start without them.
5. Set the same TURN shared secret in `.env` and `coturn/turnserver.conf`.
6. Run `docker compose up -d --build`.
7. Install Nginx on host and copy `nginx/hustalo.conf` to `/etc/nginx/sites-available/hustalo`; replace `YOUR_DOMAIN`.
8. Use Certbot/Let's Encrypt to create the certificate paths referenced by Nginx.
9. Test `/api/health`, Socket.IO upgrade, then test WebRTC from two different networks (4G <-> Wi-Fi).
10. For S3 uploads set `STORAGE_PROVIDER=s3` plus AWS env values.
