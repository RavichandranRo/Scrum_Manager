# ScrumMan – Scrum Manager

Daily-status, Kanban, blocker tracking and standup tool for the Streetman teams.

```
Backend_Files/            Express + SQLite API (port 3001)
  server.js               the whole API
  test/                   node:test integration tests
  deploy/
    deploy-backend.sh     production deploy with backup, health check, rollback
    apache-scrum-https.conf  Apache vhost: HTTPS on :3000, serves dist, proxies /api
streetman-scrum/          React 19 + Vite + Tailwind v4 frontend
  .env.production         same-origin API paths used by `npm run build`
```

## Prerequisites

| Tool | Version | Why |
|---|---|---|
| Node.js | **20.19+ or 22.12+** for development and building the frontend | Vite (rolldown-vite) refuses older versions |
| Node.js | 16+ is enough to *run* the backend | production currently runs Node 16 |
| Python 3, make, g++ | any recent | only if `sqlite3` has no prebuilt binary for your platform |
| Apache httpd + mod_ssl + mod_proxy | 2.4 | production only |

## 1. Backend

```bash
cd Backend_Files
npm install
```

Create `Backend_Files/.env` (never commit it):

```ini
# Required for AI features (summaries, rewrites, task suggestions)
GROQ_API_KEY=

# Optional
GEMINI_API_KEY=          # Gemini is currently disabled in code
OPENROUTER_API_KEY=
MAIL_USER=               # SMTP account used for emailed reports
MAIL_PASS=

# Optional overrides (defaults shown)
PORT=3001
DB_FILE=./scrum_data.db
MAX_AUDIT_LOGS=5000
```

The server starts without `GROQ_API_KEY`; only AI endpoints fail until it is set.

```bash
npm start        # node server.js
npm run dev      # restarts on file changes
npm test         # integration tests on a temporary DB (needs Node 18+)
```

On first start the SQLite file is created and migrated automatically (tables,
`nextDayPlan` column, indexes). Check it is up:

```bash
curl http://localhost:3001/api/health     # {"ok":true,...}
```

### API summary

| Method | Path | Notes |
|---|---|---|
| GET | `/api/health` | liveness + feature detection used by the frontend |
| GET / POST | `/api/system-data` | shared app state; POST **merges** the keys sent |
| POST | `/api/audit-logs` | appends entries (deduped by id, capped at `MAX_AUDIT_LOGS`) |
| GET | `/api/daily-status?from=YYYY-MM-DD&to=YYYY-MM-DD` | statuses, newest first |
| POST | `/api/daily-status` | validated upsert per user and date |

## 2. Frontend

```bash
cd streetman-scrum
npm install
```

For local development, point the app at your backend in
`streetman-scrum/.env.local` (git-ignored):

```ini
VITE_API_URL=http://localhost:3001
VITE_API_URL_NEW_HIRES=http://localhost:3002
```

```bash
npm run dev       # http://localhost:5173
npm run lint
npm run build     # outputs dist/
npm run preview   # serve the built dist locally
```

`npm run build` uses `.env.production` (`VITE_API_URL=/`,
`VITE_API_URL_NEW_HIRES=/newhire-api`), so the built app calls the API on the
**same origin** it is served from. That is why production needs the Apache
proxy below; no rebuild is needed when the server's IP or hostname changes.

The new-hire variant of the app is served under `/Interns2026` and talks to a
second backend instance on port 3002 (`/newhire-api/`).

## 3. Production (Apache, HTTPS on port 3000)

Layout on the server:

```
/var/www/scrum-app/dist                 built frontend
/var/www/scrum-app/streetman-backend    backend (server.js, .env, scrum_data.db)
/var/www/scrum-newhire-backend          new-hire backend (port 3002)
```

### 3.1 Certificate

Self-signed for an IP address (replace the IP; use a real certificate if the
server has a DNS name):

```bash
IP=192.168.26.210
openssl req -x509 -nodes -newkey rsa:2048 -days 825 \
  -keyout /etc/pki/tls/private/scrum-app.key \
  -out /etc/pki/tls/certs/scrum-app.crt \
  -subj "/CN=$IP" -addext "subjectAltName=IP:$IP"
chmod 600 /etc/pki/tls/private/scrum-app.key
```

Browsers will warn once per user for a self-signed certificate. HTTPS matters
because clipboard actions (Nudge / Copy) only work on secure pages.

### 3.2 Apache vhost

```bash
dnf install -y httpd mod_ssl           # RHEL / Rocky
cp Backend_Files/deploy/apache-scrum-https.conf /etc/httpd/conf.d/scrum.conf
apachectl configtest && systemctl reload httpd
firewall-cmd --permanent --add-port=3000/tcp && firewall-cmd --reload
```

The vhost listens on `3000` with TLS, serves `dist`, proxies `/api/` to
`127.0.0.1:3001` and `/newhire-api/` to `127.0.0.1:3002`, sends plain-HTTP
requests to HTTPS, disables caching for `index.html` and caches `/assets/`
forever. With SELinux enforcing, also run `setsebool -P httpd_can_network_connect 1`.

### 3.3 Frontend deploy

```bash
cd streetman-scrum && npm ci && npm run build
scp -r dist/* root@SERVER:/var/www/scrum-app/dist/
ssh root@SERVER 'cd /var/www/scrum-app && chmod -R 755 dist'
```

Back up the old `dist` first if you may need to roll back.

### 3.4 Backend deploy

First install on a new server:

```bash
mkdir -p /var/www/scrum-app/streetman-backend
cp Backend_Files/server.js Backend_Files/package*.json /var/www/scrum-app/streetman-backend/
cd /var/www/scrum-app/streetman-backend
npm ci --omit=dev
# create .env as in section 1, then: chmod 600 .env
nohup node server.js >> server.log 2>&1 &
```

Updates to an existing server use the deploy script. Copy
`Backend_Files/server.js` and `Backend_Files/deploy/deploy-backend.sh` into one
folder on the server, then as root:

```bash
bash deploy-backend.sh --dry-run          # checks only, changes nothing
bash deploy-backend.sh                    # deploy
bash deploy-backend.sh --rollback /var/backups/scrumman/<stamp>
```

The script refuses to run if the live `server.js` is not the version it
expects (pass `--force` once you have checked the difference), backs up the
database with `sqlite3 .backup` to `/var/backups/scrumman/<stamp>/`, restarts
the process, checks `/api/health` and the status count, and rolls back on
failure. Overrides: `BACKEND_DIR`, `PORT`, `BACKUP_ROOT`, `LOG_FILE`,
`NEW_SERVER_JS`. If new npm packages were added, run `npm ci --omit=dev` in the
backend folder before deploying.

## Troubleshooting

| Symptom | Cause / fix |
|---|---|
| `npm run dev` says Node version unsupported | use Node 20.19+ / 22.12+ (e.g. `nvm use 22`) |
| `sqlite3` install fails | install Python 3, make and g++, then `npm rebuild sqlite3` |
| App shows the offline banner | backend not running, or the `/api/` proxy is missing; `curl https://SERVER:3000/api/health -k` |
| Nudge / copy buttons do nothing | page opened over plain HTTP; use the `https://` URL |
| 503 from `/api/` in Apache | backend down or SELinux blocking proxying (`httpd_can_network_connect`) |
| AI buttons fail | `GROQ_API_KEY` missing in backend `.env`; restart after setting |
| Changes not visible after deploy | hard-refresh; `index.html` is not cached, so a stale tab is the usual cause |
