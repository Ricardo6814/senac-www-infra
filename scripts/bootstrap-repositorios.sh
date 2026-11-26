#!/usr/bin/env bash
# Aceita invocação por sh sem executar opções exclusivas do Bash nesse shell.
[ -n "${BASH_VERSION:-}" ] || exec bash "$0" "$@"
set -euo pipefail
ROOT="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")/.." && pwd)"
OWNER="${1:-Ricardo6814}"
command -v gh >/dev/null || { echo 'Instale GitHub CLI e rode gh auth login.' >&2; exit 1; }
command -v git >/dev/null || { echo 'Instale Git.' >&2; exit 1; }
for mapping in 'api:senac-www-api' 'backend:senac-www-back' 'frontend:senac-www-front' 'database:senac-www-database' 'mobile:senac-www-mobile'; do
  part="${mapping%%:*}"
  repository="${mapping#*:}"
  target="$ROOT/$part"
  if [ -e "$target" ]; then
    if [ ! -d "$target/.git" ]; then echo "$target existe mas nao e um clone Git independente." >&2; exit 1; fi
    echo "Mantendo $part existente; nenhuma alteracao sobrescrita."
  else
    gh repo clone "$OWNER/$repository" "$target"
    if [ -f "$ROOT/integration-manifest.json" ]; then
      revision="$(python3 -c 'import json,sys; print(json.load(open(sys.argv[1]))["modules"][sys.argv[2]]["revision"])' "$ROOT/integration-manifest.json" "$part")"
      git -C "$target" fetch origin "$revision"
      git -C "$target" checkout --detach "$revision"
    fi
  fi
done
for required in api/package.json backend/package.json frontend/package.json database/prisma/schema.prisma mobile/package.json docker/api.Dockerfile; do
  test -f "$ROOT/$required" || { echo "Arquivo obrigatorio ausente: $required" >&2; exit 1; }
done
echo 'Componentes preparados. Configure .env e execute o instalador.'
