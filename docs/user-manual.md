# Manual — v0.8.0
## Entrar e sair
Abra o endereço da unidade; informe e-mail e senha cadastrados. Sem conta ou senha esquecida: procure a administração. Mensagem de credenciais inválidas não distingue conta inexistente/inativa. Após repetidas falhas, aguarde 15 minutos. Sessão expira em 30 minutos por padrão.

Início mostra nome, perfil e painel acadêmico. Datas DD/MM/AAAA e horários de 24h no fuso America/Sao_Paulo. Sair encerra todas as sessões da conta; se o servidor estiver indisponível, a tela informa que não foi possível confirmar logout.

## Painel inicial

Em **Início**, consulte os indicadores reais do seu escopo, o resumo da semana de segunda a domingo, próximas aulas, solicitações recentes e alertas. **Data de referência** usa Brasília e começa no dia atual; **Hoje** retorna à data atual e **Atualizar** consulta novamente o banco. Selecione um dia do resumo para abrir o calendário; **Detalhes** consulta uma próxima aula. Administrador tem visão global, coordenador vê suas turmas e instrutor vê o próprio cadastro e a agenda pública. Conta de instrutor sem vínculo recebe orientação para procurar a administração.

As próximas aulas mostram até oito registros ainda não encerrados nos 30 dias a partir da referência; as solicitações mostram até seis registros recentes. Administração/coordenação também recebe uma verificação de até 100 aulas futuras da semana. Confira quantas foram examinadas e se o limite foi atingido. O indicador conta aulas que precisam de revisão entre as examinadas; ele não certifica ausência de todos os conflitos. O painel não altera aulas ou decide solicitações automaticamente.

## Administrador
Menu Usuários lista contas reais do PostgreSQL. Novo usuário pede nome, e-mail, perfil e senha de 14+ caracteres. Editar permite nome, perfil, conta ativa e nova senha opcional. Campo vazio mantém senha atual. E-mail não é alterável. Sua própria conta não pode ser desativada ou rebaixada. Ao alterar sua senha, entre novamente. Distribua credenciais pelo canal autorizado da unidade.

Ativar/desativar, trocar perfil ou redefinir senha revoga sessões daquele usuário. Perfil Instrutor aqui é uma conta de acesso; o administrador pode vinculá-la ao cadastro acadêmico em Instrutores.

Menu Ambiente consulta API/PostgreSQL reais. Verificar conexão repete a consulta; Documentação da API abre Swagger.

## Cadastros acadêmicos
Menus Instrutores, Cursos, Unidades curriculares, Turmas e Salas possuem pesquisa, filtro por status e paginação. Cadastrar abre formulário; Editar permite atualizar os campos ou desativar, mantendo registros e vínculos.

Cadastre primeiro as UCs, depois associe-as aos cursos definindo ordem. Em Instrutores selecione UCs habilitadas. Administrador pode vincular conta de acesso com perfil Instrutor. Carga dos cursos/UCs é informada em horas de relógio e gravada em minutos inteiros; vínculos da turma usam minutos explícitos.

Na turma escolha curso, datas, dias, horários, sala e responsáveis por UC. Somente UCs daquele curso e instrutores habilitados são aceitos. O administrador define coordenadores autorizados. Não remova uma habilitação ou UC já usada por turma; para vínculos com aulas registradas há bloqueios adicionais para preservar histórico.

Sala padrão e dias habituais são configurações da turma; ainda não criam aulas ou reservas. Consulte [manual dos cadastros](catalogs.md) para detalhes.

## Coordenador
Pode cadastrar/editar instrutores, cursos e UCs, consultar salas e gerenciar apenas suas turmas. Criar turma concede automaticamente acesso ao coordenador criador. Administração de contas, vínculo de conta ao instrutor e gestão de salas continuam restritos ao administrador.

## Instrutor
Pode entrar, consultar perfil e sair. Com a conta vinculada ao cadastro acadêmico, pode consultar/alterar sua disponibilidade semanal, criar solicitações de indisponibilidade e acompanhar a análise. Não pode aprovar solicitações nem acessar dados de outros instrutores ou catálogos administrativos. O menu Calendário mostra somente suas aulas publicadas, realizadas ou canceladas; rascunhos ficam reservados à coordenação.

A conta inicial é criada pelo seed, sem senha padrão. Cadastro público e recuperação de senha por e-mail não existem. A implantação e o aceite no equipamento final permanecem pendentes.

## Disponibilidade, ausências e notificações
Disponibilidade: selecione o instrutor autorizado, informe períodos por dia e salve. Múltiplos períodos e horários consecutivos são permitidos; fim 24:00 encerra o dia. Para remover todos os períodos, confirme a grade vazia no formulário. A alteração gera avisos quando há aulas futuras fora da nova grade e não altera essas aulas.

