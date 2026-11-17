# Validação — v0.9.2 — 13/11/2026

Cadastro de novas UCs dentro do curso, agrupamento/filtro de UCs por curso e botão de mostrar/ocultar senha. Sem migration ou alteração de credenciais.

| Verificação | Resultado |
|---|---|
| TypeScript e build frontend/API/backend | Aprovados |
| Unitários/API | 150 aprovados |
| Integração PostgreSQL | 250 aprovados, incluindo 11 novos casos de curso/UC |
| Total unitários + integração | 400 aprovados |
| Navegador Chromium | Treze cenários aprovados, sem pageerror |

A integração cobre criação conjunta, normalização de códigos, auditoria individual, UC existente compartilhada, acréscimo por PATCH preservando a composição, rollback por código de UC/curso duplicado, carga excedida, ordem repetida, limites combinados, campos inválidos e permissões. Também cobre filtro por curso, metadados de ordem/cursos, paginação de cadastros únicos e separação das UCs sem curso por pesquisa/status.

O navegador verifica mostrar/ocultar preservando valor sem envio, cancelamento de nova UC sem gravação, criação e edição de curso com novas UCs, agrupamento por curso, filtro de curso/sem vínculo e viewport móvel. Os dez cenários anteriores de automação, relatórios, permissões e exclusões também permanecem no roteiro. [Registro resumido](evidence/completion/browser-results.json). Artefatos locais em `test-results/browser` são ignorados pelo Git.

O ensaio usa dados fictícios e banco separado `senac_www_test`; contas são desativadas no encerramento, preservando auditoria. TypeScript, build de aplicação, integração e Chromium não substituem o build Docker da instalação ou a homologação física na unidade. Regras em [course-units.md](course-units.md).
