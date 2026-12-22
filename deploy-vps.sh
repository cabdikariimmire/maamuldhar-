#!/usr/bin/env bash
set -euo pipefail

DOMAIN="mamuldhar.store"
REPO_URL="https://github.com/cabdikariimmire/maamuldhar-.git"
APP_DIR="/var/www/maamuldhar"

echo "=== 1. Updating system packages ==="
export DEBIAN_FRONTEND=noninteractive
apt-get update -y
apt-get install -y curl gnupg ca-certificates git nginx certbot python3-certbot-nginx openssl

echo "=== 2. Installing Node.js 20 ==="
if ! command -v node >/dev/null 2>&1; then
  curl -fsSL https://deb.nodesource.com/setup_20.x | bash -
  apt-get install -y nodejs
fi

echo "=== 3. Installing MongoDB ==="
if ! command -v mongod >/dev/null 2>&1; then
  UBUNTU_CODENAME="$(. /etc/os-release && echo "${VERSION_CODENAME:-jammy}")"
  # MongoDB 7.0 repo supports jammy/focal; noble (24.04) works with 8.0
  MONGO_VER="7.0"
  if [ "$UBUNTU_CODENAME" = "noble" ]; then
    MONGO_VER="8.0"
  fi
  curl -fsSL "https://www.mongodb.org/static/pgp/server-${MONGO_VER}.asc" | \
    gpg --dearmor -o "/usr/share/keyrings/mongodb-server-${MONGO_VER}.gpg"
  echo "deb [ arch=amd64,arm64 signed-by=/usr/share/keyrings/mongodb-server-${MONGO_VER}.gpg ] https://repo.mongodb.org/apt/ubuntu ${UBUNTU_CODENAME}/mongodb-org/${MONGO_VER} multiverse" | \
    tee "/etc/apt/sources.list.d/mongodb-org-${MONGO_VER}.list"
  apt-get update -y
  apt-get install -y mongodb-org
fi
systemctl enable mongod
systemctl start mongod

echo "=== 4. Installing PM2 ==="
if ! command -v pm2 >/dev/null 2>&1; then
  npm install -g pm2
fi

echo "=== 5. Cloning / Updating MaamulDhar ==="
mkdir -p /var/www
if [ -d "$APP_DIR/.git" ]; then
  cd "$APP_DIR"
  git pull origin main
else
  git clone "$REPO_URL" "$APP_DIR"
fi

echo "=== 6. Setting up Backend & .env ==="
cd "$APP_DIR/backend"
npm install --omit=dev
if [ ! -f .env ]; then
  JWT_VAL="$(openssl rand -hex 32)"
  cat > .env <<EOF
PORT=5000
NODE_ENV=production
MONGODB_URI=mongodb://127.0.0.1:27017/tailor_saas
JWT_SECRET=${JWT_VAL}
EOF
fi

pm2 delete maamuldhar-api >/dev/null 2>&1 || true
pm2 start src/server.js --name maamuldhar-api
pm2 save
pm2 startup systemd -u root --hp /root | tail -n 1 | bash || true

echo "=== 7. Building Frontend (PWA) ==="
cd "$APP_DIR/frontend"
npm install
npm run build

echo "=== 8. Configuring Nginx for ${DOMAIN} ==="
cat > "/etc/nginx/sites-available/${DOMAIN}" <<EOF
server {
    listen 80;
    server_name ${DOMAIN} www.${DOMAIN};

    root ${APP_DIR}/frontend/dist;
    index index.html;

    client_max_body_size 15M;

    location /api/ {
        proxy_pass http://127.0.0.1:5000/api/;
        proxy_http_version 1.1;
        proxy_set_header Upgrade \$http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host \$host;
        proxy_cache_bypass \$http_upgrade;
    }

    location /images/ {
        proxy_pass http://127.0.0.1:5000/images/;
    }

    location / {
        try_files \$uri \$uri/ /index.html;
    }
}
EOF

rm -f /etc/nginx/sites-enabled/default
ln -sf "/etc/nginx/sites-available/${DOMAIN}" "/etc/nginx/sites-enabled/${DOMAIN}"
nginx -t
systemctl reload nginx

echo "=== 9. Enabling HTTPS (SSL) with Certbot ==="
certbot --nginx -d "${DOMAIN}" -d "www.${DOMAIN}" --non-interactive --agree-tos --register-unsafely-without-email --redirect || true

echo ""
echo "============================================"
echo "  MaamulDhar is LIVE at https://${DOMAIN}!"
echo "============================================"
