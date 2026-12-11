#!/usr/bin/env bash
# Deploy a new ScrumMan backend server.js on the server, with backup, health
# check and automatic rollback.
#
# Run ON THE SERVER as root, from the folder holding this script and the new
# server.js:
#
#   sudo bash deploy-backend.sh --dry-run    # checks only, changes nothing
#   sudo bash deploy-backend.sh              # deploy
#   sudo bash deploy-backend.sh --rollback /var/backups/scrumman/<stamp>
#
# What it does:
#   1. Checks the live server.js is the version this release was built against
#      (refuses if someone changed it since, unless --force).
#   2. Backs up scrum_data.db (consistent sqlite3 .backup), server.js and
#      package.json to /var/backups/scrumman/<timestamp>/.
#   3. Installs the new server.js, stops the running node process on the port
#      and starts the new one the same way (as root, from the backend folder,
#      appending to the same log file).
#   4. Checks /api/health and /api/daily-status. If either fails, it puts the
#      old server.js back and restarts it.
#
# The database is never restored automatically: the new server only adds a
# column and two indexes, which the old server.js also runs fine with, and
# restoring would discard statuses saved since the backup.
#
# Environment overrides: BACKEND_DIR, PORT, BACKUP_ROOT, LOG_FILE.

set -euo pipefail

BACKEND_DIR="${BACKEND_DIR:-/var/www/scrum-app/streetman-backend}"
PORT="${PORT:-3001}"
BACKUP_ROOT="${BACKUP_ROOT:-/var/backups/scrumman}"
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
NEW_SERVER_JS="${NEW_SERVER_JS:-$SCRIPT_DIR/server.js}"

# sha256 of the server.js this release replaces (repo commit 07c5c4d, which
# matched production on 2026-12-03).
EXPECTED_OLD_SHA="5776cd838610db20c54b965dd45b060a79218098b18da404f799f234bc9b24d9"

DRY_RUN=0
FORCE=0
ROLLBACK_DIR=""

log()  { printf '\033[1;34m[deploy]\033[0m %s\n' "$*"; }
ok()   { printf '\033[1;32m[  ok  ]\033[0m %s\n' "$*"; }
warn() { printf '\033[1;33m[ warn ]\033[0m %s\n' "$*"; }
die()  { printf '\033[1;31m[ fail ]\033[0m %s\n' "$*" >&2; exit 1; }

usage() { sed -n '2,30p' "$0" | sed 's/^# \{0,1\}//'; exit "${1:-0}"; }

while [[ $# -gt 0 ]]; do
  case "$1" in
    --dry-run)  DRY_RUN=1 ;;
    --force)    FORCE=1 ;;
    --rollback) ROLLBACK_DIR="${2:-}"; [[ -n "$ROLLBACK_DIR" ]] || die "--rollback needs a backup folder"; shift ;;
    -h|--help)  usage 0 ;;
    *)          warn "Unknown option: $1"; usage 1 ;;
  esac
  shift
done

# --- helpers ---------------------------------------------------------------

# PID of the process listening on $PORT, or empty.
listener_pid() {
  ss -ltnpH "sport = :$PORT" 2>/dev/null | grep -o 'pid=[0-9]*' | head -1 | cut -d= -f2 || true
}

stop_backend() {
  local pid
  pid="$(listener_pid)"
  [[ -z "$pid" ]] && { log "Nothing listening on port $PORT."; return 0; }

  local cwd
  cwd="$(readlink "/proc/$pid/cwd" 2>/dev/null || true)"
  [[ "$cwd" == "$BACKEND_DIR" ]] || die "PID $pid on port $PORT runs from '$cwd', not $BACKEND_DIR. Not stopping it."

  log "Stopping node PID $pid ..."
  kill -TERM "$pid"
  for _ in $(seq 1 20); do
    kill -0 "$pid" 2>/dev/null || { ok "Stopped PID $pid."; return 0; }
    sleep 0.5
  done
  warn "PID $pid ignored SIGTERM; sending SIGKILL."
  kill -KILL "$pid" 2>/dev/null || true
  sleep 1
}

