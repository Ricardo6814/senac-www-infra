# Painel do instrutor, diagnóstico, importações e avisos no app

## Instrutor: próxima aula, pedidos e mudanças

No início da web e do app, o instrutor vinculado vê a próxima aula publicada ainda não encerrada, seus pedidos pendentes e as últimas seis alterações de suas aulas nos últimos 14 dias. Essa área usa a situação atual e não muda quando a data de referência do painel é alterada. Inclui uma aula já iniciada cujo fim ainda não ocorreu.

Pedidos pendentes não ficam escondidos por pedidos recentes já decididos: há uma consulta própria, com até seis registros e contagem total. O histórico resumido mostra turma, UC, situação e horário atual, com data da alteração. Não envia motivo, parecer, snapshot ou dados de outros instrutores. Rascunhos e cancelamentos originados de rascunho continuam ocultos. Contas sem vínculo recebem o aviso para procurar a administração.

## Por que uma UC ficou sem horário?

Em **Calendário → Planejar UCs**, a prévia incompleta informa o saldo por UC, motivos observados e ajustes sugeridos. Distingue disponibilidade semanal, indisponibilidade aprovada, bloqueio acadêmico, dias/período da turma, duração fora da janela, carga diária, ocupação de sala/instrutor/turma, ordem das UCs e limites da busca. UCs posteriores informam que aguardam a anterior.

Cada motivo tem `code`, `count`, `message` e `suggestion`. As contagens são observações da busca (dias, janelas ou salas recusadas), podem coexistir e não são probabilidades nem somam necessariamente o número de tentativas. A busca é heurística, preserva aulas existentes e não prova que todo planejamento possível foi explorado. Ajuste os parâmetros e gere outra prévia; nenhuma sugestão altera disponibilidade ou calendário automaticamente. Um plano incompleto permanece sem confirmação.

## Importar turmas, salas e laboratórios

Em **Importar planilha**, escolha o cadastro e baixe o modelo CSV UTF-8. Mantêm-se o limite de 100 registros/50.000 caracteres, a prévia sem gravação, assinatura de dez minutos, revalidação na confirmação e gravação integral ou reversão do lote. XLSX precisa ser exportado como CSV.

**Salas e laboratórios — somente administrador:** Nome, Identificação, Tipo (`Sala` ou `Laboratório`; também `CLASSROOM`/`LABORATORY`), Capacidade inteira e Recursos separados por `|`. Identificação repetida no arquivo ou existente no banco é erro impeditivo, inclusive com diferença de maiúsculas/minúsculas.

**Turmas — administrador/coordenador:** Código, Nome, Código do curso, Data inicial, Data final, Turno, Dias da semana, Horário inicial, Horário final e Identificação da sala (opcional). Curso/sala precisam existir e estar ativos. Datas aceitam `DD/MM/AAAA` ou `AAAA-MM-DD`; horários usam `HH:mm` (fim até `24:00`). Dias aceitam `Seg|Qua|Sex` ou `1|3|5`, com domingo igual a 0.

As turmas importadas começam sem UCs/instrutores atribuídos; complete os vínculos na edição antes de planejar aulas. Coordenadores são vinculados automaticamente às turmas que importam e não podem importar salas nem definir coordenadores de terceiros pelo arquivo. Administradores podem definir responsáveis na edição.

Código/e-mail/identificação/matrícula já utilizado é erro; nada é sobrescrito. Nomes equivalentes no arquivo, ou nome igual sem diferença de caixa já cadastrado para sala/turma com outro identificador, geram **aviso de possível duplicidade**: revise e confirme conscientemente. Nomes semelhantes por si só não impedem cadastros distintos. A verificação não é comparação fonética ou busca aproximada de todos os nomes do banco.

## Avisos no app: configuração da TI

As notificações internas já usadas pelo sistema continuam disponíveis. A extensão push usa **Expo Push Service** e está desativada por padrão. Não exige que o celular alcance a API para receber o aviso, mas abrir/atualizar a central exige a LAN/VPN autorizada e HTTPS confiável. O servidor precisa de saída HTTPS para `exp.host`; o aparelho precisa alcançar os serviços Expo/FCM/APNs. Nenhuma porta da API ou PostgreSQL é publicada.

