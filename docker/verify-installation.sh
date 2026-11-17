#!/bin/sh
# Executar na pasta do projeto, inclusive depois do reboot real.
# Argumentos opcionais são repassados ao Compose (-p, --env-file, -f...).
set -eu
: "${APP_ORIGIN:?Exporte APP_ORIGIN com a origem usada pelos clientes}"
case "$APP_ORIGIN" in http://*|https://*) ;; *) echo 'APP_ORIGIN inválida' >&2; exit 1;; esac
for service in postgres api frontend backup; do
  id="$(docker compose "$@" ps -q "$service")"
  [ -n "$id" ] || { echo "Serviço ausente: $service" >&2; exit 1; }
  status="$(docker inspect --format '{{if .State.Health}}{{.State.Health.Status}}{{else}}{{.State.Status}}{{end}}' "$id")"
  [ "$status" = healthy ] || { echo "Serviço não saudável: $service ($status)" >&2; exit 1; }
  if [ "$service" != frontend ]; then
    ports="$(docker inspect --format '{{range .NetworkSettings.Ports}}{{if .}}{{json .}}{{end}}{{end}}' "$id")"
    [ -z "$ports" ] || { echo "Porta interna publicada indevidamente: $service" >&2; exit 1; }
  fi
  printf '%s: saudável\n' "$service"
done
# HTTPS mantém a verificação da cadeia e do hostname. Para CA interna:
# export CURL_CA_BUNDLE=/caminho/ca-da-unidade.pem
curl --fail --silent --show-error --max-time 15 "$APP_ORIGIN/api/v1/health/ready"
printf '\nVerificação concluída: quatro serviços saudáveis, banco acessível e portas internas fechadas.\n'
