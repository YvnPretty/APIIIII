#!/bin/sh
set -eu
cd "$(dirname "$0")/.."
if [ "${1:-}" = demo ]; then
  export DEMO_USUARIO=operador-demo DEMO_CLAVE=MesaDemo-2026 MESA_LOCAL_DEMO=1
  export DEMO_DB="$PWD/data/demo.json"
  puerto="${MESA_DEMO_PORT:-3023}"
else
  puerto="${PORT:-3022}"
fi
export MESA_SESSION_SECRET="${MESA_SESSION_SECRET:-$(php -r 'echo bin2hex(random_bytes(32));')}"
exec php -S "127.0.0.1:$puerto" -t dist server/router.php
