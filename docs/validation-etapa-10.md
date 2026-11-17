# Validação de exclusões — v0.9.1 — 13/11/2026

Implementação em frontend, API e serviços para exclusão definitiva de cadastros sem histórico protegido. Nenhuma migration adicional. As regras e o procedimento de atualização estão em [deletion.md](deletion.md).

| Verificação | Resultado |
|---|---|
| TypeScript frontend/backend/API | Aprovado |
| Build frontend/backend/API | Aprovado |
| Unitários/API | 150 aprovados |
| Integração PostgreSQL | 239 aprovados, incluindo 14 novos de exclusão |
| Total unitários + integração | 389 aprovados |
| Navegador Chromium | Dez cenários aprovados, sem pageerror |
| OpenAPI | DELETE documentado nos seis recursos; permanece com 60 caminhos |

A integração verifica exclusão sequencial de turma sem aulas e configuração dependente, curso, instrutor, UC e sala; laboratórios; impedimento por aulas canceladas; preservação de solicitações e habilitações ao recusar; instrutor vinculado à conta; curso/UC vinculados; coordenador fora do escopo; permissões; sessão/origem/UUID; alvo inexistente; confirmação concorrente única e auditoria.

Para usuários, verifica conta sem uso removida com notificações, auditorias de criação/exclusão preservadas, própria conta protegida, histórico de login preservado, vínculos acadêmicos impedindo exclusão e sessão revogada recusada.

O roteiro Chromium mantém os oito cenários anteriores e acrescenta dois: cancelar/confirmar exclusão nas sete listas (instrutor, curso, UC, turma, sala, laboratório e usuário), com conferência no banco; bloqueio de turma com aulas e botão de excluir a própria conta desabilitado. Registro em [browser-results.json](evidence/completion/browser-results.json). Os testes criam somente dados fictícios próprios em `senac_www_test`.

Os builds e testes usam o ambiente de desenvolvimento. A imagem atualizada deve ser construída na instalação; não houve novo ensaio integral Docker/HTTPS ou homologação física nesta rodada. Não há alteração de configuração de portas, TLS, backups ou rede. O `.env` local não é versionado.
