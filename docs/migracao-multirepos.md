# Migração do SENAC WWW para seis repositórios

Concluída a cópia do snapshot de código da branch `main` do repositório `Ricardo6814/senac-www` para:

- `senac-www-api` ← `api/`
- `senac-www-back` ← `backend/`
- `senac-www-front` ← `frontend/`
- `senac-www-database` ← `database/`
- `senac-www-mobile` ← `mobile/` (Expo/React Native, incluindo ícone e lockfile)
- `senac-www-infra` ← Docker, scripts, raiz de integração, documentação textual e testes

O repositório de origem permanece inalterado. Os arquivos foram copiados como snapshots com novos commits; o histórico antigo de cada pasta permanece disponível no repositório de origem, não foi transplantado para o destino.

## Preparação dos módulos

No Windows:

```powershell
gh repo clone Ricardo6814/senac-www-infra
cd senac-www-infra
powershell -ExecutionPolicy Bypass -File .\scripts\bootstrap-repositorios.ps1
```

No Linux:

```bash
gh repo clone Ricardo6814/senac-www-infra
cd senac-www-infra
bash scripts/bootstrap-repositorios.sh
```

O bootstrap monta as pastas `api/`, `backend/`, `frontend/` e `database/` como clones Git independentes. O código mobile foi copiado para `senac-www-mobile`, incluindo o ícone original e o lockfile. Os artefatos binários de evidência permanecem somente no repositório original.

## Dependências e validação

A API importa `@senac/backend` e caminhos de `../backend`; o build utiliza workspaces npm, `package-lock.json`, Prisma e Docker no repositório `infra`. Separação de repositórios não equivale a independência de runtime.

Após clonar, execute `npm ci`, `npm run db:generate`, `npm run build` e `docker compose config --quiet` em ambiente Node.js e Docker adequados. Estes testes devem ser realizados antes da implantação em produção.

Backups de dados PostgreSQL não são migrados copiando código. Preserve o `.env`, os volumes e o nome de projeto Compose `senac-www`. Não execute `docker compose down -v` para atualizar.
