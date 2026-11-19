# Testes — v0.9.0

Além de Node.js 22.12+ e PostgreSQL de teste, a verificação dos PDFs requer `pdftotext` e `pdfinfo` (pacote `poppler-utils` no Debian/Ubuntu), Python disponível como `python` e PyMuPDF (`python -m pip install PyMuPDF`). Essas ferramentas são usadas pelos testes para ler conteúdo e dimensões dos arquivos; a aplicação em produção gera PDFs somente com PDFKit e não depende delas.

```sh
npm run typecheck
npm run build
npm test
# Em banco descartável senac_www_test, com migration aplicada:
DATABASE_URL='postgresql://USUARIO:SENHA@localhost:5432/senac_www_test' npm run test:integration
```

As suítes unitárias/API/validadores e de integração PostgreSQL cobrem autenticação, cadastros, disponibilidade, aulas/calendário, ciclo da aula, pedidos, carga e integridade. A v0.7.0 acrescentou relatórios com seleção de dados reais, permissões e publicação, filtros, limites, contratos HTTP, auditoria e renderização PDF/CSV. A v0.8.0 acrescenta os contratos e cenários de painel/sequências descritos abaixo. As contagens e os resultados efetivamente obtidos ficam em [validation.md](validation.md).

Os testes exigem banco de teste separado. Não apontar para produção. Acrescentam registros fictícios; contas próprias de autenticação são desativadas no encerramento para preservar auditoria. Banco inteiro pode ser descartado após o ensaio. Não apagar histórico/auditoria para limpar testes.

## Teste manual da interface
1. Definir APP_ORIGIN conforme o endereço de acesso e executar seed com credencial própria.
2. Entrar no /login, verificar perfil e validade; atualizar página e confirmar sessão persistida.
3. Como administrador, abrir Usuários, criar coordenador/instrutor, editar, redefinir senha, desativar e reativar.
4. Confirmar que a própria conta não pode ser rebaixada/desativada.
5. Abrir a mesma conta em outra sessão; ao sair ou redefinir senha, ambas as sessões antigas devem retornar 401.
6. Como coordenador/instrutor, confirmar ausência de menu administrativo e resposta 403 na API.
7. Confirmar que erros de conexão/logout são exibidos, e que campos têm rótulos, foco e teclado operantes.
8. Conferir layout desktop/mobile, ausência de token no armazenamento web e mensagens em português.

## Implantação
Validar Compose; subir serviços; conferir healthcheck via proxy e porta única. Executar seed duas vezes sem redefinir senha. Reiniciar PostgreSQL e comparar contagens; testar backup em destino separado. Validar TLS/Secure e firewall na LAN. Esses ensaios no computador final não são substituídos pelos testes da API.

Login, usuários, cinco cadastros acadêmicos, disponibilidade, solicitações, calendário, bloqueios, ciclo da aula e carga horária têm suítes automatizadas. Relatórios também possuem testes de unidade e integração; a aprovação da interface, impressão e ambiente de instalação depende dos ensaios descritos abaixo. Sequências e painel estão implementados desde v0.8.0; a v0.9.0 acrescenta busca alternativa e relatórios administrativos. Resultados efetivamente obtidos e limites em [validation.md](validation.md).

## Cadastros — roteiro de interface
1. Administrador: criar UC, curso com UCs e ordem, instrutor com habilitações e sala; criar turma com vínculos de UC/instrutor e coordenadores.
2. Pesquisar os registros, aplicar status, editar e conferir recarregamento após salvar.
3. Desativar pela edição e confirmar permanência dos vínculos. Registros inativos existentes podem ser preservados; novos vínculos devem usar ativos.
4. Coordenador: consultar catálogos, criar turma e confirmar vínculo automático; tentar acesso a turma de outro coordenador deve retornar 403. Salas somente leitura.
5. Instrutor: confirmar ausência de menus e retorno 403 para APIs acadêmicas administrativas.
6. Testar erros de carga/cursoUC/instrutor não habilitado, data inexistente e horário invertido sem gravar alterações parciais.
7. Conferir formulários desktop/mobile, labels/foco, modais e seleções em navegador. O roteiro completo da unidade deve ser registrado no aceite; os cenários de navegador efetivamente automatizados estão abaixo.

