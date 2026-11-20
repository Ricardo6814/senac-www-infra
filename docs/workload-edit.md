# Corrigir e excluir vínculos na carga horária

Na tela **Carga horária**, administradores e coordenadores autorizados têm ações por vínculo de UC, turma e instrutor. Instrutores continuam apenas consultando seus próprios indicadores.

## Carga que aparece como 1 h

O formulário de turma usava 60 minutos ao adicionar uma UC e não substituía esse valor ao selecionar o cadastro. A seleção agora carrega a carga da UC escolhida. Abrir uma turma já cadastrada preserva os valores existentes; não há correção automática em massa, pois uma carga reduzida pode ter sido intencional.

Para corrigir um vínculo existente:

1. Filtre a turma em **Carga horária** e clique em **Editar** na linha da UC.
2. Informe **Horas previstas** e **Minutos adicionais**. Por exemplo, 20 horas e 30 minutos equivalem a 1.230 minutos, ou 20,5 h de relógio.
3. Confira o total e salve. A lista e os indicadores são atualizados sem alterar a duração das aulas.

A carga precisa ser positiva, respeitar a carga cadastrada na UC e a soma permitida pelo curso, e não pode ser menor que as aulas já planejadas ou realizadas. Vínculos antigos podem ser corrigidos individualmente, sem sobrescrever os demais. Se o próprio cadastro da UC estiver com 1 h incorretamente, corrija-o em **Unidades curriculares** antes de ajustar o vínculo da turma.

O instrutor pode ser substituído por outro ativo/habilitado somente quando não há aulas registradas. Quando há aulas, o campo fica bloqueado, mas a carga prevista pode ser corrigida dentro das regras. Alterações simultâneas no mesmo vínculo são recusadas se os valores anteriores já tiverem mudado; atualize a lista e revise antes de tentar novamente.

## Excluir

**Excluir** abre uma confirmação que identifica a UC, a turma, o instrutor e a carga. **Cancelar** não modifica dados. **Confirmar exclusão** remove somente o vínculo; a UC, o curso, a turma e os demais vínculos permanecem cadastrados.

Qualquer aula registrada, inclusive rascunho ou cancelada, impede excluir o vínculo. O botão fica desabilitado com a explicação; a API também bloqueia a operação. Não há exclusão de aulas ou histórico por esse caminho. Use **Ver aulas** para abrir o calendário já filtrado pela turma e instrutor, no período de uma aula desse vínculo. A correção/cancelamento de aulas segue as permissões e regras de histórico existentes; aulas realizadas não podem ser apagadas por esta tela.

## Horas calculadas e equivalência

**Previstas** vêm do vínculo da turma. **Planejadas**, **publicadas**, **realizadas** e **canceladas** são calculadas pelos registros de aula; não são valores digitados nesta tela. Horas de relógio sempre usam 60 minutos. A conversão em horas-aula usa a equivalência configurada pela unidade e não altera os minutos reais.

Se a equivalência estiver ausente, a tela informa o erro e apresenta ao administrador um campo vazio para cadastrar explicitamente os minutos por hora-aula (1–120). Salvar reestabelece a configuração e atualiza os indicadores; nenhuma equivalência institucional é presumida automaticamente.

## API e verificação

`PATCH /workload/{id}` recebe `expectedMinutes`, `instructorId`, `previousExpectedMinutes` e `previousInstructorId`. `DELETE /workload/{id}` recebe os dois valores anteriores. As operações exigem sessão, origem autorizada para cookie, escopo da turma, validação dentro de transação e auditoria `WORKLOAD_UPDATED`/`WORKLOAD_DELETED`. Não exigem migration nova.

Foram executados TypeScript, build da aplicação, 162 testes unitários e 78 integrações direcionadas (ciclo de aulas/carga, cadastros e exclusão). Os 30 cenários de navegador passaram; a rodada verifica o preenchimento da UC sem o padrão de 1 h, edição 1 h → 10 h, exclusão com cancelar/confirmar, bloqueio por aulas e acesso ao calendário filtrado, perfil instrutor sem botões de escrita e recuperação da equivalência ausente. Homologação na instalação do usuário continua necessária.

Evidências: [navegador](evidence/completion/workload-browser-results.json) e [resumo de validação](evidence/completion/workload-validation.json).
