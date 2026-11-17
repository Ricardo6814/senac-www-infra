# SENAC WWW: migração para seis repositórios privados

O projeto é dividido em:
- `senac-www-api`: código de `api/` (Express, HTTP, validação, Swagger)
- `senac-www-backend`: código de `backend/` (serviços e domínio)
- `senac-www-frontend`: código de `frontend/` (React/Vite)
- `senac-www-database`: código de `database/` (Prisma e migrações)
- `senac-www-mobile`: código de `mobile/` (Expo/React Native)
- `senac-www-docker`: infraestrutura Docker, npm workspaces, instalações, documentação e testes.

## Criar os seis repositórios

Instale Git, GitHub CLI (`gh`) e Python 3.9+. Autentique com `gh auth login`. Clone o repositório original na branch `migration/seis-repositorios` e execute:

```bash
python3 scripts/separar-repositorios.py --owner Ricardo6814
```

No Windows, substitua `python3` por `py -3`. Os nomes precisam estar disponíveis; a operação cria seis repositórios **privados**, extrai o histórico individual de cinco pastas com `git subtree split` e cria um snapshot separado da infraestrutura. O original não é apagado nem alterado. Uma execução interrompida pode ser inspecionada e retomada com `--resume`, sem sobrescrever branches `main` existentes.

## Executar o sistema depois da separação

A pasta clonada de `senac-www-docker` é a raiz de integração para todos os repositórios.

Linux/Git Bash:
```bash
gh repo clone Ricardo6814/senac-www-docker
cd senac-www-docker
bash scripts/bootstrap-repositorios.sh
bash scripts/install.sh
```

Windows/PowerShell:
```powershell
gh repo clone Ricardo6814/senac-www-docker
cd senac-www-docker
powershell -ExecutionPolicy Bypass -File .\scripts\bootstrap-repositorios.ps1
.\instalar-windows.cmd
```

O bootstrap clona `api/`, `backend/`, `frontend/`, `database/` e `mobile/` como repositórios Git independentes. Não atualiza clones existentes automaticamente. Não execute `docker compose down -v` em instalação com dados reais.

## Dependências e limites

A API depende de `@senac/backend` e o TypeScript da API importa fontes de `../backend`. `package-lock.json`, `package.json` e o `tsconfig.json` raiz ficam no repositório Docker. O build continuará integrado no contexto Docker/Compose até que esses contratos sejam desacoplados, sem impedir commits separados por módulo. Ao alterar dependências, atualize o lockfile da infraestrutura com todos os módulos clonados e valide com `npm ci`, `npm run db:generate`, `npm run build` e `docker compose config --quiet`.

**Dados PostgreSQL:** separar o código `database/` não exporta registros que estejam em volumes locais. Faça backup verificado antes de mudar a implantação. Preserve o `.env` e a identidade do projeto Compose `senac-www`; mantenha os repositórios privados e evite versionar credenciais, dumps e certificados.
