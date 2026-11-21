# Funcionamento de segunda a sexta-feira

Esta instalação passa a operar academicamente de segunda a sexta. A numeração civil é preservada: segunda=1 até sexta=5. Não renumerar registros antigos.

## Interface

- Calendário de aulas: exibições mensal/semanal/diária sem colunas de fim de semana.
- Painel inicial: resumo semanal de cinco dias, com intervalo de segunda a sexta; consultar o painel numa data de fim de semana não gera erro.
- Turmas, cadastro integrado no curso, sequências e planejamento de UCs: seleções restritas aos dias úteis.
- Disponibilidade de instrutores na web e no aplicativo: somente cinco dias oferecidos para novos períodos. Registros legados fora do funcionamento são identificados para revisão.
- Aulas e solicitações de remarcação: uma data fora do funcionamento gera mensagem de validação no formulário e também é rejeitada pelo servidor.
- Calendário mensal em PDF: cinco colunas. A relação detalhada e exportações preservam os registros históricos do período.

Os calendários nativos do navegador usados nos campos de data podem continuar mostrando o mês completo. Escolher uma data fechada para uma aula gera erro; não permite salvá-la. Datas de vigência da turma, consultas, feriados e afastamentos podem abranger dias corridos: não são reservas de aula.

## Regras no servidor

O backend valida dias úteis antes de criar, publicar ou remarcar aulas, inclusive aprovação de pedido e confirmação de plano. Uma liberação especial no calendário acadêmico não substitui a regra de fechamento do fim de semana. Os schemas da API e dos geradores rejeitam seleções com 0 ou 6. A importação de turmas usa o mesmo contrato.

Novas grades de disponibilidade usam dias 1 a 5. O cálculo de cobertura ainda consegue ler grades legadas de sete dias; assim, um período antigo de fim de semana não impede uma aula válida na segunda-feira. Essa compatibilidade de leitura não autoriza novos agendamentos no fim de semana.

O fim da aula é exclusivo: sexta-feira pode terminar às 24:00; uma aula não pode avançar para sábado. O dia é calculado no fuso de Brasília, não pelo dia UTC do instante.

## Preservação

Não há migration nem exclusão automática de dados. Grades, turmas, aulas e históricos anteriores não são apagados ou remarcados. A edição de uma turma com dias antigos permite remover explicitamente os dias fora do funcionamento; o servidor mantém a proteção contra mudanças que excluam aulas vinculadas. A consulta de aulas antigas pela API e pelos relatórios continua disponível, embora elas não tenham coluna no novo calendário de dias úteis. Um rascunho antigo no fim de semana precisa ser remarcado para poder ser publicado.

## Verificação e publicação

A validação cobre schemas, fuso civil, fim de semana recusado apesar de grades legadas, preservação/consulta de aulas antigas, calendário com cinco colunas e disponibilidade com valores 1–5. Os cenários anteriores de conflitos, permissões, disponibilidade e geração são executados com datas úteis; a CI Docker continua exigindo 360 horas em 120 aulas, agora sem fim de semana. Os contadores de trimestre são calculados pelas ocorrências propostas, não por 90 dias corridos.

Frontend, backend, API e mobile têm alterações reais. Banco/schema permanecem preservados. Infraestrutura fixa as revisões compatíveis, contém os testes e publica esta documentação em `senac-www-docs`.

## Atualizar no Kali/Linux

Na pasta da infraestrutura da instalação atual, execute um comando por vez e pare se houver erro:

```bash
git pull --ff-only origin main
bash scripts/bootstrap-repositorios.sh
python3 scripts/aplicar-manifesto.py --apply
bash scripts/install.sh --update --no-browser
```

O instalador exige backup e reconstrói os serviços. Preserve `.env`, senha efetiva do PostgreSQL e volumes. Não use `down -v`. Depois, recarregue o navegador com Ctrl+Shift+R. No app nativo, atualize o bundle/build ou reinicie o Expo com cache limpo, conforme a forma de distribuição usada; atualizar o Docker não atualiza um aplicativo já instalado.

Resultados locais: TypeScript web/API/backend e mobile, build integrado, 243 testes unitários, 358 testes de integração e 53 cenários de cadastro aprovados. As verificações remotas precisam estar aprovadas antes da promoção para `main`. O projeto continua sem comando de lint configurado.

A adoção da grade útil preserva aulas concluídas antigas fora do funcionamento e não exige alterar seu histórico. Uma reserva ainda em rascunho/publicada continua protegida: precisa ser remarcada ou cancelada antes de retirar seu dia da turma. Edições administrativas sem mudança de dias podem manter uma grade legada até a revisão explícita. Essa distinção foi verificada em 26 cenários focados de turmas, incluindo dois novos casos de preservação.
