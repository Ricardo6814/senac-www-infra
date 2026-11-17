# Validação atual — v1.0.0

434 testes de unidade/API/PostgreSQL aprovados (162 + 272), 20 cenários Chromium, 9 cenários do assistente PowerShell com Docker simulado e 8 testes do agente de backup. Imagem de backup e recuperação real de 21 tabelas testadas. Web/API/backend e app passam no TypeScript; web compila e os bundles nativos Android/iOS foram exportados.

Consulte [relatório e limites](validation-etapa-12.md), [operação](improvements.md), [app](../mobile/README.md) e [aceite da unidade](acceptance.md). Instaladores nativos assinados e testes físicos continuam pendentes.

## Histórico

# Validação da v0.9.2

400 testes aprovados: 150 unitários/API e 250 integrações PostgreSQL; treze cenários Chromium. TypeScript e builds da aplicação aprovados. Cadastro de novas UCs junto com o curso, agrupamento/filtro por curso e mostrar/ocultar senha implementados. Consulte [o relatório atual](validation-etapa-11.md) e [o manual da funcionalidade](course-units.md).

Os registros abaixo pertencem às versões anteriores. A homologação física continua conforme [aceite da unidade](acceptance.md).

# Validação da v0.9.1

389 testes aprovados: 150 unitários/API e 239 de integração PostgreSQL; dez cenários de navegador Chromium. TypeScript e build da aplicação aprovados. Exclusão protegida implementada nos cadastros e usuários, com confirmação, permissões e auditoria. Consulte [o relatório de exclusões](validation-etapa-10.md) e [as regras de uso/atualização](deletion.md).

Os ensaios físicos e de implantação continuam conforme [aceite da unidade](acceptance.md). Abaixo estão os registros da versão anterior.

# Validação da v0.9.0

A versão atual tem 150 testes unitários/API e 225 testes de integração PostgreSQL aprovados (375 no total), além de oito cenários Chromium. TypeScript, build da aplicação, OpenAPI com 60 caminhos, Compose HTTP/HTTPS e sintaxe do Nginx foram verificados. Consulte [o relatório da versão](validation-etapa-9.md) e [o aceite da instalação](acceptance.md).

A busca automática revisável e os relatórios administrativos estão implementados. A instalação e o build convencional da imagem final, LAN, certificado institucional, reboot físico, impressora e recuperação no equipamento da unidade aguardam execução local.

## Histórico da v0.8.0 e rodadas anteriores

Os resultados abaixo registram o escopo e as limitações de suas respectivas datas; não constituem a lista atual de funcionalidades pendentes.

# Validação — v0.8.0

| Verificação | Resultado |
|---|---|
| TypeScript e build frontend/API/backend | Aprovados |
| Testes unitários/API/validadores | 146 aprovados |
| Integração: autenticação | 29 aprovados |
| Integração: cadastros | 24 aprovados |
| Integração: disponibilidade | 22 aprovados |
| Integração: aulas/calendário | 32 aprovados |
| Integração: ciclo da aula/pedidos/carga | 30 aprovados |
| Integração: relatórios | 31 aprovados |
| Integração: sequências recorrentes | 22 aprovados |
| Integração: painel | 12 aprovados |
| Integração: integridade PostgreSQL | 12 aprovados |
| Total automatizado | 360 aprovados (146 unitários + 214 de integração) |
| API compilada por HTTP real | Sequência, rollback, anti-replay, painel por perfil, publicação e PDF aprovados; 54 caminhos OpenAPI |
| Revisão independente | Sem falha bloqueante de escopo, privacidade, atomicidade ou compatibilidade encontrada |
| Compose config --quiet | Aprovado |
| Navegador desktop/mobile | Fluxos operacionais em Chromium aprovados; escopo detalhado em operational-validation.md |
| Impressão física | Pendente no equipamento final |
| Compose completo em produção isolada | Quatro serviços saudáveis; migrations, seed, RBAC, recorrência, publicação e PDF aprovados |
| HTTPS no Compose | CA/hostname verificados, TLS 1.2/1.3, cookies Secure/HttpOnly/Strict, HSTS e HTTP fechado |
| Impressão em arquivo | A4 gerado pelo Chromium; impressão física pendente |
| Backup, restauração e reinício do PostgreSQL | Aprovados em banco isolado; 21 tabelas com contagens/checksums idênticos |
| LAN, HTTPS, firewall e reboot do computador | Dependem da validação de implantação na unidade |

A suíte completa passou com PostgreSQL real e os dados das etapas anteriores preservados. Os novos testes acrescentam 14 unidades de validação de sequências, 10 de consulta do painel, 22 integrações de recorrência e 12 de painel. Não houve nova migration: permanecem as quatro migrations aplicadas e as 20 tabelas existentes.

## Sequências recorrentes

A cobertura verifica dias escolhidos e ordem cronológica, prévia sem gravação/auditoria, carga adicional e última aula encurtada, ano bissexto, meia-noite e horário de Brasília. Testa bloqueios, indisponibilidade aprovada, reservas existentes, cancelamentos que liberam recursos, motivos sem informações privadas, limite de 100 ocorrências e prévia incompleta sem token confirmável.