start_backend() {
  log "Starting backend (log: $LOG_FILE) ..."
  # setsid + nohup: keeps running after this shell / ssh session ends.
  # Started from BACKEND_DIR so dotenv finds .env and the DB path is unchanged.
  # The background subshell execs into node, so no extra shell stays behind
  # holding this script's stdout open (which would hang `... | tee`).
  ( cd "$BACKEND_DIR" && exec setsid nohup node server.js ) >>"$LOG_FILE" 2>&1 </dev/null &
  disown
}

# Waits for the API on $PORT. $1 = require /api/health (1) or only daily-status (0).
wait_healthy() {
  local need_health="$1"
  for _ in $(seq 1 30); do
    if curl -fsS -m 3 "http://127.0.0.1:$PORT/api/daily-status" -o /dev/null 2>/dev/null; then
      if [[ "$need_health" == 1 ]]; then
        curl -fsS -m 3 "http://127.0.0.1:$PORT/api/health" >/dev/null 2>&1 && return 0
      else
        return 0
      fi
    fi
    sleep 1
  done
  return 1
}

restore_and_restart() {
  local dir="$1"
  [[ -f "$dir/server.js" ]] || die "No server.js in $dir"
  warn "Restoring server.js from $dir ..."
  install -m 755 "$dir/server.js" "$BACKEND_DIR/server.js"
  stop_backend
  start_backend
  if wait_healthy 0; then
    ok "Previous version is running again on port $PORT."
  else
    die "Previous version did not come up either. Check $LOG_FILE"
  fi
}

# --- preflight -------------------------------------------------------------

[[ $EUID -eq 0 || "${DEPLOY_ALLOW_NON_ROOT:-0}" == 1 ]] || die "Run as root (sudo bash $0)."
for cmd in node ss curl setsid sha256sum; do
  command -v "$cmd" >/dev/null || die "Missing command: $cmd"
done
[[ -d "$BACKEND_DIR" ]] || die "Backend folder not found: $BACKEND_DIR"
[[ -f "$BACKEND_DIR/server.js" ]] || die "No server.js in $BACKEND_DIR"
[[ -f "$BACKEND_DIR/scrum_data.db" ]] || die "No scrum_data.db in $BACKEND_DIR"

