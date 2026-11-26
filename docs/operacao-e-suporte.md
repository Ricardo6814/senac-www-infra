# Operação e suporte da unidade

## Definição de responsáveis antes do uso real

Baixe a ficha CSV em **Piloto e operação → Baixar ficha de responsáveis** e registre titular, substituto e canal autorizado. Não coloque credenciais na ficha. A unidade precisa aprovar os nomes e a cobertura de atendimento; este documento não cria contrato ou SLA.

| Função | Responsabilidade | Rotina e evidência |
| --- | --- | --- |
| Coordenação acadêmica | Currículo, habilitações, turnos, remarcações, decisões e aceite | Conferir pendências e pedidos diariamente; registrar decisões no sistema; revisar plano antes de publicar |
| Administrador de acessos | Contas, escopo por unidade/turma e desligamentos | Revisar mudanças autorizadas e revogar acesso quando necessário; conferir vínculo instrutor/conta |
| TI da instalação | Infraestrutura, HTTPS, cópias e recuperação | Conferir cópia diária e alertas; ensaiar restauração em destino isolado conforme calendário aprovado; registrar resultado |
| Responsável por atualização | Preparar versão integrada, janela e backup | Conferir manifesto, alterações locais, backup bem-sucedido, rebuild e saúde; manter registro da revisão instalada |
| Responsável pelo suporte | Receber, classificar, encaminhar e acompanhar incidentes | Registrar protocolo institucional, unidade, revisão, horário, perfil, tarefa e evidências sem dados sensíveis; acompanhar correção e reteste |
| Responsável pelo aceite | Autorizar adoção ou expansão | Avaliar tarefas reais com coordenação/instrutores; aprovar somente sem perda, duplicidade ou acesso indevido |

## Incidente

1. Preserve o preenchimento. Se a resposta de uma gravação for incerta, consulte o servidor antes de reenviar.
2. Registre horário, unidade, versão, perfil, tela, ação, resultado esperado e resultado observado. Capturas devem ocultar dados pessoais e segredos.
3. Se houver acesso indevido, perda de dados, duplicidade, falha generalizada ou backup indisponível, suspenda a operação afetada e acione o responsável da unidade e a TI. Não apague registros nem volumes para tentar resolver.
4. Em falha localizada de cadastro ou planejamento, use a consulta disponível e registre a pendência. Não contorne conflito alterando dados só para o sistema aceitar.
5. O suporte encaminha correção, comunica a situação pelo canal aprovado e registra reteste e encerramento. Não declare “resolvido” somente porque a tela abriu.

## Atualização e recuperação

A TI segue o [guia de atualização](atualizacao-modulos.md), aplica o manifesto integrado e executa o instalador em modo de atualização. O backup obrigatório deve terminar com sucesso antes do rebuild. Conferir autenticação, consulta de turma, agenda, carga e exportação após a atualização.

Backups devem ter retenção e armazenamento aprovados pela instituição. O alerta de cópia antiga e a presença de um arquivo não comprovam restauração: realizar o ensaio em ambiente isolado, registrar revisão, data, arquivo e resultado e manter evidência. Nunca testar restauração destrutiva em produção durante uma apresentação.

## Aceite

Utilize [roteiro-piloto-usabilidade.md](roteiro-piloto-usabilidade.md) e a tela de observações. Compare tarefas equivalentes da rotina anterior com as do sistema. Registre tempos, erros e ajuda, sem usar esses números como ranking individual de pessoas. Qualquer falha crítica bloqueia expansão até correção, reteste e decisão do responsável pelo aceite.
