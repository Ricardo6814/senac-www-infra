#!/bin/sh
set -eu
umask 077
retention="${BACKUP_RETENTION_DAYS:-30}"
case "$retention" in ''|*[!0-9]*) echo 'Retenção inválida' >&2; exit 1;; esac
[ "$retention" -gt 0 ] || exit 1
backupdir="${BACKUP_DIRECTORY:-/backups}"
mkdir -p "$backupdir"
# O lock de arquivo também protege execuções CLI e é liberado pelo SO após falha/reinício.
exec 9>"$backupdir/.backup.lock"
flock -n 9 || { echo 'Backup já está em execução; tente novamente após concluir.' >&2; exit 1; }
file="$backupdir/senac-$(date +%Y%m%d-%H%M%S).dump"
trap 'rm -f "$file.tmp"' EXIT HUP INT TERM
pg_dump --format=custom --no-owner --no-acl --file="$file.tmp"
pg_restore --list "$file.tmp" >/dev/null
mv "$file.tmp" "$file"
# A retenção só é aplicada depois de um backup validado.
find "$backupdir" -maxdepth 1 -name 'senac-*.dump' -type f -mtime +"$retention" -delete
printf '%s Backup concluído: %s\n' "$(date -Iseconds)" "$file"
