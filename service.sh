#!/usr/bin/env bash
# 家庭学习计划 — 原型预览服务
# 用法: ./service.sh start|stop|status|restart|open|url

set -euo pipefail

ROOT="$(cd "$(dirname "$0")" && pwd)"
PORT="${LEARNING_PROTO_PORT:-62597}"
HOST="${LEARNING_PROTO_HOST:-127.0.0.1}"
PID_FILE="$ROOT/.server.pid"
LOG_FILE="$ROOT/.server.log"
URL="http://${HOST}:${PORT}/index.html"

is_running() {
  if [[ ! -f "$PID_FILE" ]]; then
    return 1
  fi
  local pid
  pid="$(cat "$PID_FILE" 2>/dev/null || true)"
  if [[ -z "${pid:-}" ]]; then
    return 1
  fi
  if kill -0 "$pid" 2>/dev/null; then
    return 0
  fi
  return 1
}

pid_on_port() {
  lsof -nP -iTCP:"$PORT" -sTCP:LISTEN 2>/dev/null | awk 'NR==2 {print $2}'
}

cmd_start() {
  if is_running; then
    echo "already running  pid=$(cat "$PID_FILE")  $URL"
    return 0
  fi

  local existing
  existing="$(pid_on_port || true)"
  if [[ -n "${existing:-}" ]]; then
    echo "port $PORT already in use by pid=$existing"
    echo "stop it first, or: LEARNING_PROTO_PORT=62598 $0 start"
    return 1
  fi

  cd "$ROOT"
  nohup python3 -m http.server "$PORT" --bind "$HOST" >"$LOG_FILE" 2>&1 &
  local pid=$!
  echo "$pid" >"$PID_FILE"
  sleep 0.3

  if ! kill -0 "$pid" 2>/dev/null; then
    echo "failed to start — see $LOG_FILE"
    rm -f "$PID_FILE"
    return 1
  fi

  echo "started  pid=$pid  $URL"
}

cmd_stop() {
  local stopped=0

  if [[ -f "$PID_FILE" ]]; then
    local pid
    pid="$(cat "$PID_FILE" 2>/dev/null || true)"
    if [[ -n "${pid:-}" ]] && kill -0 "$pid" 2>/dev/null; then
      kill "$pid" 2>/dev/null || true
      sleep 0.2
      if kill -0 "$pid" 2>/dev/null; then
        kill -9 "$pid" 2>/dev/null || true
      fi
      echo "stopped pid=$pid"
      stopped=1
    fi
    rm -f "$PID_FILE"
  fi

  local port_pid
  port_pid="$(pid_on_port || true)"
  if [[ -n "${port_pid:-}" ]]; then
    kill "$port_pid" 2>/dev/null || true
    sleep 0.2
    if kill -0 "$port_pid" 2>/dev/null; then
      kill -9 "$port_pid" 2>/dev/null || true
    fi
    echo "freed port $PORT (pid=$port_pid)"
    stopped=1
  fi

  if [[ "$stopped" -eq 0 ]]; then
    echo "not running"
  fi
}

cmd_status() {
  if is_running; then
    local pid
    pid="$(cat "$PID_FILE")"
    local code
    code="$(curl -s -o /dev/null -w '%{http_code}' --max-time 2 "$URL" 2>/dev/null || echo 000)"
    echo "running  pid=$pid  http=$code  $URL"
    return 0
  fi

  local port_pid
  port_pid="$(pid_on_port || true)"
  if [[ -n "${port_pid:-}" ]]; then
    echo "port $PORT busy (pid=$port_pid) but pid file missing — try: $0 stop && $0 start"
    return 1
  fi

  echo "stopped  $URL"
  return 1
}

cmd_open() {
  if ! is_running; then
    cmd_start
  fi
  if command -v open >/dev/null 2>&1; then
    open "$URL"
  elif command -v xdg-open >/dev/null 2>&1; then
    xdg-open "$URL"
  else
    echo "$URL"
  fi
}

cmd_url() {
  echo "$URL"
}

usage() {
  cat <<EOF
家庭学习计划 · 原型预览服务

用法:
  $0 start      启动
  $0 stop       停止
  $0 status     查询状态
  $0 restart    重启
  $0 open       启动并打开浏览器
  $0 url        打印预览地址

环境变量:
  LEARNING_PROTO_PORT   端口，默认 62597
  LEARNING_PROTO_HOST   绑定地址，默认 127.0.0.1
EOF
}

main() {
  local action="${1:-}"
  case "$action" in
    start) cmd_start ;;
    stop) cmd_stop ;;
    status) cmd_status ;;
    restart) cmd_stop; cmd_start ;;
    open) cmd_open ;;
    url) cmd_url ;;
    -h|--help|help|"") usage ;;
    *)
      echo "unknown command: $action"
      usage
      return 1
      ;;
  esac
}

main "$@"
