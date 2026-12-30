#!/usr/bin/env bash
# Tạo deploy/.env với secret ngẫu nhiên. Dùng: ./setup.sh ten-mien-cua-ban
set -euo pipefail
cd "$(dirname "$0")"

domain="${1:-}"
if [[ ! "$domain" =~ ^[A-Za-z0-9.-]+$ ]]; then
  echo "Dùng: ./setup.sh ten-mien (ví dụ: ./setup.sh hustalo.duckdns.org), không kèm https://" >&2
  exit 1
fi
if [[ -e .env ]]; then
  echo ".env đã tồn tại, không ghi đè. Sửa trực tiếp file này, hoặc đổi tên nó rồi chạy lại." >&2
  exit 1
fi

public_ip="${PUBLIC_IP:-$(curl -fsS4 --max-time 10 https://api.ipify.org)}"
if [[ ! "$public_ip" =~ ^[0-9]+(\.[0-9]+){3}$ ]]; then
  echo "Không xác định được IP công khai. Chạy lại: PUBLIC_IP=x.x.x.x ./setup.sh $domain" >&2
  exit 1
fi
# Máy ảo đám mây thường chỉ thấy IP nội bộ: coturn cần cặp công-khai/nội-bộ.
private_ip="$(ip -4 route get 1.1.1.1 2>/dev/null | sed -n 's/.* src \([0-9.]*\).*/\1/p' | head -1 || true)"
external="$public_ip"
if [[ -n "$private_ip" && "$private_ip" != "$public_ip" ]]; then external="$public_ip/$private_ip"; fi

umask 077
cat > .env <<EOF
DOMAIN=$domain
TURN_EXTERNAL_IP=$external

JWT_ACCESS_SECRET=$(openssl rand -hex 32)
TURN_SECRET=$(openssl rand -hex 32)

# Bắt buộc: gửi mã OTP đăng ký qua Gmail. Điền địa chỉ và App Password.
SMTP_USER=
SMTP_PASS=
EOF

echo "Đã tạo .env cho $domain (IP $external)."
resolved="$(getent ahostsv4 "$domain" 2>/dev/null | awk 'NR==1{print $1}' || true)"
if [[ "$resolved" != "$public_ip" ]]; then
  echo "CHÚ Ý: $domain đang trỏ tới '${resolved:-chưa có}', cần trỏ bản ghi A về $public_ip trước khi khởi động."
fi
echo "Tiếp theo: điền SMTP_USER và SMTP_PASS trong .env, rồi chạy: docker compose up -d --build"
