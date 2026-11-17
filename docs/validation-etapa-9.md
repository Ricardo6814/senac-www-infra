# Validação — v0.9.0 — 13/11/2026

A versão acrescenta busca automática de datas/horários/salas, seis documentos complementares, manuais por perfil e roteiro de aceite. Mantém o schema e as quatro migrations existentes.

## Verificações

| Verificação | Resultado |
|---|---|
| TypeScript e build backend/API/frontend | Aprovados |
| Unitários/API/validadores | 150 aprovados |
| Integração PostgreSQL real | 225 aprovados |
| Total unitários + integração | 375 aprovados |
| Navegador Chromium | Oito cenários completos aprovados, sem pageerror |
| OpenAPI | 60 caminhos; schemas e aliases dos relatórios atualizados |
| Compose HTTP e HTTPS | Configuração sintática aprovada |
| Nginx HTTP | `nginx -t` aprovado com a configuração atual |
| Build Docker convencional da v0.9.0 | A executar no equipamento final com espaço suficiente |
| LAN, certificado institucional, reboot físico e impressora | Exigem equipamento real; ver formulário de aceite |

## Automação

Integração verifica horário posterior no mesmo dia, sala alternativa com ocupação alheia sem vazamento, disponibilidade/indisponibilidade aprovada, carga final exata, ausência de janela, sala inativa, janela ampliada alinhada ao passo e aos horários da turma e revalidação das salas na confirmação. As regressões existentes cobrem expiração, autoria/sessão, adulteração, replay, rollback e concorrência.

A proposta não grava nem reserva. A confirmação é transacional e continua reutilizando as regras e bloqueios acadêmicos. O algoritmo é cronológico e propõe uma aula por dia; não é otimização global.

## Relatórios

Integração verifica disponibilidade/indisponibilidade com filtro e escopo, omissão de motivo/notas pessoais, impedimentos publicados sem alteração de agenda, recusa acima de 200 candidatas sem truncamento, cancelamentos públicos, reagendamentos e carga agrupada por instrutor. PDF/CSV reais são entregues pelos mesmos renderizadores existentes. Os testes de regressão de publicação e dos seis tipos anteriores permanecem aprovados.

## Navegador e correção de teclado

Roteiro reproduzível em `tests/browser/completion.cjs`, iniciado por `npm run test:browser`, com banco separado `senac_www_test`, API compilada e frontend Vite. Contas/dados fictícios próprios; contas desativadas após o ensaio, preservando auditoria. Artefatos locais em `test-results/browser`; [registro resumido](evidence/completion/browser-results.json).

Oito cenários: login/painel de coordenador; janela inválida sem gravação; invalidação da prévia ao editar; revisão/publicação de proposta; foco no modal por Tab e fechamento por Escape; seis relatórios novos com prévia/PDF/CSV e visualizador; viewport de 390px sem overflow horizontal da página; instrutor com aulas públicas, relatórios administrativos recusados e redirecionamento após revogação.

A primeira execução revelou que o foco podia sair do modal após percorrer os controles. Foi acrescentada contenção explícita de foco, respeitando controles habilitados/visíveis. O roteiro passou após a correção. Não foi declarado teste de todos os campos/todos os formulários, impressão física ou LAN.

## Proxy e operação

O Compose limita a confiança a um salto e não publica a API. Nginx sobrescreve `X-Forwarded-For` com o endereço da conexão. Testes verificam limites independentes por IP mais próximo e ignorância de cabeçalhos quando a API roda com zero saltos confiáveis. Qualquer mudança de topologia exige revisão dessa configuração.

As rodadas anteriores de backup/recuperação, quatro serviços e HTTPS estão em [full-compose-validation.md](full-compose-validation.md), com suas limitações de build/driver vfs. Nesta versão, TypeScript, builds de aplicação, testes PostgreSQL/navegador e validações sintáticas foram executados; a execução integral da imagem final e os testes físicos deverão ser repetidos na unidade.
