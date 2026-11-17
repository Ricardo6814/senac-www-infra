# Manual do administrador

1. Instale conforme [instalação](installation.md) e [HTTPS](https.md). Crie a conta inicial pelo seed com senha própria; o seed não redefine senhas existentes.
2. Em **Usuários**, crie coordenadores e instrutores. Vincule cada conta de instrutor ao cadastro acadêmico correto. Alterar senha, perfil ou ativação revoga sessões. Não compartilhe contas.
3. Cadastre UCs, cursos e sua ordem de UCs, instrutores com habilitações e salas com capacidade/recursos. Desative registros pela edição para preservar seus vínculos.
4. Cadastre turmas com vigência, dias, horários, coordenadores, UCs, instrutores e cargas. Atribuir um coordenador define seu escopo de acesso.
5. Configure o calendário acadêmico, disponibilidade e revisão de solicitações. Aprovar uma indisponibilidade não cancela aulas existentes: consulte as aulas afetadas e faça o reagendamento necessário.
6. Revise propostas automáticas antes de publicar. Verifique os recursos físicos da sala; a escolha automática considera somente as salas autorizadas na solicitação. Consulte [automação](automation.md).
7. Use relatórios de disponibilidade, indisponibilidades e impedimentos para revisão administrativa. Eles não exportam contatos, motivos pessoais ou observações de solicitações. O diagnóstico informa o primeiro impedimento de cada aula examinada.
8. Confira o backup diário, mantenha cópia em disco separado e ensaie recuperação mensal em banco novo. Consulte [backup e recuperação](backup.md).
9. Conclua e assine o [roteiro de aceite](acceptance.md) com TI e coordenação. Registre incidentes, atualização de versões e renovação de certificado. Antes de atualizar, valide o backup e preserve imagens anteriores.

Detalhes das telas estão no [manual de uso](user-manual.md). Não publicar API/PostgreSQL na rede ou usar dados reais no banco de teste.

## Exclusão de cadastros

A v0.9.1 acrescenta **Excluir** nas listagens autorizadas, com confirmação explícita. Cadastros com uso/vínculos protegidos devem ser desativados pela edição. Consulte as [regras de exclusão](deletion.md), inclusive restrições de própria conta e usuários com histórico de acesso.

## Curso e UCs — v0.9.2

Use **Cadastrar nova UC** dentro do cadastro/edição do curso. As UCs novas são salvas junto com o curso; cancelar descarta os rascunhos. A listagem de UCs possui grupos por curso e filtro de curso/sem vínculo. Detalhes em [course-units.md](course-units.md).

## Operação v1.0.0

Consulte [operação e melhorias](improvements.md): primeiro acesso, painel de backup, auditoria, importação CSV e planejamento das UCs. O acesso a backups/auditoria é administrativo; importação e planejamento exigem administração/coordenação no escopo. O [app Android/iPhone](../mobile/README.md) utiliza as mesmas permissões.
