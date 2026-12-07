#!/bin/bash
# Usage: graceful-start.sh <entrypoint> [args...]
# Runs the image's entrypoint and turns a SIGTERM into an RCON `stop` sent once RCON is up.
# mc-server-runner stops over RCON and falls back to the console, but RCON is down until the
# world has loaded and the console cannot reach the server under StartOS, so a stop during
# boot was never delivered and the server was killed without saving. This retries the RCON
# stop until the server accepts it; the server then saves and exits, and the runner with it.
# If RCON never answers within the grace, the runner gets the SIGTERM and its own
# STOP_DURATION, both inside the daemon's sigtermTimeout.
set -uo pipefail

grace=${GRACEFUL_STOP_GRACE:-100}

# A session of its own keeps a signal sent to this process group from reaching the runner.
setsid "$@" &
child=$!

stop_server() {
  echo "graceful-start: stop requested; sending stop over RCON once the server accepts it" >&2
  local deadline=$((SECONDS + grace))
  while kill -0 "$child" 2>/dev/null; do
    if rcon-cli stop >/dev/null 2>&1; then
      echo "graceful-start: stop accepted over RCON" >&2
      return
    fi
    if ((SECONDS >= deadline)); then
      echo "graceful-start: RCON did not answer within ${grace}s; signalling mc-server-runner" >&2
      kill -TERM "$child" 2>/dev/null
      return
    fi
    sleep 2
  done
}

trap stop_server TERM INT

# `wait` returns early when a trapped signal arrives; keep waiting until the child exits.
while true; do
  wait "$child"
  status=$?
  kill -0 "$child" 2>/dev/null || exit "$status"
done