A confirmação foi testada com rascunho e publicação explícita. Bloqueio inserido na segunda data depois da prévia reverte todo o lote, inclusive a primeira aula e sua auditoria. Mudanças de disponibilidade, carga e instrutor do vínculo são revalidadas; token adulterado, expirado ou de outro usuário é recusado. Sessões revogadas não confirmam. Duas confirmações concorrentes produzem um único lote; cancelar depois todas as aulas não permite reutilizar o mesmo token.

## Painel acadêmico

Os testes conferem semana de segunda a domingo por data civil de Brasília, datas inválidas, padrão de hoje no fuso correto e contagens reais por perfil. Instrutor não recebe rascunhos, cancelamentos privados, UCs de outro docente na mesma turma nem diagnóstico administrativo. Coordenador sem turma e instrutor sem vínculo recebem dados vazios do próprio escopo, com orientação de vínculo quando aplicável.

Solicitações recentes não incluem motivos pessoais, observações, contatos, hashes ou tokens. A autorização de indisponibilidades pendentes segue os vínculos de turmas ativas. Bloqueio posterior aparece como impedimento sem alterar aula, histórico ou auditoria. Um caso com 101 aulas mantém contagens exatas e informa que a varredura de regras examinou somente 100. Esse diagnóstico aponta o impedimento retornado pela validação de cada aula examinada; não afirma ter analisado todo o planejamento.

## API compilada

O ensaio HTTP criou cadastros fictícios pelos endpoints e vinculou uma turma a um coordenador exclusivo. A prévia propôs 180 + 20 minutos. Inserir um bloqueio na segunda data impediu confirmar e deixou zero aulas do lote. Após retirar apenas esse bloqueio de teste e gerar outra prévia, a confirmação criou os dois rascunhos e recusou repetição.

O painel do coordenador mostrou exatamente um curso, turma, instrutor e UC, com duas aulas e nenhum impedimento nas verificadas. O painel do instrutor mostrou zero rascunhos e passou a mostrar as duas aulas após publicação explícita. Uma solicitação de indisponibilidade apareceu como pendente, sem expor observações no resumo. CSRF, sessão ausente/revogada, Swagger com 54 caminhos e PDF real A4 com as aulas públicas foram conferidos. A API do ensaio foi encerrada; suas contas foram desativadas, auditoria preservada e o bloqueio temporário removido.

## Limites

O frontend passou na verificação TypeScript e no build. A revisão de código verificou filtros, atalhos, estados de carregamento/erro, invalidação de consultas, expiração e descarte de respostas antigas. A rodada operacional posterior executou Chromium/Playwright instalados: login por perfil, painel desktop/celular, páginas de calendário/turmas/relatórios, modal de recorrência, filtros, downloads e abertura do visualizador. A cobertura e suas limitações estão em [operational-validation.md](operational-validation.md). Não foi validada impressão física nem todo o roteiro de teclado/formulários.

Os ensaios usam somente registros fictícios. As suítes funcionais usam senac_www_test; a rodada do Compose usou banco e volume novos, isolados. Node 24.22.1 no ambiente; imagens de produção declaram Node 22. A imagem do frontend foi construída e uma falha de permissão do Nginx foi corrigida. Uma rodada posterior executou os quatro serviços com imagens consolidadas e PostgreSQL 17 Alpine em volume novo, com HTTPS. O pico do build convencional continua superior à cota vfs, e foi usado export/import do filesystem de runtime. A validação na rede/equipamentos da unidade permanece pendente; veja [relatório completo](full-compose-validation.md). Não houve publicação externa.

Histórico em validation-etapa-1.md até validation-etapa-7.md. A versão implementa [painel e recorrência em janela fixa](planning.md). Busca automática de horários/salas em janelas alternativas, relatórios administrativos adicionais e os critérios de implantação/recuperação do MVP permanecem pendentes.

## Rodada operacional posterior

Veja [relatório e evidências](operational-validation.md). Além dos ensaios de banco e navegador, foram corrigidos o modo de leitura de nginx.conf, a dependência explícita TypeScript do frontend e a exibição de filtros de relatório recebidos por atalho. TypeScript e os 146 testes unitários foram aprovados novamente; a suíte PostgreSQL repetiu 214 aprovações. O build isolado do frontend também passou.

## Compose e HTTPS completos

A [rodada completa](full-compose-validation.md) validou os quatro serviços em produção isolada, restauração de 21 tabelas com checksums idênticos, reinício automático da API e persistência após recriar containers. HTTPS foi testado com CA confiada e hostname verificado no Chromium, sem ignorar erros TLS; também passaram cookies Secure/HttpOnly/Strict, HSTS, fechamento da porta HTTP, downloads e impressão A4 em arquivo. O perfil e o script de verificação para a unidade estão em [https.md](https.md). Certificado institucional, LAN, reboot do computador e impressão física exigem acesso ao ambiente real.
# Complemento: painel, planejamento, importação e push

A [rodada de 15/11/2026](validation-etapa-13.md) passou em 451 testes unitários/de integração e 24 cenários de navegador, além de build web/API e exportação Hermes Android/iOS. Push externo foi simulado; instaladores assinados e aparelhos reais continuam pendentes.