Solicitações: Nova solicitação exige instrutor ativo, datas/horas de Brasília e motivo; observações são opcionais. Registro começa pendente. Detalhes mostra aulas afetadas; administrador/coordenador no escopo pode aprovar ou rejeitar explicitamente com observação opcional. Quem lança administrativamente pode confirmar a própria solicitação se tiver perfil/escopo de revisão. O instrutor nunca aprova.

Notificações: acompanhe avisos e resultados da própria conta e marque como lidos. O badge do menu exibe a contagem real de não lidas. Mensagens de aviso não mostram motivos pessoais. Datas exibidas seguem DD/MM/AAAA e horários de 24h em America/Sao_Paulo.

Conta de instrutor sem vínculo mostra orientação para procurar administração. Coordenador consulta grades de todos, mas somente altera e avalia solicitações dos instrutores atribuídos às suas turmas ativas. Mais detalhes em [availability.md](availability.md).

## Calendário de aulas
Use Mês, Semana ou Dia e os filtros de turma, curso, instrutor, sala e situação. Os horários seguem Brasília independentemente do fuso do computador. A grade diária/semanal inclui 00:00–24:00 com rolagem interna e uma faixa para bloqueios do dia inteiro. Clique na aula para consultar curso, UC, instrutor, sala, duração, situação e versão.

Administrador/coordenador autorizado: Nova aula exige turma ativa com vínculo de UC/instrutor, sala, data e horários. Rascunho reserva os recursos sem aparecer ao instrutor. Escolher Publicada e confirmar publica diretamente; detalhes de rascunho permitem Confirmar publicação. O servidor revalida conflitos, disponibilidade, bloqueios e carga a cada gravação/publicação. Erros mostram o motivo e, quando autorizado, a aula conflitante. Recarregue dados antes de tentar novamente após conflito de versão.

Instrutor: calendário somente de consulta das próprias aulas, sem rascunhos ou botões administrativos. Conta sem cadastro vinculado não recebe aulas de terceiros.

### Sequências semanais

Administrador/coordenador autorizado: use **Criar sequência** no calendário para repetir aulas nos dias e na janela semanal definidos. Selecione turma, UC/instrutor, sala, período de até 366 dias, dias da semana e horários. Informe a **carga adicional** que deseja acrescentar; **Usar esta carga** preenche o saldo ainda não planejado. Rascunhos existentes também reservam esse saldo.

Clique em **Gerar prévia da sequência**. Confira as datas propostas e as não utilizadas, com seus motivos. A última aula pode ser mais curta para completar a carga exata. São propostas no máximo 100 aulas; se faltar carga, ajuste os parâmetros e gere outra prévia. Uma proposta incompleta não pode ser confirmada.

Escolha **Salvar sequência em rascunho** ou **Publicar sequência**. A prévia expira em dez minutos e não reserva recursos. O servidor revalida tudo e grava todas as aulas ou nenhuma. Alterar filtros exige nova prévia; se a resposta da confirmação não chegar, confira o calendário antes de tentar criar outra sequência. As aulas criadas são individuais; não há edição coletiva da sequência nesta versão. Detalhes em [planning.md](planning.md).

## Calendário acadêmico
Todos consultam; somente administrador cadastra/edita feriados, recessos, eventos, bloqueios e dias letivos especiais. Datas incluem o primeiro e último dia. Permitir agendamentos libera o dia fora dos habituais, mas ainda exige disponibilidade/horários e ausência de conflitos. Um bloqueio que não permite agendamentos prevalece sobre permissões de outro registro.

As aulas existentes são preservadas; alertas apontam as futuras afetadas e avisos são gerados aos envolvidos. Reagendar, cancelar e registrar realização estão disponíveis nos detalhes, conforme perfil e situação. As sequências semanais também respeitam bloqueios e dias especiais; não procuram janelas alternativas automaticamente. Consulte [calendar.md](calendar.md).

## Alterações de aula e histórico
Nos detalhes, o coordenador autorizado ou administrador pode Reagendar uma aula em rascunho/publicada, com nova data/horário e sala opcional. Informe o motivo e confirme. Todas as regras são verificadas; conflito ou versão antiga não grava alteração parcial. A aula mantém seu ID, UC e instrutor. Antes/depois e responsável ficam no histórico permanente.

Cancelar exige motivo, mantém a aula como cancelada e libera recursos/carga planejada. Um rascunho cancelado continua oculto ao instrutor. Registrar realização só aparece para aula publicada já encerrada e confirma que ela foi ministrada. Aulas realizadas/canceladas não podem ser reabertas ou alteradas nesta versão.

Instrutor: Solicitar alteração propõe data/horário futuros para sua aula publicada. A proposta não muda a agenda imediatamente. Em Alterações de aulas, consulte o andamento. Administrador/coordenador autorizado compara atual/proposto e aprova ou rejeita. Se a aula mudou, a proposta deve ser rejeitada e uma nova pode ser apresentada; conflitos de agenda mantêm a proposta pendente sem reagendar.

