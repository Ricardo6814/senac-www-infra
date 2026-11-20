> A instalação integrada original `senac-www` também recebe as melhorias. Para atualizar esse clone, siga [entrega-repositorio-original.md](entrega-repositorio-original.md); os comandos de bootstrap abaixo são da alternativa com repositórios separados.

# Reestruturação acadêmica

## Diagnóstico e escopo

A instalação já usa seis repositórios Git reais. API e backend são um processo: o backend contém serviços de domínio consumidos pela API. Não há razão operacional para inventar uma chamada HTTP entre eles. A integração usa workspaces e compila a biblioteca com a API. A publicação futura do pacote `@senac/backend` depende de um registro privado; esta entrega mantém os imports compatíveis e fixa revisões Git no manifesto de integração.

| Responsabilidade | Repositório existente | Nome proposto equivalente |
|---|---|---|
| React/TypeScript | senac-www-front | senac-www-frontend |
| Biblioteca de domínio | senac-www-back | senac-www-backend |
| HTTP, autenticação e OpenAPI | senac-www-api | senac-www-api |
| Prisma/PostgreSQL | senac-www-database | senac-www-database |
| Compose, Nginx, scripts e testes integrados | senac-www-infra | senac-www-infrastructure |
| Aplicativo Expo real | senac-www-mobile | senac-www-mobile |
| Documentação | senac-www-docs (publicado) | senac-www-docs |

Os nomes existentes são mantidos para preservar instalações e históricos. Não se excluem branches nem se reescrevem commits. A documentação também está publicada em `senac-www-docs`; manter esses arquivos evita quebrar links durante a migração. `main` é estável; alterações seguem por PR para `dev`, depois por PR para `main` após validação conjunta.

## Operação

- Calendário: selecione dia, semana ou mês. Filtros de UC e turno são aplicados pela API com o mesmo escopo de autorização dos demais filtros.
- Criar sequência: turma/UC/instrutor → sala → período/dias/horários/carga → prévia e confirmação. Recursos avançados ficam recolhidos. O instrutor é o responsável já vinculado à UC na turma; trocá-lo exige editar o vínculo autorizado.
- As datas incompatíveis aparecem na prévia com o motivo. A confirmação revalida todas as ocorrências. Qualquer conflito reverte todas as aulas e auditorias daquela confirmação.
- Nova UC na turma: crie o rascunho na própria tela, informe horas e minutos e confirme a habilitação do instrutor. Turma, UC, curso e habilitação são gravados na mesma transação. Cancelar descarta os rascunhos.
- Cargas em Horas: consulte total, alocada, não alocada e realizada. A estimativa de aulas usa duração configurável e não garante disponibilidade. Reduzir carga abaixo das aulas ou ultrapassar limites acadêmicos é recusado.
- Turnos: Matutino, Vespertino, Noturno, Integral e Personalizado. Cada turma mantém seus horários reais. Mudar o rótulo não aplica horários presumidos. Alterações de janela que excluam aulas existentes são recusadas.
- Tema: botão de sol/lua no cabeçalho; preferência no navegador, inicialmente herdada do sistema. A preferência não é sincronizada entre dispositivos.

## Duplicidades e dados legados

A origem era a validação somente de código, sem identidade de nome. O catálogo de UCs é global e compartilhado entre cursos no modelo existente. Novos nomes equivalentes (caixa e espaços) são recusados no backend, formulário, cadastro inline e importação. O lock acadêmico serializa as gravações concorrentes da aplicação. A rotina não remove nem funde registros legados equivalentes; ajustes de carga sem mudança de identidade continuam permitidos.

Auditoria somente leitura no banco desejado:

```sh
psql "$DATABASE_URL" -X -v ON_ERROR_STOP=1 -f database/scripts/audit-uc-duplicates.sql
```

Não se tem acesso ao banco operacional da unidade nesta execução. Execute a auditoria nele antes de propor qualquer saneamento manual. Não foi criada migration: os minutos inteiros, as tabelas e os relacionamentos existentes foram preservados.

## Limites e sequências extensas

`PLANNING_MAX_LESSONS=1000`, configurável entre 1 e 5000, substitui o teto fixo de 100. O período por operação continua limitado a 366 dias. A sequência fixa propõe no máximo uma aula por dia. Para períodos maiores, use operações sucessivas sobre a carga ainda não alocada. Cada confirmação é atômica e tem limite técnico de 60 segundos; repetições do mesmo plano são recusadas pelo registro de auditoria.