## Disponibilidade — roteiro de interface
1. Vincular uma conta Instrutor ao cadastro correspondente e entrar com ela. Somente a própria grade deve aparecer.
2. Salvar múltiplos períodos, consecutivos e grade vazia confirmada. Sobreposição deve ser rejeitada sem alterar a grade anterior.
3. Criar solicitação com datas/horas de Brasília e observação fictícia; confirmar estado pendente e aviso quando houver aula futura sobreposta.
4. Como coordenador autorizado/admin, analisar detalhes e aprovar/rejeitar. Revisão repetida deve falhar. Confirmar aula original intacta.
5. Conferir que coordenador sem turma ativa não altera grade nem acessa observações da solicitação, embora possa consultar a disponibilidade semanal.
6. Conferir notificações próprias, contagem de não lidas e marcação idempotente. Não deve ser possível marcar notificação alheia.
7. Verificar os três novos menus no desktop/mobile. A interação visual permanece pendente por ausência da ferramenta de navegador nesta sessão.

## Calendário — roteiro de interface
1. Configure cadastros, vínculos e disponibilidade. Abra Calendário, teste Mês/Semana/Dia e filtre cada recurso.
2. Salve rascunho, consulte seus detalhes e publique. Verifique que o instrutor não vê rascunhos e passa a ver a aula publicada.
3. Tente instrutor, turma ou sala sobrepostos: erro 409. Confirme aulas consecutivas permitidas.
4. Teste ausência de habilitação, disponibilidade incompleta, exceção aprovada, dia/horário inadequados, período da turma e excesso de carga.
5. Cadastrar bloqueio deve preservar a aula existente e avisar os envolvidos. Novas aulas no dia devem falhar. Dia especial permite sair do weekday habitual, respeitando as outras regras.
6. Teste publicação após alterar a disponibilidade ou inserir bloqueio; deve revalidar e falhar. Duas gravações concorrentes de recurso ou carga não podem ultrapassar os limites.
7. No navegador, conferir eventos 00–06h, faixa de bloqueios do dia inteiro e fuso SP em computador configurado para outro fuso. Essa validação visual permanece pendente.

## Ciclo da aula — roteiro de interface
1. Criar/publicar, reagendar e consultar snapshots antes/depois; o mesmo ID deve permanecer e a versão aumentar.
2. Tentar conflito, excesso de carga, indisponibilidade e versão antiga. Conferir que aula/histórico não foram alterados parcialmente.
3. Cancelar publicada e reutilizar o horário. Cancelar rascunho e confirmar que instrutor não recebe agenda, histórico, métrica ou aviso desse rascunho.
4. Registrar realização somente após fim; verificar horas realizadas e restantes. Aulas concluídas/canceladas não podem voltar ao estado anterior pela UI.
5. Como instrutor, propor novo horário; como coordenação, aprovar com revalidação ou rejeitar. Pedido obsoleto não pode mover uma aula nova; conflito mantém pendente.
6. Conferir métricas, filtros e privacidade por perfil. Alterar equivalência de hora-aula e confirmar que minutos reais não mudam.
7. Testar navegação, modais, histórico, cargas e novos pedidos no navegador desktop/mobile. Essa validação visual permanece pendente nesta sessão.

## Relatórios — cobertura e roteiro de interface

Os testes de relatórios verificam os seis tipos, datas reais e limites de período, escopo por perfil, filtros combinados e exclusão de rascunhos/rascunhos cancelados. A integração usa PostgreSQL e verifica respostas JSON/PDF/CSV e auditoria; os testes de renderização verificam conteúdo, A4, paginação, células longas, calendário mensal e CSV com BOM, escape e neutralização de fórmulas. Esta etapa não acrescenta migration de schema.

1. Como administrador, gerar prévia dos seis tipos com registros reais do ambiente de teste. O horário semanal exige turma e até sete dias; o individual exige instrutor; o mensal exige datas do mesmo mês.
2. Repetir como coordenador e instrutor. Conferir restrição às próprias turmas/cadastro, inclusive com filtros combinados ou UUID recebido por navegação. Conta de instrutor sem vínculo não deve obter dados alheios.
3. Confirmar que rascunhos e rascunhos cancelados ficam fora de prévia, PDF e CSV para todos os perfis. Canceladas anteriormente públicas entram somente quando solicitado.
4. Usar os atalhos do calendário, carga e cadastros; conferir período e filtros, inclusive sala recebida do calendário. Alterar um filtro deve limpar o resultado anterior e exigir nova prévia.
5. Conferir paginação da prévia e exportação completa com mais de 20 linhas. Relatórios acima de 2.000 registros devem falhar com orientação para restringir a consulta, sem arquivo truncado.
6. Visualizar e baixar PDFs vazios, com texto longo e múltiplas páginas nas duas orientações. Conferir acentos, margens, cabeçalhos de tabela, rodapé e grade mensal seguida da relação completa.
7. Testar **Imprimir PDF** e o recurso **Abrir em nova aba** nos navegadores da unidade. Conferir CSV em planilha, preservando acentos, campos com aspas/quebras de linha e valores iniciados por caracteres de fórmula como texto.
8. Alterar filtros ou sair/trocar de sessão durante uma geração; a resposta anterior não deve reaparecer. Conferir mensagens de erro e navegação por teclado no desktop/mobile.