1. Configure o projeto Expo/EAS institucional. Em `mobile/app.json`, informe o `extra.eas.projectId` real, ou defina `EXPO_PUBLIC_EAS_PROJECT_ID` no ambiente de build. Revise os identificadores Android/iOS antes de distribuir.
2. Configure FCM v1 para Android e APNs/Apple Developer para iPhone pelo titular das contas. Para Android, `GOOGLE_SERVICES_JSON` pode apontar para arquivo fornecido pelo ambiente EAS (tipo arquivo); `app.config.ts` o associa ao build. Não coloque credenciais no Git nem envie tokens pelo chat. Consulte a [configuração de credenciais de push Expo](https://docs.expo.dev/push-notifications/push-notifications-setup/).
3. Gere um **novo build nativo**, incluindo o plugin `expo-notifications`. A funcionalidade não é validada no Expo Go. Compilar somente JavaScript não instala o plugin no aparelho.
4. No `.env` do servidor, configure `PUSH_ENABLED=true`. Se habilitar a segurança aprimorada do Expo Push Service, configure também `EXPO_ACCESS_TOKEN` com o segredo institucional próprio.
5. Execute o assistente de atualização Windows ou Linux. Ele inclui automaticamente `docker-compose.push.yml`, que adiciona uma rede de saída somente à API. O perfil normal preserva a API apenas na rede interna. Em operação manual, inclua esse arquivo junto ao Compose base e ao perfil HTTPS, quando usado:

```sh
docker compose -f docker-compose.yml -f docker-compose.https.yml -f docker-compose.push.yml up -d --build
```

Os assistentes fazem backup antes da atualização. A migration é aditiva: acrescenta `push_devices` e `push_deliveries`; não modifica contas nem apaga agendas. Para desativar o serviço, defina `PUSH_ENABLED=false` e reconstrua/recrie a API sem o override push.

## Ativar no aparelho

Entre no app, abra **Notificações → Ativar avisos** e conceda a permissão do sistema. Nenhuma permissão é solicitada automaticamente no login. O app explica quando faltam configuração do servidor, projeto EAS, build nativo, aparelho físico ou permissão.

O aviso externo contém apenas “Há uma atualização na sua conta. Abra o app para consultar.”, o identificador da notificação e o destino da central. Não envia nome, turma, horário, motivo ou observações ao gateway. Tocar abre **Notificações**, onde o servidor aplica a sessão e o escopo atuais. Não marca a notificação automaticamente como lida. No aparelho, **Desativar avisos** preserva a central interna.

Há até dez dispositivos ativos por conta. Saída, expiração da sessão, troca de senha/perfil, revogação ou desativação da conta impedem novos envios. A sessão atual expira no prazo configurado (padrão: 30 minutos); portanto, os avisos **não continuam indefinidamente após esse prazo**. Entre novamente e reative se necessário. O aplicativo tenta desassociar o token ao sair, e a validação no servidor continua protegendo a conta mesmo quando a rede não permite essa chamada.

O worker consulta a fila a cada 15 segundos, com lock entre réplicas e entregas persistidas por notificação/dispositivo. Não envia histórico anterior ao consentimento, mensagens já lidas ou notificações com mais de sete dias. Consulta recibos após 15 minutos; falhas temporárias possuem até cinco tentativas com atraso. Token não registrado é desativado. Dados técnicos finais são retidos por 30 dias. Um recibo positivo confirma aceitação pelo provedor, não que o usuário leu ou viu o aviso. Falhas/reinícios entre o envio externo e a gravação podem causar repetição; entrega exatamente uma vez não é garantida.

## Validação no equipamento real

Após configurar as contas, teste em Android e iPhone: permissão concedida/negada, aviso em primeiro/segundo plano, toque com app fechado, leitura na central, saída, sessão expirada e troca de usuário. Confira também firewall/saída HTTPS e modo econômico do aparelho. Os testes de servidor usam gateway simulado e a exportação Hermes verifica a montagem do JavaScript; nenhum deles substitui esses testes ou a assinatura dos instaladores.
