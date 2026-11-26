#!/usr/bin/env bash
# Aceita invocação por sh sem executar opções exclusivas do Bash nesse shell.
[ -n "${BASH_VERSION:-}" ] || exec bash "$0" "$@"
set -euo pipefail
if ! command -v python3 >/dev/null 2>&1; then
  printf '%s\n' 'Instale Python 3.9+ e tente novamente. Ubuntu/Debian: sudo apt install python3' >&2
  exit 1
fi
exec python3 "$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")" && pwd)/install-linux.py" "$@"
