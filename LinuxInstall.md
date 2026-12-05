# Linux Self-Hosting & Update Guide

Instructions for running **Game Night** on your Linux machine over your home network.

---

## 1. Prerequisites (One-Time)
Make sure **Git** and **Node.js (v20+ / v22+)** are installed on your Linux machine:

```bash
node -v
git --version
```

If you need `pm2` to keep the server running in the background and auto-start on reboot:

```bash
sudo npm install -g pm2
```

---

## 2. First-Time Installation

1. **Clone the repository:**
   ```bash
   git clone <your-github-repo-url>
   cd Game_Night
   ```

2. **Install dependencies:**
   ```bash
   npm install
   ```

3. **Optional environment overrides:**
   Copy the example env file if you want to customize `PORT` or `PUBLIC_HOST_URL`:
   ```bash
   cp apps/server/.env.example apps/server/.env
   ```

4. **Generate Prisma client, create SQLite database, seed prompts/trivia, and build:**
   ```bash
   npm run prod:setup
   ```

5. **Allow port 3001 through your firewall (if using `ufw`):**
   ```bash
   sudo ufw allow 3001/tcp
   ```

---

## 3. Running in Production

### Option A: Using `pm2` (Recommended)
Start the server in production mode (serves both the React app and Socket.IO on port `3001`):

```bash
NODE_ENV=production pm2 start apps/server/dist/index.js --name game-night --cwd "$(pwd)/apps/server"
```

Save the process list and enable auto-start on boot:
```bash
pm2 save
pm2 startup
```
*(Run the command that `pm2 startup` prints if prompted.)*

Useful `pm2` commands:
- `pm2 logs game-night` — View live server logs and LAN URLs.
- `pm2 restart game-night` — Restart after updates.
- `pm2 stop game-night` — Stop the server.

### Option B: Quick Foreground Test
```bash
cd apps/server
NODE_ENV=production node dist/index.js
```

Once running, open `http://<YOUR_LINUX_IP>:3001` on your TV/PC browser and scan the QR code from your phones!

---

## 4. Updating Later from GitHub

Whenever you push changes (new games, bug fixes, or new prompts/trivia) from your PC, run these commands on your Linux machine:

```bash
cd Game_Night
git pull
npm install
npm run prod:setup
pm2 restart game-night
```
