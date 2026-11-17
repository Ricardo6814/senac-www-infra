> Atualização v0.9.0: [busca automática de horários e salas](automation.md) e [relatórios administrativos](reports.md) implementados. As descrições de versões anteriores abaixo devem ser lidas com esse complemento. Ensaios atuais em [validação v0.9.0](validation-etapa-9.md); instalação real em [aceite](acceptance.md).

# Painel e sequências semanais — v0.8.0

O painel inicial resume os dados reais do PostgreSQL conforme o perfil. O calendário também permite preparar uma sequência de aulas nos dias e na janela semanal escolhidos. A prévia precisa ser revisada e confirmada; ela não altera a agenda nem reserva horários.

Esta etapa usa as tabelas e a auditoria existentes, sem nova migration. Ela implementa recorrência em janela fixa. Na v0.9.0, a opção de busca automática amplia a recorrência descrita aqui; veja automation.md. Os ensaios da instalação real continuam dependentes do equipamento final.

## Escopo de acesso

| Perfil | Painel | Criar sequência |
|---|---|---|
| Administrador | Dados de todas as turmas | Qualquer vínculo autorizado pelas regras acadêmicas |
| Coordenador | Turmas sob sua coordenação e indicadores relacionados | Somente vínculos das próprias turmas |
| Instrutor | Próprio cadastro, aulas públicas e solicitações autorizadas | Não permitido |

Uma conta de instrutor sem cadastro acadêmico vinculado recebe painel zerado e orientação para procurar a administração. Seu painel não recebe rascunhos, rascunhos cancelados ou o diagnóstico administrativo de conflitos. Alterar a data de referência não amplia permissões.

## Painel inicial

A data de referência é um dia civil em `America/Sao_Paulo`, entre 2020 e 2200. Por padrão usa a data atual de Brasília. Na interface, **Data de referência** muda o período, **Hoje** volta à data atual e **Atualizar** consulta novamente o banco. O resumo semanal sempre cobre segunda a domingo da semana que contém essa referência. Seus dias abrem o calendário; as próximas aulas permitem consultar **Detalhes**.

| Indicador | Significado |
|---|---|
| Instrutores | Total no escopo, com quantidade de ativos separada |
| Cursos e turmas ativos | Cadastros ativos relacionados ao escopo |
| UCs | Unidades curriculares no escopo, sem filtro adicional de status |
| Aulas na data/semana | Aulas cujo início local está naquele dia ou semana |
| Indisponibilidades/alterações pendentes | Solicitações pendentes visíveis ao perfil |
| Canceladas na semana | Aulas canceladas com início local na semana |
| Reagendadas na semana | Aulas com `rescheduleCount > 0`, contadas uma vez cada |

Para administração/coordenação, as aulas agendadas incluem rascunhos, publicadas e realizadas. Para instrutor, incluem somente publicadas e realizadas. Canceladas ficam separadas; uma aula reagendada também pode constar como cancelada. Esses indicadores não são somados como categorias mutuamente exclusivas.

O mini calendário contém os sete dias e suas contagens de agendadas, canceladas e reagendadas. A lista de próximas aulas traz até oito aulas ainda não encerradas, com início nos 30 dias a partir da data de referência. O resumo de solicitações reúne até seis registros mais recentes, por data de criação, de indisponibilidade e alteração de aula; motivos pessoais, contatos e observações de revisão não aparecem nele. Esses registros recentes e as pendências não são limitados à semana de referência.

Os alertas orientam a consultar solicitações, bloqueios acadêmicos ou aulas que precisam de revisão. Nenhum alerta aprova pedido, cancela, reagenda ou publica aula automaticamente.

### Verificação administrativa de impedimentos

Somente administração/coordenação recebe esse diagnóstico. O painel revalida as primeiras 100 aulas em rascunho/publicadas, ordenadas por início e ID, cujo início está na semana escolhida e cujo fim ainda não passou. Usa as regras acadêmicas atuais, excluindo a própria aula da comparação de ocupação/carga.

A verificação informa o primeiro impedimento retornado pela validação de cada aula. Não percorre todas as combinações possíveis de problemas daquela aula. O retorno explicita:

- `count`: quantidade de aulas verificadas que apresentaram impedimento;
- `checked`: quantidade de aulas examinadas;
- `totalCandidates`: total de aulas candidatas no escopo e na semana;
- `limited`: se há candidatas além do limite examinado;
- `issues`: identificações das aulas autorizadas e mensagens de revisão, sem detalhes de aulas conflitantes fora do escopo.

Um resultado zero significa que não foi encontrado impedimento nas aulas examinadas. O número observado não certifica ausência de todos os conflitos do planejamento. Instrutores recebem `count: null`, sem lista de problemas privados. O diagnóstico é somente de consulta e não altera histórico, auditoria ou aulas.

## Preparar uma sequência

No **Calendário**, administração/coordenador autorizado usa **Criar sequência**:

1. Selecione a turma, o vínculo de UC com instrutor e a sala.
2. Defina data inicial, data limite, dias da semana e uma janela de início/fim para todos esses dias.
3. Informe a **carga adicional**, em horas de relógio e minutos. O botão **Usar esta carga** permite preencher os minutos ainda não planejados consultados no painel de carga.
4. Clique em **Gerar prévia da sequência** e revise todas as datas e durações propostas. Consulte também as datas não utilizadas e seus motivos.
5. Se a carga foi completada, escolha **Salvar sequência em rascunho** ou **Publicar sequência**. A opção escolhida é aplicada a todas as aulas dessa confirmação.

