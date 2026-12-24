# Deploying angadi.in on AWS Lightsail (Mumbai `ap-south-1`)

This repository includes a GitHub Actions workflow (`.github/workflows/deploy.yml`) and PM2 config (`ecosystem.config.cjs`) so every push to `main` automatically builds and redeploys **angadi.in**.

## 1. Create the AWS Lightsail Instance
1. Open **AWS Lightsail** → **Create instance**.
2. Region: **Mumbai (`ap-south-1`)**.
3. Blueprint: **OS Only → Ubuntu 24.04 LTS**.
4. Plan: **\$5/mo** (1 GB RAM, 2 vCPU, 40 GB SSD, 2 TB transfer) — or **\$10/mo** (2 GB RAM) once traffic grows.
5. Create and attach a **Static IP** (free while attached to a running instance).
6. Under **Networking**, allow inbound ports: `22 (SSH)`, `80 (HTTP)`, and `443 (HTTPS)`.

## 2. One-Time Server Setup (SSH into your Lightsail instance)
```bash
sudo apt update && sudo apt upgrade -y
curl -fsSL https://deb.nodesource.com/setup_22.x | sudo -E bash -
sudo apt install -y nodejs nginx git certbot python3-certbot-nginx
sudo npm install -g pm2

sudo mkdir -p /var/www/angadi
sudo chown -R $USER:$USER /var/www/angadi
git clone https://github.com/<YOUR_USERNAME>/<YOUR_REPO>.git /var/www/angadi
cd /var/www/angadi
npm ci && npm run build
pm2 start ecosystem.config.cjs
pm2 save
pm2 startup   # run the command it prints
```

## 3. Configure Nginx Reverse Proxy + SSL for `angadi.in`
Create `/etc/nginx/sites-available/angadi`:
```nginx
server {
    server_name angadi.in www.angadi.in;

    location / {
        proxy_pass http://127.0.0.1:3001;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_cache_bypass $http_upgrade;
    }
}
```
Enable and issue free HTTPS:
```bash
sudo ln -s /etc/nginx/sites-available/angadi /etc/nginx/sites-enabled/
sudo nginx -t && sudo systemctl reload nginx
sudo certbot --nginx -d angadi.in -d www.angadi.in
```

## 4. Point Domain DNS (`angadi.in`)
In your registrar (or Cloudflare DNS for free CDN/DDoS protection):
- `A` record `@` → `<LIGHTSAIL_STATIC_IP>`
- `A` record `www` → `<LIGHTSAIL_STATIC_IP>`

## 5. Enable Auto-Deploy in GitHub Actions
In your GitHub repo → **Settings → Secrets and variables → Actions → New repository secret**:
- `LIGHTSAIL_HOST` — your Lightsail Static IP
- `LIGHTSAIL_USER` — `ubuntu`
- `LIGHTSAIL_SSH_KEY` — contents of your Lightsail `.pem` private key

Once saved, every `git push origin main` builds and reloads **angadi.in** automatically!
