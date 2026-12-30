# Triển khai HustAlo lên máy chủ Linux

Một lệnh `docker compose` chạy toàn bộ: Caddy (HTTPS tự động), client, server, MongoDB và coturn (TURN).

```text
Trình duyệt ──HTTPS/WSS──> Caddy ──/api, /uploads, /socket.io──> server ──> MongoDB
                             └────── còn lại ──────────────────> client
Trình duyệt ──UDP/TCP 3478, UDP 49160-49200──> coturn   (khi hai người không nối trực tiếp được)
```

## 1. Chuẩn bị

- **Máy chủ:** Ubuntu 22.04 hoặc 24.04, nên có từ 2 GB RAM (bước build client cần bộ nhớ). Nếu là máy x86, CPU phải hỗ trợ AVX vì MongoDB 8 yêu cầu.
- **Tên miền:** tạo bản ghi A trỏ về IP công khai của máy chủ. Tên miền phụ miễn phí như DuckDNS cũng được.
- **Mở cổng** trong trang quản trị của nhà cung cấp (Security Group / Security List / Firewall):

| Cổng | Giao thức | Dùng cho |
|---|---|---|
| 22 | TCP | SSH (nên giới hạn theo IP của bạn) |
| 80, 443 | TCP | Web, xin chứng chỉ HTTPS |
| 443 | UDP | HTTP/3 (tùy chọn) |
| 3478 | TCP và UDP | TURN |
| 49160–49200 | UDP | TURN chuyển tiếp âm thanh, hình ảnh |

Không mở cổng 27017 và 5000.

Nhiều máy ảo Oracle Cloud còn có tường lửa bên trong máy, cần mở thêm:

```bash
sudo iptables -I INPUT -p tcp -m multiport --dports 80,443,3478 -j ACCEPT
sudo iptables -I INPUT -p udp -m multiport --dports 443,3478,49160:49200 -j ACCEPT
sudo netfilter-persistent save
```

Máy đang bật `ufw`:

```bash
sudo ufw allow 80,443,3478/tcp
sudo ufw allow 443,3478,49160:49200/udp
```

## 2. Cài đặt

```bash
curl -fsSL https://get.docker.com | sudo sh
sudo usermod -aG docker $USER      # đăng xuất rồi SSH lại để có hiệu lực

mkdir -p ~/hustalo && cd ~/hustalo
git clone https://github.com/dienkudo123/hustalo-server.git
git clone https://github.com/Danghoa894/HustAlo-client.git

cd hustalo-server/deploy
bash setup.sh ten-mien-cua-ban      # tạo .env với secret ngẫu nhiên
nano .env                          # điền SMTP_USER, SMTP_PASS (mục 3)
docker compose up -d --build
docker compose ps                  # server và mongo phải là "healthy"
```

Mở `https://ten-mien-cua-ban`. Lần đầu Caddy cần khoảng một phút để xin chứng chỉ.

Hai repository phải nằm cạnh nhau. Nếu để client ở nơi khác, thêm `CLIENT_DIR=/duong/dan` vào `.env`.

## 3. OTP email (bắt buộc)

1. Bật xác minh hai bước cho tài khoản Gmail gửi thư, rồi tạo App Password.
2. Điền `SMTP_USER` và `SMTP_PASS` trong `.env`.
3. Chạy `docker compose up -d`.

Bộ cấu hình này luôn bật `REQUIRE_EMAIL_OTP`; thiếu SMTP thì `docker compose` báo lỗi và không khởi động. Một số nhà cung cấp chặn cổng gửi thư 465.

## 4. Kiểm tra sau khi chạy

- `https://ten-mien/api/health` trả `"status":"success"`.
- Hai tài khoản nhắn tin, gửi ảnh cho nhau.
- **Gọi video giữa hai mạng khác nhau**, ví dụ một máy dùng Wi-Fi và một điện thoại dùng 4G. Gọi trong cùng một mạng không chứng minh được TURN hoạt động.

## 5. Vận hành

```bash
docker compose logs -f server          # xem log (đổi tên dịch vụ: caddy, coturn, mongo)

# Cập nhật phiên bản
(cd .. && git pull) && (cd ../../HustAlo-client && git pull)
docker compose up -d --build

# Sao lưu cơ sở dữ liệu và tệp tải lên
mkdir -p backup
docker compose exec -T mongo mongodump --archive --gzip -d hustalo > backup/db-$(date +%F).gz
docker compose exec -T server tar -C /app -cz uploads > backup/uploads-$(date +%F).tgz

# Phục hồi cơ sở dữ liệu (ghi đè dữ liệu hiện có)
docker compose exec -T mongo mongorestore --archive --gzip --drop < backup/db-NGAY.gz
```

`docker compose down` giữ nguyên dữ liệu. **Không** dùng `docker compose down -v`: lệnh này xóa cả cơ sở dữ liệu, tệp tải lên và chứng chỉ.

## 6. Khi gặp lỗi

| Hiện tượng | Kiểm tra |
|---|---|
| Không vào được web, lỗi chứng chỉ | Bản ghi A đã trỏ đúng chưa, cổng 80/443 đã mở chưa; `docker compose logs caddy` |
| Gọi được khi cùng Wi-Fi, khác mạng thì không | Cổng 3478 và 49160–49200/UDP; `TURN_EXTERNAL_IP` trong `.env` có đúng IP công khai không |
| Build client dừng giữa chừng | Thiếu RAM: thêm swap hoặc dùng máy lớn hơn |
| Đổi IP hoặc tên miền | Sửa `DOMAIN`, `TURN_EXTERNAL_IP` trong `.env` rồi `docker compose up -d` |

## Giới hạn đã biết

- Chỉ chạy được **một** tiến trình server, vì trạng thái trực tuyến lưu trong RAM.
- Ai có đường dẫn đều mở được tệp trong `/uploads`.
