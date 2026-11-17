> v1.0.0: a administração possui [painel de backups e teste isolado de recuperação](improvements.md). O serviço interno agora usa agente Python e lock de arquivo; o procedimento manual abaixo continua disponível.

# Backup e recuperação
Backup usa pg_dump custom, valida listagem, renomeia atomicamente e aplica retenção somente após sucesso. Executa ao iniciar e a cada 24 horas. BACKUP_RETENTION_DAYS deve ser inteiro positivo. Logs registram falhas; próximas tentativas continuam.

BACKUP_DIR deve apontar para disco separado, protegido pela TI. Umask 077 restringe arquivos. Criptografia em repouso e mídia externa são responsabilidade da implantação. Não incluir dumps ou .env em arquivos de código.

## Manual
```sh
docker compose exec backup sh /usr/local/bin/senac-backup
docker compose logs --tail=30 backup
```
O arquivo fica em BACKUP_DIR no host. Copiar também para outra mídia aprovada.

## Recuperação
Restaurar primeiro em projeto/volume NOVO isolado. Não executar migrations antes: dump já contém schema e _prisma_migrations. Preservar original até validar destino.

```sh
# Em outra cópia do projeto:
docker compose -p senac-recuperacao up -d postgres
docker compose -p senac-recuperacao exec -T postgres sh -c 'exec pg_restore --exit-on-error --single-transaction --no-owner --no-acl -U "$POSTGRES_USER" -d "$POSTGRES_DB"' < /caminho/backup.dump
```
Para projeto padrão: sh docker/restore.sh arquivo.dump. Script não usa DROP ou --clean; destino não vazio falha em transação única. Certificar projeto correto.

Comparar contagens, consultar histórico, conferir migrations e testar aplicação recuperada. Só então programar troca com TI. Ensaiar mensalmente em destino descartável, registrar responsável/arquivo/data/resultado. pg_restore --list sozinho não prova recuperação.

## Ensaio executado

A [validação operacional](operational-validation.md) restaurou o dump em banco novo e comparou contagens e checksums das 21 tabelas, incluindo migrations. Reinício preservou ambos os bancos; falha de dump preservou backups anteriores e removeu temporários. Isso valida o procedimento em ambiente fictício; manter o ensaio periódico no equipamento final.

A nova imagem de backup contém somente cliente PostgreSQL 17, tzdata e ferramentas de TLS, com healthcheck que exige dump dos últimos dois dias. A rodada completa restaurou o backup do Compose e preservou seus checksums após reiniciar/recriar serviços. Ver [evidências](full-compose-validation.md).
