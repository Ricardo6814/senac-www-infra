# Relatório de usabilidade e operação regional

Implementação incremental sobre o sistema existente. API e backend continuam integrados no mesmo processo; PostgreSQL e registros legados são preservados. O repositório original `senac-www` não recebe esta publicação.

## Funcionalidades e limites

Consulte [os oito fluxos, permissões, limites e atualização](usabilidade-regional.md). Rascunhos protegidos, cadastro de sala no contexto, central de turma, duplicação/modelos, alternativas de conflito, busca/preferências, app por perfil e unidades/concessões foram implementados de ponta a ponta nas áreas descritas. Não há promessa de rascunho em todas as telas nem distribuição automática do app nas lojas.

## Repositórios e arquivos principais

- `Ricardo6814/senac-www-front`: `42338f1aef8d1ad1559bc21c18b9b3e42ec5a591`.
- `Ricardo6814/senac-www-back`: `fa7ba14cbef6f2828d45d9ec8a1169eb2eec750f`.
- `Ricardo6814/senac-www-api`: `ebc8756a7e455b9b438584e6efe1b33a5e8cd9ff`.
- `Ricardo6814/senac-www-database`: `82a7e55f5f4c593fdf2485ec818e49c9fcb178e3`.
- `Ricardo6814/senac-www-mobile`: `b576cf31aeba6f598e2ad33fd0b1f0f09d53936f`.

- Infraestrutura: testes de regressão/Chromium/migration, lock de dependências, manifesto, snapshots verificáveis, CI e documentação.
- Frontend: UnitContext, useFormDraft, ClassWorkspacePage, RegionalPage, GlobalSearch, SavedAcademicViews, ClassTemplates e integração nos formulários.
- Backend: contexto regional, cliente Prisma com escopo, validação de deslocamento, regras compartilhadas e revisão de edição.
- API: authentication, regional/experience, validadores e contratos OpenAPI.
- Database: schema, seed, migration e rollback guardado.
- Mobile: App, cliente com unidade, drafts/SecureStore.

## Banco

`202611200001_regional_foundation` foi aplicada em banco de teste existente e em instalações descartáveis vazias. O teste de evolução legada compara registros e conteúdo de auditoria antes/depois, verifica o trigger imutável, testa reversão antes de uso e bloqueio depois de cadastrar outra unidade. Nenhum banco operacional foi alterado.

## Validação

- Typecheck de web/API/backend e app.
- Build integrado de produção.
- 230 testes unitários.
- 354 testes de integração com PostgreSQL; verificações adicionais após ajustes de escopo/edição.
- Chromium: 45 cenários completos de cadastro, persistência, permissões, rascunho cifrado, central/modelos e unidade regional.
- Teste isolado da migration e reversão guardada.
- Exportação dos bundles Android e iOS; não equivale a testar em aparelhos ou publicar nas lojas.
- CI integrada da infraestrutura: valida novamente as fontes fixadas; Docker/Nginx, backup/restauração e persistência após recriar containers. O resultado remoto deve estar aprovado antes de integrar à main.

## Problemas encontrados e corrigidos

- A imutabilidade da auditoria impedia o backfill de unidade: a migration agora controla o trigger dentro da transação sem modificar conteúdo do histórico.
- Prisma executa consultas de forma adiada: os contextos regionais passaram a aguardar a consulta dentro do AsyncLocalStorage para não perder escopo.
- Troca de unidade precisava invalidar listas e respostas antigas: há geração de contexto e limpeza dos caches; mutações bloqueiam a troca.
- Filas de rascunhos/preferências agora são descartadas ao trocar sessão ou unidade, impedindo usar a sessão de outra pessoa.
- A escolha da unidade precisava sobreviver à recarga: preferência é validada novamente contra concessões reais.
- Formulários recuperados precisavam de referências estáveis para novos instrutores: chaves aleatórias compatíveis com a rede HTTP local.
- Testes antigos contavam caminhos OpenAPI fixos: a verificação agora cobre os contratos obrigatórios, incluindo os novos.

## Pendências operacionais

Piloto com equipe real, conferência dos acessos/horários/deslocamentos por unidade, capacidade, retenção de dados e restauração no ambiente da instituição. HTTPS e publicação/credenciais de lojas/push dependem da TI. Proteção de branches depende das permissões administrativas do GitHub; integração é realizada por PRs, sem reescrever históricos.

## Execução

Use o manifesto e o instalador com backup, conforme [o guia regional](usabilidade-regional.md#atualizar-no-linuxkali). Preserve `.env`, credenciais do PostgreSQL, volumes e nome do projeto Compose.
