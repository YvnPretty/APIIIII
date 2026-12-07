#!/bin/sh
set -eu
cd "$(dirname "$0")/.."
d="$(mktemp -d)"
puerto="$(python3 -c 'import socket;s=socket.socket();s.bind(("127.0.0.1",0));print(s.getsockname()[1]);s.close()')"
export DEMO_DB="$d/uso-prueba.json" DEMO_USUARIO=pruebas DEMO_CLAVE=Prueba-Mesa-2026
export PORT="$puerto"
sh server/arrancar.sh >"$d/server.log" 2>&1 &
pid=$!
trap 'kill "$pid" 2>/dev/null || true; rm -rf "$d"' EXIT INT TERM
python3 test/php-smoke.py
