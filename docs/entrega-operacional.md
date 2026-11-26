# Continuidade operacional e oito prioridades

Esta entrega altera frontend, backend, API e aplicativo e os integra pela infraestrutura. Não altera schema nem cria migration. Não aplica atualização à máquina da unidade automaticamente.

| Prioridade | Entrega e alcance |
| --- | --- |
| Mensagens antigas | Planejamento consulta `limits.maximumPlanningLessons` em `/calendar/options`; padrão do servidor 1.000, configuração de 1 a 5.000. Importação continua limitada a 100 registros por lote; são limites diferentes. |
| Piloto com a equipe | Tela **Piloto e operação** para coordenador/administrador: oito tarefas, medição de tempo, cliques, erros, ajuda, resultado explícito, persistência e CSV. Registros privados por usuário/unidade; exportar para consolidação. Nenhuma tarefa começa aprovada. A execução com pessoas reais e o aceite continuam dependentes da equipe. |
| O que falta nesta turma | Central mostra UCs sem responsável, habilitações/situações a revisar, ausência de disponibilidade em dia útil, sala padrão, saldo sem aulas e pedidos pendentes. Ações levam ao formulário ou filtro correto. Não é prova de que todos os horários estão livres; o planejamento valida conflitos. |
| Comparação | Confirmações mostram antes/depois dos campos aplicáveis em cadastros, turma, carga, usuário e remarcação. Senhas nunca são apresentadas; apenas indicação de redefinição. |
| Troca de horário | Assistente na turma consulta todas as aulas não canceladas, inclusive histórico protegido, e pagina as incompatíveis. Amplia a janela se necessário para permitir revisão, abre detalhes/remarcação e libera o padrão final somente após nova conferência. O servidor revalida versão, acesso e regras. |
| Estado de gravação | Web mantém estado e orientação para resultado indeterminado; oferece consulta e reconhecimento manual da conferência, sem alegar sucesso. App também distingue escrita sem resposta e bloqueia novas escritas até conferência explícita. Não há reenvio automático. Rascunho salvo e registro salvo continuam distintos. |
| App focado na aula | Próxima aula abre detalhes atuais com ações permitidas; mudanças recentes abrem a aula e pedidos abrem detalhes autorizados. Leitura da API confirma o acesso atual. |
| Operação e suporte | Página com atribuições por função e ficha CSV de titulares/substitutos/canais; manual e checklist de backup, atualização, incidentes e aceite. Titulares reais devem ser definidos pela unidade; não foram inventados nomes ou contratos. |

## Usar a troca guiada

1. Turmas → nome da turma → **Trocar horário com revisão**.
2. Escolher dias úteis e janela; **Revisar aulas afetadas** não grava.
3. Se necessário, **Ampliar janela para revisar aulas**; revisar antes/depois e confirmar. Isso não remarca aulas.
4. Abrir cada aula incompatível; ajustar pelo fluxo existente, com motivo e confirmação. Aulas realizadas são histórico protegido e podem impedir a mudança pretendida.
5. **Atualizar conferência** e **Aplicar novo padrão da turma**, quando não há incompatibilidade.

Cada gravação é individual e permanece confirmada se o assistente for fechado; não há rollback de um semestre nem remanejamento automático. Ampliação temporária não dispensa disponibilidade, habilitação ou ocupação de recursos. A prévia não reserva horários e não garante que a confirmação futura será aceita.

## Piloto e responsabilidade humana

Em **Piloto e operação**, informe revisão instalada, data, código do participante e perfil. Inicie/encerre medição ou registre tempo observado. Selecione resultado apenas após a tarefa real. Salve as observações, confirme e exporte CSV para discussão com a equipe. Dados de homologação devem ser fictícios e as observações não devem conter nomes completos, senhas ou informações pessoais.

[O roteiro do piloto](roteiro-piloto-usabilidade.md) e [o manual de operação e suporte](operacao-e-suporte.md) definem tarefas e encaminhamento. Testes automatizados e esta tela não representam um piloto realizado.

## Validação

A entrega inclui testes unitários para limites de janela e histórico, campos de comparação seguros e falhas de escrita no mobile; integração para escopo, piloto e troca guiada; navegador para pendências, expansão, remarcação, confirmação final, limite real, CSV e resposta incerta. As suítes existentes de cadastro, operação, autenticação e permissões também devem passar antes da integração em `main`.

Não há comando de lint configurado no frontend. Testes do aplicativo por TypeScript/exportação não substituem validação física em Android/iPhone pela equipe. Falhas de conexão no banco de testes devem ser corrigidas no ambiente e os testes repetidos; não contam como aprovação.