O roteiro de navegador, impressão e planilha ainda precisa ser executado na instalação final. Verificação técnica dos arquivos e testes da API não comprovam esses comportamentos visuais nem a execução do Compose.

## Painel e sequências — roteiro de verificação

O contrato de [planning.md](planning.md) orienta a revisão automatizada e manual. A existência de um cenário ou roteiro não significa que ele já passou; resultados e contagens da execução ficam exclusivamente em [validation.md](validation.md).

1. Consultar `/dashboard` como administrador, coordenador e instrutor. Conferir indicadores do PostgreSQL, restrição às próprias turmas/cadastro e painel zerado com alerta para instrutor sem vínculo. Rascunhos e rascunhos cancelados não devem aparecer para instrutor.
2. Conferir datas reais, bissexto e limites de 2020–2200; semana de segunda a domingo em Brasília, independentemente do fuso do computador. Contagens diárias usam o início civil da aula.
3. Conferir até oito próximas aulas ainda não encerradas no intervalo de 30 dias, até seis solicitações recentes combinadas e ausência de observações pessoais no resumo. Pendências não são recortadas pela semana.
4. Inserir impedimentos atuais sobre aulas existentes sem alterar essas aulas. O diagnóstico administrativo deve mostrar count/checked/totalCandidates/limited coerentes, examinar até 100 candidatas e não escrever no banco. Instrutor recebe count nulo, sem diagnóstico privado.
5. Gerar prévia de sequência autorizada por vínculo, sala, dias e janela. Conferir ordem cronológica, datas bissextas, término 24:00, carga adicional exata e última aula reduzida. Prévia não deve criar aulas, auditoria ou reserva.
6. Testar bloqueios, exceções aprovadas, disponibilidade, habilitação, dias/horários da turma, recursos e saldo de carga; datas incompatíveis devem ser identificadas sem detalhes de aulas alheias. Conferir que rascunhos reservam carga e canceladas liberam.
7. Testar período insuficiente e limite de 100 aulas. Proposta incompleta deve explicitar carga faltante e não fornecer confirmação. Carga adicional acima do saldo deve ser recusada.
8. Confirmar integralmente como DRAFT e PUBLISHED. Inserir conflito ou alterar disponibilidade/vínculo/carga após a prévia e confirmar que a falha não deixa aulas/auditorias parciais. Repetição e confirmações concorrentes da mesma prévia não podem duplicar a sequência.
9. Recusar token alterado, expirado, de outro usuário e sessão revogada; rejeitar campos que tentem substituir ocorrências ou autoria. Conferir Origin e ausência das ações para instrutor.
10. No navegador, conferir carregamento/erros do painel, seleção da referência, alertas, atalhos, formulário de sequência, datas não utilizadas e decisões explícitas de rascunho/publicação. Alteração de campos e troca de sessão devem descartar a prévia antiga. Falha de conexão na confirmação deve orientar a consultar o calendário antes de criar outra proposta.

Os ensaios visuais, impressão, Compose, reinício/recuperação e implantação/LAN permanecem pendentes na instalação final; a revisão automatizada não os substitui.

## Navegador automatizado — v0.9.0

Instale dependências com `npm ci`, prepare o PostgreSQL descartável `senac_www_test` com as migrations e execute `npm run build`. Instale Chromium com `npx playwright install chromium` (e dependências do sistema conforme seu SO), ou informe `CHROMIUM_PATH` para um Chromium instalado.

```sh
DATABASE_URL='postgresql://USUARIO:SENHA@localhost:5432/senac_www_test' npm run test:browser
# Opcional em Linux com Chromium do sistema:
# CHROMIUM_PATH=/usr/bin/chromium DATABASE_URL='...' npm run test:browser
```

Reserve portas 4000 e 5173 livres. O roteiro cria dados fictícios próprios e contas temporárias, inicia API compilada/Vite e encerra ambos no finally. Desativa suas contas preservando auditoria; não apaga dados. Nunca apontar a uma instalação real. Artefatos locais em `test-results/browser` são ignorados pelo Git.

O roteiro verifica login/painel, janela inválida sem gravação, prévia sem reserva, invalidação ao editar, publicação, foco por Tab e Escape no modal, seis relatórios novos com PDF/CSV, visualizador, viewport móvel, escopo do instrutor e revogação de sessão. Isso não cobre todos os campos de todos os formulários nem impressão física ou a rede da unidade.

