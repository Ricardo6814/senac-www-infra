# Separação dos módulos — SENAC WWW

Este projeto utiliza um **monorepo com módulos independentes**, e não três servidores diferentes. A organização existente foi mantida para preservar os imports, a compilação, os scripts de instalação e os dados já persistidos.

## Estrutura

```text
senac-www/
├── frontend/                # React, Vite, páginas e componentes da interface web
├── api/                     # Servidor Express: endpoints, autenticação HTTP, validações e Swagger
├── backend/                 # Regras acadêmicas, autorização de domínio, serviços e persistência
├── database/
│   ├── prisma/              # Schema, migrações e seed do PostgreSQL
│   └── backups/             # Diretório local de backups (não versionar dumps)
├── mobile/                  # Aplicativo Expo/React Native, com dependências próprias
├── docker/                  # Dockerfiles, proxy Nginx e rotinas de backup
├── scripts/                 # Instaladores e rotinas de preparação Windows/Linux
├── tests/                   # Testes de unidade, integração, instalação e navegador
├── docs/                    # Manuais, arquitetura e evidências
├── docker-compose.yml       # Orquestração local
├── docker-compose.https.yml # Sobreposição opcional para HTTPS
├── docker-compose.push.yml  # Sobreposição opcional para push
└── package.json             # Scripts e workspaces npm de frontend/api/backend
```

## Responsabilidades

| Módulo | Faz | Não deve fazer |
| --- | --- | --- |
| `frontend/` | Interface, formulários, calendário e downloads | Conectar diretamente ao banco ou guardar segredos |
| `api/` | Receber HTTP, validar entrada, aplicar middlewares e encaminhar aos serviços | Duplicar as regras de negócio |
| `backend/` | Regras de horário, disponibilidade, conflitos, relatórios, autenticação de domínio e Prisma | Publicar portas HTTP |
| `database/` | Evolução do schema, migrações, seed e backups | Expor PostgreSQL diretamente à LAN |
| `mobile/` | Interface do aplicativo, integração com API e notificações | Acessar PostgreSQL diretamente |
| `docker/` | Empacotamento, Nginx, isolamento de rede e backup | Conter regras acadêmicas |

## Fluxo de dados

```text
Navegador na LAN -> frontend (Nginx :3000) -> /api -> api (Express :4000)
                                                     |
                                                     v
                                             backend (serviços)
                                                     |
                                                     v
                                          database (Prisma/PostgreSQL)

Aplicativo mobile -> API HTTP (conforme origem e conectividade configuradas)
```

A API e o PostgreSQL **não** são portas públicas do Compose principal; a porta publicada é a do frontend. Nginx faz o proxy de `/api`. Se a aplicação for acessada por outro computador da unidade, configure `APP_ORIGIN` com o endereço de acesso efetivo na LAN.

## Comandos de desenvolvimento

Na raiz, com Node.js >=22.12 e dependências instaladas:

```bash
npm ci
npm run db:generate
npm run dev:api
# Em outro terminal:
npm run dev:frontend
```

Verificação estática, build e testes:

```bash
npm run typecheck
npm run build
npm test
```

O aplicativo de `mobile/` possui `package.json` e lockfile próprios. Consulte `mobile/README.md`.

## Instalação na máquina do coordenador

A instalação local oficial continua usando o Compose **na raiz** para integrar os serviços e manter o banco persistente:

```bash
cp .env.example .env
# Configure senhas fortes e APP_ORIGIN no .env
docker compose config --quiet
docker compose up -d --build
```

Use preferencialmente `instalar-windows.cmd` no Windows ou `bash scripts/install.sh` no Linux; esses fluxos preparam os parâmetros necessários. Não use `docker compose down -v` em uma instalação com dados reais.

## Por que não mover tudo para apenas frontend/ e backend/?

O `api/` é a camada de transporte HTTP e o `backend/` é uma biblioteca de regras de negócio usada pela API (dependência npm `@senac/backend`). Juntar as duas sem refatorar os imports, os workspaces, o Dockerfile e os testes causaria regressões. A separação lógica atual permite manutenção por equipes diferentes, sem exigir servidores físicos separados.

## Se a intenção for criar repositórios GitHub separados

A divisão física em `senac-www-frontend`, `senac-www-api` e `senac-www-backend` é uma migração distinta: requer publicação/versionamento do pacote de domínio `@senac/backend`, CI, configuração de ambientes, contratos de integração e novo empacotamento Docker. Não foi feita automaticamente.

Documentação complementar: `docs/architecture.md`, `docs/installation.md`, `docs/windows.md`, `docs/linux.md` e `docs/api.md`.