## Carga horária
Para corrigir a carga prevista, use **Editar** na linha da UC e informe horas e minutos. **Excluir** remove somente vínculos sem aulas, com confirmação. **Ver aulas** abre o calendário filtrado para revisar os lançamentos. Essas ações de escrita são exclusivas da administração e da coordenação autorizada; veja [regras e correção do padrão de 1 h](workload-edit.md).

O painel mostra valores reais do PostgreSQL por turma, UC e instrutor. Planejadas incluem rascunhos, publicadas e realizadas; publicadas incluem publicadas/realizadas; realizadas contam apenas confirmações de aula ministrada. Canceladas ficam separadas. Restantes são previstas menos realizadas; não alocadas são previstas menos planejadas. Instrutores não veem os rascunhos nesses números.

As colunas apresentam horas de relógio e a conversão em horas-aula. Somente administrador configura minutos por hora-aula (1–120). A configuração não altera os horários reais nem o histórico. Consulte [rescheduling.md](rescheduling.md).

## Relatórios, arquivos e impressão

Abra **Relatórios** para consultar horário semanal de turma, agenda individual de instrutor, calendário mensal, carga horária, alterações ou planejamento publicado. Os botões **Exportar PDF** do calendário, carga e cadastros abrem essa central com o contexto preenchido; o calendário preserva seu período e filtros, inclusive sala.

1. Escolha o tipo e as datas inicial/final, inclusivas em horário de Brasília. O intervalo pode ter até 366 dias. Horário semanal exige turma e no máximo sete dias; calendário mensal exige datas do mesmo mês. Na agenda individual, selecione o instrutor.
2. Se necessário, selecione turma, instrutor, curso, UC, sala e orientação. Clique em **Gerar prévia** para consultar a tabela. A prévia mostra 20 linhas por página.
3. Use **Visualizar PDF**, **Baixar PDF** ou **Exportar CSV**. Os arquivos incluem todas as linhas do relatório, independentemente da página consultada. Acima de 2.000 registros, reduza o período ou aplique mais filtros.
4. Na visualização, use **Imprimir PDF**. Se a janela de impressão não abrir, use **Abrir em nova aba** e o controle de impressão do navegador ou `Ctrl+P`.

Todos os perfis exportam somente aulas publicadas e realizadas. A opção de incluir canceladas acrescenta apenas aulas anteriormente públicas; rascunhos e rascunhos cancelados permanecem excluídos. Administrador consulta todas as turmas, coordenador somente suas turmas e instrutor somente o próprio cadastro. A conta de instrutor precisa ter o vínculo acadêmico configurado.

Ao alterar um filtro, gere novamente a prévia antes de exportar. O relatório de carga considera aulas públicas apenas no período escolhido e compara as realizadas com a carga total prevista do vínculo. Por isso pode diferir do painel interno, que considera outros períodos e inclui rascunhos para administração/coordenação. No relatório de alterações, o período filtra a data da alteração, não a data da aula.

O PDF usa A4, inclui emissão e número das páginas e, no calendário mensal, apresenta a grade seguida da relação completa. O CSV usa UTF-8 com BOM e separador ponto e vírgula; na importação pela planilha, escolha esses parâmetros se necessário. Campos que poderiam ser tratados como fórmula são exportados como texto.

Os arquivos são gerados localmente. A visualização e a impressão dependem do navegador; esses ensaios ainda precisam ser realizados na instalação final. Consulte [reports.md](reports.md) para regras, formatos e exemplos.

## Versão 0.9.0

A criação de sequência também oferece [busca automática de horários e salas](automation.md). A central possui doze documentos, incluindo os [relatórios administrativos](reports.md). Consulte os manuais do [administrador](admin-manual.md), [coordenador](coordinator-manual.md) e [instrutor](instructor-manual.md), e o [aceite da instalação](acceptance.md).

## Exclusão de cadastros

A v0.9.1 acrescenta **Excluir** nas listagens autorizadas, com confirmação explícita. Cadastros com uso/vínculos protegidos devem ser desativados pela edição. Consulte as [regras de exclusão](deletion.md), inclusive restrições de própria conta e usuários com histórico de acesso.

## Curso e UCs — v0.9.2

Use **Cadastrar nova UC** dentro do cadastro/edição do curso. As UCs novas são salvas junto com o curso; cancelar descarta os rascunhos. A listagem de UCs possui grupos por curso e filtro de curso/sem vínculo. Detalhes em [course-units.md](course-units.md).

## Operação v1.0.0

Consulte [operação e melhorias](improvements.md): primeiro acesso, painel de backup, auditoria, importação CSV e planejamento das UCs. O acesso a backups/auditoria é administrativo; importação e planejamento exigem administração/coordenação no escopo. O [app Android/iPhone](../mobile/README.md) utiliza as mesmas permissões.
