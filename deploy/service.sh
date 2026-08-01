#!/usr/bin/env bash
# Family Learning service: install | start | stop | restart | status
set -euo pipefail

DEPLOY_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
ROOT="$(cd "${DEPLOY_DIR}/.." && pwd)"
VENV="${ROOT}/.venv"
PID_FILE="${ROOT}/.server.pid"
LOG_FILE="${ROOT}/.server.log"
CONFIG="${ROOT}/config.yaml"

usage() {
  cat <<'EOF'
Usage: ./service.sh <action>

Actions:
  install   Create .venv and pip install -e .
  start     Start server in background
  stop      Stop server
  restart   Restart server
  status    Show pid and service URL
EOF
}

get_server_host() {
  if [[ -f "${CONFIG}" ]]; then
    python3 - "${CONFIG}" <<'PY'
import re, sys
from pathlib import Path
host = "127.0.0.1"
for line in Path(sys.argv[1]).read_text(encoding="utf-8").splitlines():
    m = re.match(r"\s*host:\s*(\S+)", line)
    if m:
        host = m.group(1)
print(host)
PY
  else
    echo "127.0.0.1"
  fi
}

get_server_port() {
  if [[ -f "${CONFIG}" ]]; then
    python3 - "${CONFIG}" <<'PY'
import re, sys
from pathlib import Path
port = 18028
for line in Path(sys.argv[1]).read_text(encoding="utf-8").splitlines():
    m = re.match(r"\s*port:\s*(\d+)", line)
    if m:
        port = int(m.group(1))
print(port)
PY
  else
    echo "18028"
  fi
}

service_url() {
  local host port
  host="$(get_server_host)"
  port="$(get_server_port)"
  echo "http://${host}:${port}/"
}

is_running() {
  if [[ ! -f "${PID_FILE}" ]]; then
    return 1
  fi
  local pid
  pid="$(cat "${PID_FILE}")"
  [[ -n "${pid}" ]] && kill -0 "${pid}" 2>/dev/null
}

do_install() {
  cd "${ROOT}"
  if [[ ! -d "${VENV}" ]]; then
    echo "Creating venv at ${VENV}..."
    python3 -m venv "${VENV}"
  fi
  echo "Installing family-learning (editable)..."
  "${VENV}/bin/pip" install -e "${ROOT}"
  echo "Install complete."
}

do_start() {
  cd "${ROOT}"
  if is_running; then
    echo "Already running (pid $(cat "${PID_FILE}"))"
    return 0
  fi
  rm -f "${PID_FILE}"
  local runner=""
  if [[ -x "${VENV}/bin/family-learning" ]]; then
    runner="${VENV}/bin/family-learning"
  elif [[ -x "${VENV}/bin/uvicorn" ]]; then
    local host port
    host="$(get_server_host)"
    port="$(get_server_port)"
    runner="${VENV}/bin/uvicorn app.main:app --host ${host} --port ${port}"
  else
    echo "ERROR: Run ./service.sh install first." >&2
    exit 1
  fi
  echo "Starting family-learning → $(service_url)"
  # shellcheck disable=SC2086
  nohup ${runner} >> "${LOG_FILE}" 2>&1 &
  echo $! > "${PID_FILE}"
  sleep 0.5
  if is_running; then
    echo "Started (pid $(cat "${PID_FILE}")). Log: ${LOG_FILE}"
  else
    echo "ERROR: failed to start. See ${LOG_FILE}" >&2
    rm -f "${PID_FILE}"
    exit 1
  fi
}

do_stop() {
  if ! is_running; then
    echo "Not running"
    rm -f "${PID_FILE}"
    return 0
  fi
  local pid
  pid="$(cat "${PID_FILE}")"
  echo "Stopping pid ${pid}..."
  kill "${pid}" 2>/dev/null || true
  local i
  for i in $(seq 1 20); do
    kill -0 "${pid}" 2>/dev/null || break
    sleep 0.25
  done
  if kill -0 "${pid}" 2>/dev/null; then
    kill -9 "${pid}" 2>/dev/null || true
  fi
  rm -f "${PID_FILE}"
  echo "Stopped"
}

do_restart() {
  do_stop
  do_start
}

do_status() {
  local url
  url="$(service_url)"
  if is_running; then
    echo "running  pid=$(cat "${PID_FILE}")  url=${url}"
  else
    echo "stopped  url=${url}"
    rm -f "${PID_FILE}" 2>/dev/null || true
  fi
}

if [[ $# -lt 1 ]]; then
  usage >&2
  exit 1
fi

case "$1" in
  install) do_install ;;
  start) do_start ;;
  stop) do_stop ;;
  restart) do_restart ;;
  status) do_status ;;
  -h | --help | help)
    usage
    ;;
  *)
    echo "Unknown action: $1" >&2
    usage >&2
    exit 1
    ;;
esac