Tokens assinados têm limite de 3 MB, corpo HTTP de 4 MB e timeout do proxy de 90 segundos. A interface apresenta estado de processamento e o resultado real; não há fila de jobs persistentes nem progresso percentual por aula. Em cargas que excedam a capacidade de uma transação, divida a carga adicional em lotes menores; não prometa que o máximo configurado terá o mesmo tempo em qualquer servidor.

## Instalação e validação

```sh
gh repo clone Ricardo6814/senac-www-infra
cd senac-www-infra
bash scripts/bootstrap-repositorios.sh
cp .env.example .env
# Configure senhas próprias, JWT_SECRET e SETUP_TOKEN; não comite .env.
bash scripts/install.sh
```

Atualização: revise o conjunto de PRs e as revisões do manifesto, faça backup e atualize os componentes em conjunto antes de `docker compose up -d --build`. O banco mantém volume persistente. Nginx publica o frontend, API e banco ficam na rede interna. As migrations existentes são aplicadas pelo processo de inicialização da API.

```sh
npm ci
npm run db:generate
npm run typecheck
npm run build
npm test
# Banco descartável exclusivo, nunca banco operacional:
DATABASE_URL=postgresql://.../senac_www_test npm run test:integration
CHROMIUM_PATH=/usr/bin/chromium DATABASE_URL=postgresql://.../senac_www_test npm run test:registration
CHROMIUM_PATH=/usr/bin/chromium DATABASE_URL=postgresql://.../senac_www_test npm run test:browser
```

O acesso atual ao GitHub recusou `createRepository` e a consulta de branch protection com `Resource not accessible by integration`. Criação de docs e proteção de main exigem permissão do proprietário. Nenhuma proteção é apresentada como aplicada sem confirmação do GitHub. A CI usa snapshots privados gerados por `git archive` nas revisões do manifesto, com checksums verificados antes da extração. Não requer um PAT para ler outros repositórios. O secret `SENAC_REPOS_TOKEN` é opcional para preferir clones Git diretos; o token da aplicação de chat não é copiado para secrets. Consulte `ci/README.md`.

Para desenvolvimento com recarga automática, use o arquivo **separado**: configure `DEV_POSTGRES_PASSWORD` e execute `docker compose -f docker-compose.dev.yml up`. Ele usa outro projeto e volume (`senac-www-dev`), publica API/Vite somente em loopback e não publica PostgreSQL. Não monte volumes operacionais nesse perfil.

## Finalização das permissões GitHub

O plano revisável está em `python3 scripts/configurar-github.py`. O proprietário, depois de autenticar o GitHub CLI com permissões de criação de repositórios e Administração, pode executar `python3 scripts/configurar-github.py --apply`. O script cria docs como privado, exporta apenas o histórico de `docs`, cria `dev` quando ausente e exige PR na `main`, proibindo force push e exclusão. Não remove branches nem sobrescreve históricos. O secret `SENAC_REPOS_TOKEN` é opcional: sem ele, a CI restaura os snapshots verificados no próprio repositório privado. Não use tokens ou senhas deste chat.

## Atualização de clones já existentes

O bootstrap preserva diretórios existentes. Para selecionar o conjunto de revisões do manifesto, use `python3 scripts/aplicar-manifesto.py` e revise o plano. `--apply` obtém todas as revisões antes de trocar checkouts e recusa qualquer clone com alterações locais ou origem divergente. Não apaga branches nem altera o banco; guarda o estado anterior em arquivo local ignorado pelo Git e restaura os checkouts já trocados caso uma seleção falhe. Depois execute o instalador em modo de atualização, que faz o backup obrigatório antes de recriar os serviços.

Os testes de PDF também exigem `pdftotext` (pacote `poppler-utils`) e PyMuPDF; a CI instala esses validadores e as dependências do Expo antes de rodar as suítes. A preferência de tema inicial e sua persistência são verificadas em navegador real. A CI de runtime usa banco e volume novos, verifica 120 aulas de três horas, backup com download e restauração isolada e recria os containers sem remover o volume para conferir a persistência.
