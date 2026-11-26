# Busca automática de propostas — v0.9.0

No **Calendário**, abra **Criar sequência** e marque **Buscar horários e salas alternativos**. Informe turma/UC, período, dias permitidos, janela de início/fim, carga adicional, duração por aula e intervalo entre tentativas. A sala principal é obrigatória; até nove salas alternativas podem ser selecionadas. Confira capacidade, recursos e adequação pedagógica das salas escolhidas.

A busca é determinística: percorre datas e horários em ordem crescente, usando o intervalo informado a partir do início da janela. Em cada horário tenta a sala principal e depois as alternativas na ordem enviada. Propõe no máximo uma aula por dia e respeita o limite técnico configurado no servidor, consultado pela interface. O padrão é 1.000 aulas por plano; `PLANNING_MAX_LESSONS` aceita de 1 a 5.000. Não é um otimizador global e não rearranja aulas existentes. Se a carga não couber, a interface informa o saldo ausente e impede a confirmação; ajuste o período, os dias, as salas ou a janela.

A duração por aula deve caber na janela. A última aula pode ser menor para completar a carga exata. São usados minutos de relógio, não uma conversão implícita de hora-aula. Exemplo: 140 minutos, com duração de 60, geram 60 + 60 + 20 em três datas compatíveis.

A tela exibe o limite da instalação a partir de `/calendar/options`, sem fixar 100 aulas no texto. Se a consulta falhar, informa a falha e mantém a validação do servidor.

## Regras e segurança

Cada proposta respeita os dias e horários permitidos da turma, sua vigência, habilitação e disponibilidade do instrutor, indisponibilidades aprovadas, calendário acadêmico, ocupação de turma/instrutor/sala e saldo de carga. Cancelamentos liberam reservas; rascunhos também reservam recursos. A busca não revela aulas ou observações pessoais de outros escopos.

Gerar prévia não grava nem reserva aulas. Revise data, horário, duração e **sala de cada ocorrência**, então escolha salvar em rascunho ou publicar. A prévia assinada dura dez minutos e pertence ao usuário e à sessão que a gerou. Mudar qualquer parâmetro descarta a prévia apresentada.

A confirmação revalida cada ocorrência e sua sala sob os mesmos bloqueios das demais escritas acadêmicas. Se qualquer condição tiver mudado, toda a transação é revertida. A confirmação repetida é recusada. Aulas e conjunto são auditados. Somente aulas publicadas ficam disponíveis ao instrutor e às exportações de aulas.

## API

A busca reutiliza `POST /api/v1/lessons/series/preview`, acrescentando ao corpo existente:

```json
{
  "alternatives": {
    "roomIds": ["UUID_DA_SALA_ALTERNATIVA"],
    "durationMinutes": 60,
    "stepMinutes": 15
  }
}
```

`roomIds` aceita de zero a nove UUIDs distintos; a sala principal continua em `roomId`. `durationMinutes` é inteiro de 1 a 1440 e deve caber na janela. `stepMinutes` é inteiro de 1 a 60. O período máximo permanece 366 dias inclusivos. Sem `alternatives`, mantém-se a sequência fixa existente.

Ocorrências automáticas acrescentam `roomId` e `roomName`. O plano assinado inclui a sala de cada aula. A confirmação permanece `POST /api/v1/lessons/series/confirm`, enviando apenas `planToken` e `status` (`DRAFT` ou `PUBLISHED`). A API não aceita substituição das ocorrências no momento da confirmação.

Não há nova tabela ou migration nesta versão. Consulte [relatórios](reports.md), [testes](testing.md) e [aceite da unidade](acceptance.md).