## Exclusões — v0.9.1

A suíte `tests/integration/deletion.test.ts` possui 14 casos de integridade, autorização, histórico e concorrência de exclusão. O roteiro Chromium acrescenta cancelamento/confirmação nas sete listagens, mensagem de vínculo bloqueante e proteção da própria conta. Resultados executados em [validação de exclusões](validation-etapa-10.md). O navegador simula outro cliente por IP de documentação (192.0.2.3) para testar os perfis sem compartilhar a cota de requisições; a API de ensaio usa o mesmo limite de um salto confiável da topologia Compose.

## Curso e UCs — v0.9.2

Onze casos em `tests/integration/course-units.test.ts` cobrem cadastro conjunto, rollback, preservação de composição, validações e filtros. O roteiro Chromium inclui mostrar/ocultar senha, cancelamento sem gravação, criação/edição do curso e organização por curso em celular. Resultados em [validação v0.9.2](validation-etapa-11.md).

## Operação e app — v1.0.0

Roteiros novos: `tests/unit/improvements.test.ts`, integrações `improvements`, `backup-control` e `setup`; testes Python em `tests/installation`. O navegador cria banco dedicado com nome aleatório e o descarta; o usuário PostgreSQL de teste precisa de permissão para criar/remover esses bancos. Nunca apontar para produção.

```sh
# PowerShell instalado no PATH (ou PWSH_BIN para seu executável):
python tests/installation/check-installer.py
python tests/installation/check-backup-agent.py
# App (dependências próprias):
cd mobile
npm ci
npm run typecheck
npx expo install --check
npm run export
```

Resultados em [validation-etapa-12.md](validation-etapa-12.md). Exportar bundles não gera instaladores assinados nem substitui aparelhos reais.

## Assistente Linux

Execute `bash -n scripts/install.sh` e `python3 tests/installation/check-linux-installer.py`. O teste usa Docker simulado e não modifica o Docker do host. Veja [instalação Linux](linux.md) para o escopo e as verificações no equipamento final.

## Assistente Windows e descoberta do Docker

```powershell
python tests/installation/check-installer.py
pwsh -NoProfile -File tests/installation/check-windows-discovery.ps1 -RepositoryRoot (Get-Location).Path
```

O primeiro teste é executado em Linux com Python 3 e PowerShell 7 (`pwsh` no PATH ou variável `PWSH_BIN`), usando executáveis Docker simulados. O segundo testa descoberta fora do PATH, arquivos em pasta com espaços, registro/ProgramFiles simulados e WinGet simulado, sem instalar software. A rodada contém 15 cenários do assistente e 10 de descoberta/instalação opcional. Não cobre instalação real de WSL, WinGet ou Docker Desktop, execução dos atalhos `.cmd` ou reboot no Windows; execute o aceite no equipamento final. Os arquivos PowerShell evitam sintaxe exclusiva do PowerShell 7 para manter compatibilidade com Windows PowerShell 5.1.

## Painel, planejamento, importações e push

As integrações em `improvements.test.ts`, `dashboard.test.ts` e `push.test.ts` verificam importação de turmas/salas com vínculos/permissões/revalidação, diagnósticos por UC, escopo do instrutor, fila persistente, consentimento, revogação, privacidade, recibos/repetição e concorrência. O transporte Expo é simulado: nenhum token real é utilizado.

O teste de navegador cobre foco do instrutor e detalhes, aviso de duplicidade na importação de laboratório, turma por códigos e diagnóstico de janela incompatível. `npm run mobile:typecheck` e `npm run mobile:export` verificam o JavaScript nativo. Para validar notificações no aparelho, siga [configuração e aceite](instructor-planning-push.md).
## Correção de carga horária

Integrações de `lesson-lifecycle.test.ts` cobrem edição/exclusão de vínculos, escopo, concorrência, limites acadêmicos, preservação de aulas e de outros vínculos legados, confirmação e recuperação da equivalência. Execute com `academic.test.ts` e `deletion.test.ts` para conferir o validador compartilhado. O teste de navegador acrescenta os fluxos descritos em [carga horária](workload-edit.md).
## Cadastro completo pelo navegador

`npm run test:registration` parte de uma instalação vazia e cria os registros de negócio pelos formulários, sem seed de cadastros. Requer conexão de controle exclusiva `senac_www_test`, privilégios para banco temporário, build atualizado e Chromium. Confira [cenários, resultado e limitações](registration-validation.md).
