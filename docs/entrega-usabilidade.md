# Confirmação e continuidade do trabalho

A camada global confirma gravações antes do envio, mantém processamento enquanto aguarda a API, bloqueia requisições iguais simultâneas e apresenta o resultado real. Consultas, login, prévias, preferências automáticas e tema não pedem confirmação. Alterações de acesso e importações exigem CONFIRMAR. Cancelar não envia a gravação.

Formulários identificados protegem saída com alterações não salvas. Rascunhos existentes continuam criptografados e separados por usuário/unidade; agora abrangem também calendário acadêmico, solicitações e edição de carga horária. Senhas não são rascunhos. Trocar unidade não transfere dados entre escopos.

Na turma, carga e responsável podem ser editados diretamente e aulas podem ser abertas para consulta, remarcação, cancelamento ou realização conforme as permissões. Conflitos apresentam orientação; alternativas continuam calculadas pelo serviço existente e são revalidadas ao salvar.

Sem conexão, gravações são bloqueadas e o preenchimento permanece. Uma gravação sem resposta é indeterminada: consulte os registros antes de repetir. Não há fila automática de reenvio. O bloqueio simultâneo do navegador não substitui transações e validações do servidor.

Notificações com referência reconhecida permitem abrir o registro relacionado no web e mobile. A API verifica o acesso atual; avisos antigos sem referência continuam legíveis sem botão fictício.

## Instalação Linux

Execute `python3 scripts/update-status.py --fetch` para consultar a referência remota sem alterar serviços. O instalador `sudo python3 scripts/install-linux.py --update --no-browser` preserva credenciais, exige backup, informa etapas e registra a versão somente após os serviços saudáveis. Esse comando pressupõe fontes já atualizadas pelo fluxo de integração documentado. Nenhum volume é removido. A primeira atualização não possui comprovante histórico de versão instalada.

O piloto real está descrito em [roteiro-piloto-usabilidade.md](roteiro-piloto-usabilidade.md). Sua execução com a equipe permanece necessária antes da expansão.

## Validação automatizada

TypeScript, build web/API/backend e TypeScript mobile aprovados. A suíte de integração cobre autenticação, permissões, cadastros e operações acadêmicas. Testes específicos verificam confirmação/cancelamento, duplo envio, ausência de rede, palavra de segurança, erro real da API, perda de alterações, foco, Escape e dimensões de tela. Não há script de lint configurado no frontend; não é registrado como aprovado. O instalador foi exercitado com Docker simulado, sem atualizar a máquina do usuário. Não houve migration nesta entrega.