A carga adicional é o que será acrescentado agora, e não a carga total do vínculo nem uma meta de horas realizadas. Aulas existentes não canceladas, inclusive rascunhos e realizadas, já reservam parte da carga prevista. Solicitar mais que o saldo ainda não planejado retorna erro antes da proposta.

### Datas, horários e limites

| Campo da API | Regra |
|---|---|
| `assignmentId` | UUID do vínculo de turma, UC e instrutor; define esses três registros |
| `roomId` | UUID da sala usada por toda a sequência |
| `startsOn`, `endsOn` | Datas reais de 2020 a 2200, inclusivas; intervalo de 1 a 366 dias |
| `weekdays` | De 1 a 7 dias distintos: 0 domingo, 1 segunda, até 6 sábado |
| `startMinute` | Minuto local de início, inteiro entre 0 e 1439 |
| `endMinute` | Minuto local final, inteiro entre 1 e 1440, posterior ao início |
| `targetMinutes` | Carga adicional inteira entre 1 e 144.000 minutos, limitada ao saldo disponível |

Cada ocorrência ocupa o mesmo dia civil de Brasília. O término 1440 corresponde a `24:00`, meia-noite exclusiva do próximo dia. Os dias/horários da turma, sua vigência, cadastros ativos, habilitação, disponibilidade semanal, exceções aprovadas, bloqueios acadêmicos, conflitos de recursos e carga continuam obrigatórios. Um dia especial não ignora as demais regras.

O serviço percorre as datas em ordem cronológica, apenas nos dias da semana escolhidos. Datas incompatíveis ficam em `skipped`, com tipo e mensagem do impedimento. A mesma janela e sala são mantidas; o serviço não tenta outro horário ou recurso automaticamente. A geração para quando completa a carga, termina o período ou alcança 100 aulas propostas.

A última aula é encurtada quando necessário para completar exatamente a carga adicional. Exemplo: uma carga de 450 minutos numa janela de 180 minutos resulta em aulas de 180, 180 e 90 minutos, se houver datas compatíveis suficientes.

Se faltar carga, a prévia mostra `missingMinutes`, `complete: false`, `canConfirm: false` e `planToken: null`. Essa proposta incompleta não pode ser gravada. Amplie o período ou ajuste dias, janela, sala ou carga e gere outra prévia.

### Confirmar e consultar o resultado

A prévia completa recebe UUID próprio e plano assinado com validade de dez minutos. O plano é vinculado ao usuário, versão da sessão, parâmetros e identidade do vínculo acadêmico. Ele não é uma reserva nem garantia de que as condições permanecerão iguais até a confirmação.

Na confirmação o servidor verifica o plano e a autorização atual, revalida cada aula e grava toda a sequência numa única transação. Se disponibilidade, bloqueios, recursos, carga ou vínculo mudaram, a gravação é recusada integralmente. Não ficam aulas ou auditorias parciais da tentativa. Gere nova prévia e revise o resultado atual.

Uma confirmação concluída registra `LESSON_CREATED` por aula e `LESSON_SERIES_CREATED` para o UUID da prévia. Esse registro também impede confirmar duas vezes a mesma proposta, inclusive depois de cancelar suas aulas. Rascunhos reservam recursos/carga e permanecem ocultos ao instrutor; publicadas ficam disponíveis na agenda autorizada e nas exportações conforme as regras de [relatórios](reports.md).

As aulas criadas são registros individuais, sujeitos aos fluxos existentes de publicação, reagendamento, cancelamento e conclusão. Esta versão não oferece edição coletiva ou reabertura de uma sequência. Alterar os campos do formulário ou trocar de sessão invalida a prévia apresentada. Se a resposta de confirmação não chegar por falha de conexão, atualize o calendário para verificar o resultado antes de gerar outra proposta.

## API

Base `/api/v1`. Todas as rotas exigem sessão válida; POST exige também Origin autorizado.

| Método | Rota | Resposta |
|---|---|---|
| GET | `/dashboard?date=2094-06-10` | `DashboardDocument` no escopo do perfil |
| POST | `/lessons/series/preview` | 200 com ocorrências, datas não utilizadas e plano confirmável quando completo |
| POST | `/lessons/series/confirm` | 201 `{items,count,totalMinutes,previewId}` |

Exemplo de corpo de prévia; substitua os UUIDs descritivos por vínculos reais:

```json
{
  "assignmentId": "UUID_DO_VINCULO",
  "roomId": "UUID_DA_SALA",
  "startsOn": "2094-06-01",
  "endsOn": "2094-06-30",
  "weekdays": [1, 3],
  "startMinute": 1140,
  "endMinute": 1320,
  "targetMinutes": 450
}
```

A resposta de prévia inclui `previewId`, `expiresAt`, `input`, `occurrences`, `skipped`, `requestedMinutes`, `proposedMinutes`, `missingMinutes`, `complete`, `canConfirm` e `planToken`. A confirmação envia somente `planToken` e `status`, como `DRAFT` ou `PUBLISHED`; não aceita uma lista de datas arbitrárias no corpo.

Token malformado/adulterado retorna `422`; expirado ou já confirmado, `409`; de outro usuário, `403`; sessão inválida/revogada, `401`. Campos desconhecidos e parâmetros inválidos retornam `422`. Alteração incompatível entre prévia e confirmação retorna conflito sem gravação parcial. Swagger em `/api/docs` descreve os schemas.

## Verificação e limites da entrega

As suítes e roteiros de revisão estão em [testing.md](testing.md); contagens e resultados executados ficam em [validation.md](validation.md). Navegação no painel, formulário/modal, impressão, execução do Compose, recuperação e implantação na LAN ainda exigem os ensaios da instalação final. Painel e recorrência não tornam o MVP completo por si só.
