# Resultado da reestruturação acadêmica — 20/11/2026

## Entrega funcional

- Calendário com dia, semana e mês, filtros de UC/turno aplicados na API e alocação guiada em quatro telas. Edição, reagendamento, conflitos e histórico existentes foram preservados. A confirmação mostra a carga, exige uma prévia completa e revalida todas as aulas.
- UCs equivalentes por caixa/espaços são recusadas no backend, formulários, cadastro inline e importação. O catálogo é compartilhado entre cursos. Registros legados não são excluídos nem fundidos; correções de carga continuam permitidas.
- Carga dos vínculos informada em horas e minutos inteiros, com exibição exata, sem arredondar para horas decimais. Modal Cargas em Horas mostra total, alocada, não alocada, realizada e estimativa de aulas, com limites acadêmicos no backend.
- Nova UC, vínculo do curso, instrutor com habilitação explicitamente confirmada e turma gravados na mesma transação. Cancelar o formulário descarta os rascunhos.
- Matutino, Vespertino, Noturno, Integral e Personalizado, com janelas configuráveis e preservação de nomes legados. Alterar o rótulo não presume horários. Mudanças de janela que excluam aulas existentes são recusadas.
- Teto fixo de 100 aulas substituído por `PLANNING_MAX_LESSONS` (1000 por padrão, faixa 1–5000). Período limitado, confirmação atômica, proteção contra repetição e limites de requisição/tempo. O caso de 360 h em 120 aulas de 3 h foi persistido e verificado.
- Tema claro/escuro com sol/lua, preferência persistente no navegador, detecção inicial do sistema e estilos semânticos nos módulos. Mensagens de erro no modo escuro verificadas com contraste mínimo 4,5:1.
- Entregas push recém-enfileiradas usam o relógio do dispatcher, evitando o atraso intermitente do primeiro processamento. O teste de limite do provedor confere agendamento de nova tentativa sem reenvio imediato; a suíte usa banco descartável próprio.

## Organização e arquivos

Os seis repositórios existentes mantêm seus nomes, históricos e branches. Cada módulo tem proteção própria de arquivos locais, credenciais e artefatos gerados, preservando exemplos e migrations. API e backend continuam no mesmo processo; o backend é biblioteca de domínio, sem divisão HTTP artificial. O manifesto fixa commits e a CI confere snapshots privados de aproximadamente 300 KB gerados desses commits. Isso permite testes sem PAT entre repositórios privados. O bootstrap de instalações continua clonando repositórios Git reais.

| Repositório | Principais alterações |
|---|---|
| `senac-www-front` | ClassForm, CatalogForm, LessonSeriesForm, WorkloadAction, CalendarPage, ThemeToggle, estilos semânticos e formatação de carga |
| `senac-www-back` | CatalogService, ClassService, identidade de UC, filtros, limites de planejamento, sequência/batch e fila push |
| `senac-www-api` | Schemas de turmas/filtros, importação, orçamento HTTP e contrato OpenAPI |
| `senac-www-database` | Auditoria SQL somente leitura de UCs equivalentes e instruções |
| `senac-www-infra` | Manifesto, bootstrap, seleção segura de revisões, Dockerfiles, Nginx, perfil dev, CI, suítes e documentação |
| `senac-www-mobile` | Código existente preservado; revisão fixada no manifesto e tipos verificados |

A lista dos arquivos está em [reestruturacao-arquivos.json](evidence/reestruturacao-arquivos.json). As revisões dos módulos estão em `integration-manifest.json`. A documentação independente foi preparada localmente com o histórico de `docs` e branches `main`/`dev`; foi publicada em `Ricardo6814/senac-www-docs`, nas branches `main` e `dev`.

## Banco e migrations

Nenhuma migration nova foi necessária. Os minutos inteiros, tabelas, chaves, vínculos e registros existentes foram preservados. A auditoria `database/scripts/audit-uc-duplicates.sql` é somente leitura. O banco operacional da unidade não foi acessado; verificar nele possíveis duplicidades exige executar essa auditoria com o acesso da unidade, sem remoções automáticas.

## Verificações

