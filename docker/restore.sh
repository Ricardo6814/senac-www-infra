#!/bin/sh
# Restaure somente em banco NOVO e sem clientes conectados.
set -eu
[ "$#" -eq 1 ] || { echo 'Uso: sh docker/restore.sh ARQUIVO.dump' >&2; exit 1; }
[ -f "$1" ] || { echo 'Arquivo não encontrado' >&2; exit 1; }
# Não executa DROP/CLEAN. Falha se o destino já possuir as tabelas.
docker compose exec -T postgres sh -c 'exec pg_restore --exit-on-error --single-transaction --no-owner --no-acl -U "$POSTGRES_USER" -d "$POSTGRES_DB"' < "$1"
