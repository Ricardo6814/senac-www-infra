# Excluir cadastros — v0.9.1

Nas telas **Instrutores**, **Cursos**, **Unidades curriculares**, **Turmas**, **Salas e laboratórios** e **Usuários**, use **Excluir** na linha do registro. O diálogo identifica o nome e exige **Excluir definitivamente**. **Cancelar** fecha sem alterar os dados. A exclusão física não pode ser desfeita.

## Permissões e vínculos

| Cadastro | Quem pode excluir | O que impede a exclusão |
|---|---|---|
| Instrutor | Administrador/coordenador | Conta de acesso vinculada, vínculo de UC/turma, qualquer aula ou solicitação de indisponibilidade |
| Curso | Administrador/coordenador | Turmas vinculadas |
| UC | Administrador/coordenador | Composição de curso, habilitação de instrutor ou vínculo de UC/turma |
| Turma | Administrador ou coordenador da própria turma | Qualquer aula registrada, inclusive rascunho, realizada ou cancelada |
| Sala/laboratório | Administrador | Turma ou aula vinculada |
| Usuário | Administrador | Própria conta, vínculo de instrutor/coordenação, solicitações, revisões, histórico ou auditoria de acesso/operação |

Registros bloqueados retornam uma mensagem orientando remover os vínculos de configuração permitidos ou **desativar pela edição**. Não apague aulas ou auditorias para liberar um cadastro. Usuários que já acessaram o sistema devem ser desativados, preservando a autoria dos registros. Uma conta sem uso excluída deixa de existir para a autenticação.

A exclusão remove somente a configuração que pertence ao cadastro livre de histórico: a composição de UCs de um curso sem turmas, habilitações/grade semanal de um instrutor sem uso, vínculos de UC/coordenador de uma turma sem aulas e notificações de um usuário sem uso. Não exclui os cadastros relacionados: excluir uma turma sem aulas não exclui seu curso, UCs, instrutores ou sala.

## Integridade e auditoria

A operação é transacional, com os mesmos bloqueios das escritas acadêmicas/administrativas. Mudanças concorrentes são serializadas; vínculos também são protegidos pelas chaves estrangeiras do PostgreSQL. Falha não deixa remoções parciais. Auditorias anteriores são preservadas; exclusão concluída registra `ACADEMIC_DELETED`, `CLASS_DELETED` ou `USER_DELETED`, com autor e identificador do alvo.

A listagem e os dados relacionados são atualizados após o sucesso. Se a última linha da página for removida, a paginação retorna a uma página válida. A própria conta do administrador possui o botão desabilitado e também é protegida pela API.

## API

`DELETE /api/v1/{cadastro}/{id}`, em que cadastro é `instructors`, `courses`, `curricular-units`, `classes`, `rooms` ou `users`. Salas e laboratórios usam o mesmo recurso `rooms`.

Exige sessão e cabeçalho `Origin` igual a `APP_ORIGIN`. Retorna `204` sem corpo em sucesso; `401` sessão inválida; `403` permissão/origem; `404` inexistente; `409` vínculo/histórico protegido; `422` UUID inválido. Contratos em `/api/docs`.

## Atualizar uma instalação existente

No PowerShell, na pasta do projeto, após conferir backup e alterações locais:

```powershell
git pull --ff-only
docker compose up -d --build api frontend
```

Não há nova migration nesta versão. O `.env` local é preservado pelo Git e não deve ser enviado ao repositório. A atualização não redefine a senha do administrador. No perfil HTTPS, mantenha os dois arquivos Compose usados na instalação e seus certificados.

## Verificação

A suíte `tests/integration/deletion.test.ts` verifica remoção permitida, liberação ordenada de vínculos de configuração, preservação de aulas canceladas/solicitações/auditoria, salas e laboratórios, escopo de coordenação, própria conta, histórico de login, sessão revogada, CSRF/UUID e exclusões concorrentes. O roteiro de navegador `npm run test:browser` inclui cancelar/confirmar nas sete listas e as mensagens de bloqueio.
