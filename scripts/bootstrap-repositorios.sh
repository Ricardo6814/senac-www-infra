#!/usr/bin/env bash
set -euo pipefail
ROOT="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")/.." && pwd)"
OWNER="${1:-Ricardo6814}"
command -v gh >/dev/null || { echo 'Instale GitHub CLI e rode gh auth login.' >&2; exit 1; }
command -v git >/dev/null || { echo 'Instale Git.' >&2; exit 1; }
for part in api backend frontend database mobile; do
  target="$ROOT/$part"
  if [ -e "$target" ]; then
    if [ ! -d "$target/.git" ]; then echo "$target existe mas não é um clone separado." >&2; exit 1; fi
    echo "Mantendo $part existente; sem sobrescrever alterações."
  else
    gh repo clone "$OWNER/senac-www-$part" "$target"
  fi
done
for required in api/package.json backend/package.json frontend/package.json database/prisma/schema.prisma mobile/package.json docker/api.Dockerfile; do
  test -f "$ROOT/$required" || { echo "Arquivo obrigatório ausente: $required" >&2; exit 1; }
done
echo 'Módulos prontos. Configure .env e execute o instalador.'