# Reuse the running process's log file if it has one, so logs stay in one place.
RUNNING_PID="$(listener_pid)"
if [[ -z "${LOG_FILE:-}" ]]; then
  CURRENT_OUT="$( [[ -n "$RUNNING_PID" ]] && readlink "/proc/$RUNNING_PID/fd/1" 2>/dev/null || true)"
  if [[ "$CURRENT_OUT" == /* && -f "$CURRENT_OUT" ]]; then
    LOG_FILE="$CURRENT_OUT"
  else
    LOG_FILE="$BACKEND_DIR/server.log"
  fi
fi

# --- rollback mode -----------------------------------------------------------

if [[ -n "$ROLLBACK_DIR" ]]; then
  [[ -d "$ROLLBACK_DIR" ]] || die "Backup folder not found: $ROLLBACK_DIR"
  [[ $DRY_RUN == 1 ]] && { log "Dry run: would restore $ROLLBACK_DIR/server.js and restart."; exit 0; }
  restore_and_restart "$ROLLBACK_DIR"
  warn "The database was not touched. To also restore it, stop the server and copy $ROLLBACK_DIR/scrum_data.db back (statuses saved since then are lost)."
  exit 0
fi

# --- deploy ------------------------------------------------------------------

[[ -f "$NEW_SERVER_JS" ]] || die "New server.js not found at $NEW_SERVER_JS (put it next to this script or set NEW_SERVER_JS)."

log "Backend folder : $BACKEND_DIR"
log "Port           : $PORT (running PID: ${RUNNING_PID:-none})"
log "Log file       : $LOG_FILE"
log "Node           : $(node -v)"

# The new server.js must at least parse on this Node version.
node -e 'new Function("require","module","__dirname",require("fs").readFileSync(process.argv[1],"utf8"))' "$NEW_SERVER_JS" \
  || die "New server.js does not parse on $(node -v)."
ok "New server.js parses on $(node -v)."

# It needs no packages beyond what the old one used.
missing="$(cd "$BACKEND_DIR" && node -e '
  const src = require("fs").readFileSync(process.argv[1], "utf8");
  const mods = [...src.matchAll(/require\(["\x27]([^"\x27./][^"\x27]*)["\x27]\)/g)].map(m => m[1]);
  const builtin = new Set(require("module").builtinModules);
  console.log([...new Set(mods)].filter(m => !builtin.has(m) && !(() => { try { require.resolve(m); return true; } catch { return false; } })()).join(" "));
' "$NEW_SERVER_JS")"
[[ -z "$missing" ]] || die "Packages missing in $BACKEND_DIR/node_modules: $missing"
ok "All required packages are installed."

CURRENT_SHA="$(sha256sum "$BACKEND_DIR/server.js" | cut -d' ' -f1)"
NEW_SHA="$(sha256sum "$NEW_SERVER_JS" | cut -d' ' -f1)"
if [[ "$CURRENT_SHA" == "$NEW_SHA" ]]; then
  ok "This server.js is already deployed. Nothing to do."
  exit 0
fi
if [[ "$CURRENT_SHA" != "$EXPECTED_OLD_SHA" ]]; then
  if [[ $FORCE == 1 ]]; then
    warn "Live server.js was changed since this release was prepared; continuing because of --force."
  else
    die "Live server.js is not the expected version (sha256 $CURRENT_SHA). Someone may have hotfixed it; compare before deploying, or rerun with --force."
  fi
else
  ok "Live server.js is the expected version."
fi

if [[ $DRY_RUN == 1 ]]; then
  ok "Dry run passed. Rerun without --dry-run to deploy."
  exit 0
fi

STAMP="$(date +%Y%m%d-%H%M%S)"
BACKUP_DIR="$BACKUP_ROOT/$STAMP"
mkdir -p "$BACKUP_DIR"
chmod 700 "$BACKUP_ROOT" "$BACKUP_DIR"

log "Backing up to $BACKUP_DIR ..."
cp -p "$BACKEND_DIR/server.js" "$BACKEND_DIR/package.json" "$BACKUP_DIR/"
if command -v sqlite3 >/dev/null; then
  # .backup gives a consistent copy even while the server is writing.
  sqlite3 "$BACKEND_DIR/scrum_data.db" ".backup '$BACKUP_DIR/scrum_data.db'"
  [[ "$(sqlite3 "$BACKUP_DIR/scrum_data.db" 'PRAGMA integrity_check;')" == "ok" ]] || die "DB backup failed integrity check."
else
  cp -p "$BACKEND_DIR/scrum_data.db" "$BACKUP_DIR/"
fi
ROWS_BEFORE="$(curl -fsS -m 5 "http://127.0.0.1:$PORT/api/daily-status" 2>/dev/null | node -e 'let s="";process.stdin.on("data",d=>s+=d).on("end",()=>{try{console.log(JSON.parse(s).length)}catch{console.log("")}})' || true)"
ok "Backup done ($(du -sh "$BACKUP_DIR" | cut -f1)). Statuses before: ${ROWS_BEFORE:-unknown}."

log "Installing new server.js ..."
install -m 755 "$NEW_SERVER_JS" "$BACKEND_DIR/server.js"

stop_backend
start_backend

if ! wait_healthy 1; then
  warn "New backend did not pass the health check. Last log lines:"
  tail -n 20 "$LOG_FILE" >&2 || true
  restore_and_restart "$BACKUP_DIR"
  die "Deploy rolled back. Backup kept at $BACKUP_DIR."
fi

ROWS_AFTER="$(curl -fsS -m 5 "http://127.0.0.1:$PORT/api/daily-status" 2>/dev/null | node -e 'let s="";process.stdin.on("data",d=>s+=d).on("end",()=>{try{console.log(JSON.parse(s).length)}catch{console.log("")}})' || true)"
if [[ -z "$ROWS_AFTER" || ( -n "$ROWS_BEFORE" && "$ROWS_AFTER" -lt "$ROWS_BEFORE" ) ]]; then
  warn "Status count is '${ROWS_AFTER:-unreadable}' (before: ${ROWS_BEFORE:-unknown}). Rolling back."
  restore_and_restart "$BACKUP_DIR"
  die "Deploy rolled back. Backup kept at $BACKUP_DIR."
fi

ok "New backend is healthy on port $PORT (PID $(listener_pid)), $ROWS_AFTER statuses."
ok "Backup: $BACKUP_DIR"
log "To undo: sudo bash $0 --rollback $BACKUP_DIR"
