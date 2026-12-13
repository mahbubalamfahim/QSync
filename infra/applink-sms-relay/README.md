# Applink SMS Relay

A minimal, secure, independently deployable Node.js relay for AppLink SMS API.

## Features

- `/health` endpoint for availability checks
- Authenticated `POST /v1/sms/send` endpoint
- Server-to-server request authentication using a shared secret with constant-time comparison
- Validates phone numbers and message payloads
- Calls official AppLink SMS endpoint (`https://api.applink.com.bd/sms/send`)
- Distinguishes API acceptance (`S1000`) from actual handset delivery
- Timeout handling and error management
- No logging of credentials, phone numbers, or message content
- No public test endpoint

## Server-Side Environment Variables (required)

| Variable | Description |
|----------|-------------|
| `RELAY_SHARED_SECRET` | Shared secret used for authenticating Vercel-to-relay requests. Must be a non-empty string. |
| `APPLINK_APPLICATION_ID` | AppLink application identifier (provided by AppLink). |
| `APPLINK_PASSWORD` | AppLink password/secret for API authentication. |
| `APPLINK_SMS_SOURCE_ADDRESS` | Optional source address for SMS (must be a valid registered sender ID). |
| `PORT` | Port to bind the server to (default: `3001`). |
| `NODE_ENV` | Environment (recommended: `production`). |

## Ubuntu VPS Deployment Checklist

### Prerequisites
- Ubuntu 22.04 LTS or newer
- Fixed public IPv4 address (static, not DHCP)
- Root or sudo access
- Minimum 1 GB RAM (2 GB recommended)

### Step 1: System Preparation
```bash
sudo apt update && sudo apt upgrade -y
sudo apt install -y curl git build-essential
```

### Step 2: Install Node.js LTS
```bash
curl -fsSL https://deb.nodesource.com/setup_lts.sh | sudo -E bash -
sudo apt install -y nodejs
node --version
npm --version
```

### Step 3: Clone and Setup Relay
```bash
git clone https://github.com/your-org/qsync.git
cd qsync/infra/applink-sms-relay
npm ci --omit=dev
```

### Step 4: Configure Environment
```bash
cat > .env <<EOF
RELAY_SHARED_SECRET=generate-a-secure-random-string-here
APPLINK_APPLICATION_ID=your-application-id
APPLINK_PASSWORD=your-password
APPLINK_SMS_SOURCE_ADDRESS=your-source-address
PORT=3001
NODE_ENV=production
EOF
chmod 600 .env
```
### Step 5: Firewall Configuration (Public Ports Only)

Only ports 80 (HTTP) and 443 (HTTPS) are exposed publicly. Port 3001 is bound to `127.0.0.1` only and is **not** accessible from outside the VPS.

```bash
sudo ufw allow OpenSSH
sudo ufw allow 80/tcp
sudo ufw allow 443/tcp
sudo ufw enable
sudo ufw status
```

### Step 6: Systemd Service
Create `/etc/systemd/system/applink-sms-relay.service`:
```ini
[Unit]
Description=Applink SMS Relay
After=network.target

[Service]
Type=simple
User=applink
WorkingDirectory=/home/applink/qsync/infra/applink-sms-relay
EnvironmentFile=/home/applink/qsync/infra/applink-sms-relay/.env
ExecStart=/usr/bin/node index.js
Restart=always
RestartSec=10
StandardOutput=journal
StandardError=journal

[Install]
WantedBy=multi-user.target
```

Create dedicated user and start service:
```bash
sudo useradd -r -s /bin/false applink
sudo chown -R applink:applink /home/applink/qsync
sudo systemctl daemon-reload
sudo systemctl enable applink-sms-relay
sudo systemctl start applink-sms-relay
sudo systemctl status applink-sms-relay
```

### Step 7: Nginx Reverse Proxy with HTTPS
Install Nginx:
```bash
sudo apt install -y nginx
```

Create `/etc/nginx/sites-available/applink-sms-relay`:
```nginx
server {
    listen 80;
    server_name your-domain.com;
    return 301 https://$server_name$request_uri;
}

server {
    listen 443 ssl http2;
    server_name your-domain.com;

    ssl_certificate /etc/ssl/certs/your-cert.pem;
    ssl_certificate_key /etc/ssl/private/your-key.pem;
    ssl_protocols TLSv1.2 TLSv1.3;
    ssl_ciphers ECDHE-ECDSA-AES128-GCM-SHA256:ECDHE-RSA-AES128-GCM-SHA256;
    ssl_prefer_server_ciphers on;

    location / {
        proxy_pass http://127.0.0.1:3001;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_cache_bypass $http_upgrade;
        proxy_connect_timeout 60s;
        proxy_send_timeout 60s;
        proxy_read_timeout 60s;
    }
}
```

Enable and restart:
```bash
sudo ln -s /etc/nginx/sites-available/applink-sms-relay /etc/nginx/sites-enabled/
sudo nginx -t
sudo systemctl restart nginx
```

### Step 8: Health Endpoint Verification

```bash
# Local (via IPv4 loopback only - port 3001 is NOT publicly accessible)
curl -v http://127.0.0.1:3001/health

# Public (via HTTPS through Nginx)
curl -v https://relay.your-domain.com/health
```

Expected response:
```json
{"status":"ok"}
```

### Step 9: AppLink IP Whitelisting
1. Submit the VPS fixed public IPv4 address to AppLink Support (ticket or email).
2. AppLink requires **individual static IPs only**—no CIDR ranges.
3. Wait for AppLink confirmation email before sending real SMS.

### Verification Commands

```bash
# Check service status
sudo systemctl status applink-sms-relay

# Check logs
sudo journalctl -u applink-sms-relay -f

# Verify firewall
sudo ufw status verbose

# Verify port 3001 is NOT publicly accessible (should fail from external)
# Test from an external machine - should be unreachable:
# curl -v http://<vps-public-ip>:3001/health

# Verify port 80/443 are publicly accessible:
curl -v http://<vps-public-ip>/health
curl -v https://relay.your-domain.com/health

# Test HTTP endpoint locally
curl -v http://127.0.0.1:3001/health
```

## Security Notes

- The relay only accepts requests with a valid `Authorization: Bearer <RELAY_SHARED_SECRET>` header.
- All AppLink credentials remain on the VPS; the Vercel side never sees them.
- No logs are written to disk; all sensitive data is kept in memory.
- Use HTTPS with a valid certificate in production (requires Nginx or similar).
- Set `.env` file permissions to `600` (owner read/write only).
- Use a strong `RELAY_SHARED_SECRET` (minimum 32 random characters).
- Port 3001 is bound to `127.0.0.1` only and is **not** accessible from outside the VPS.
- Consider Fail2Ban for brute-force protection on the relay port.

## Testing

Run runtime tests before deployment:
```bash
npm test
```

All 12 tests must pass:
- Health check
- Auth (missing/invalid token)
- Valid request with mock upstream
- AppLink S1000 response handling
- Error response handling
- Timeout/network failure handling
- Input validation (empty message, destination, encoding)
- No console.log of sensitive data