| Verificação | Evidência |
|---|---|
| Typecheck e build web/API/backend | Aprovados localmente e na CI |
| Testes unitários | 171 aprovados |
| Integração com PostgreSQL | 318 aprovados; inclui 120 aulas, rollback, autenticação, permissões, importação, conflitos e cargas |
| Cadastros completos no Chromium | 39 cenários locais, com criação pela interface, verificação no banco, contrastes e desktop/celular |
| Suíte de conclusão no Chromium | 30 cenários locais e na CI |
| App nativo | Typecheck aprovado; autenticação Bearer e restrições de perfil verificadas na API |
| Snapshots da CI | Arquivos comparados com os commits; adulteração e sobrescrita recusadas |
| Atualizador de revisões | Plano validado e recusa de clone com arquivo local comprovada |
| Docker em ambiente descartável da CI | Build e inicialização de quatro serviços, CRUD pelo Nginx, 120 aulas, filtros, conflitos, PDF, autenticação nativa, backup e restauração isolada |
| Persistência Docker | Containers removidos/recriados sem remover o volume; login e resumo de 360 h/120 aulas preservados |

Consulte as execuções e evidências atuais em [Integração SENAC](https://github.com/Ricardo6814/senac-www-infra/actions/workflows/integracao.yml) e [Runtime Docker](https://github.com/Ricardo6814/senac-www-infra/actions/workflows/docker-runtime.yml). O teste Docker padrão não pula backup; a opção de depuração local é registrada explicitamente no resultado e não é usada pela CI.

Foram corrigidas dependências ausentes do ambiente de CI (leitores reais de PDF e Expo), a leitura da resposta de criação de usuário no novo harness, o relógio da fila push e o isolamento do banco dessa suíte. Não se desativaram testes para obter aprovação.

## Limites e pendências

- O repositório `senac-www-docs` já foi criado pelo proprietário e recebeu a documentação em `main` e `dev`. A Administração das branches foi recusada com `Resource not accessible by integration`; configurar a proteção de `main` ainda exige permissão administrativa. O plano executável está em `scripts/configurar-github.py`; ele não considera uma proteção aplicada sem resposta do GitHub.
- A instalação operacional da unidade, a auditoria de seus dados e a validação em aparelhos/impressora reais dependem desse ambiente e desses acessos. Não foram substituídas por dados fictícios apresentados como reais.
- Não foi criada fila persistente de jobs ou progresso percentual por aula: o processamento tem estado de consulta/confirmação e resultado, usa transação única e permite dividir a carga adicional em operações menores. O período por operação continua limitado a 366 dias e a sequência fixa usa no máximo uma aula por dia.
- O app existente não foi substituído por telas fictícias. Assinatura e distribuição em lojas e testes em dispositivos reais continuam dependendo das contas e certificados correspondentes.
- A limpeza direta de snapshots internos do Docker local foi recusada pela revisão automática por considerar insuficiente a prova de remoção segura. Ela não foi executada. A validação completa foi realizada na CI com projeto/volume novos, e o PostgreSQL local foi preservado.

## Executar e atualizar

Siga [reestruturacao-academica.md](reestruturacao-academica.md). Nova instalação: clonar infraestrutura, executar o bootstrap dos componentes, configurar `.env` próprio e executar o instalador. Para clones existentes: revisar/aplicar o manifesto em cópias limpas e executar o instalador com `--update` para backup obrigatório antes do rebuild. O ambiente de desenvolvimento usa o arquivo separado `docker-compose.dev.yml` e outro volume.

A CI e os testes nunca recebem o `.env` operacional nem seus tokens. Os valores dos testes são exclusivamente fictícios. Nenhuma branch remota foi excluída e nenhum histórico existente foi reescrito.

## Complemento: cadastro completo do curso e entrega integrada

O curso agora permite cadastrar/vincular instrutores e criar várias turmas com matrículas distintas na mesma transação. As habilitações no instrutor estão agrupadas por curso com busca e preservação de seleções. Consulte [o fluxo](curso-instrutores-turmas.md). A lacuna da publicação anterior no repositório original é corrigida pela [entrega compatível](entrega-repositorio-original.md). Foram aprovados 171 testes unitários, 318 de integração e 39 cenários de cadastro no Chromium, incluindo o novo fluxo completo, rollback e cancelamento. Nenhuma migration foi criada.
