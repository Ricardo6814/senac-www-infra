# Teste completo de cadastro pela interface — 19/11/2026

**Resultado final: 32 cenários aprovados, nenhum erro de JavaScript e nenhuma resposta HTTP 500 da aplicação.** As nove recusas HTTP deliberadas corresponderam a duplicidades, carga acima do limite, conflito de aula e exclusões protegidas.

Os registros de negócio foram criados preenchendo os formulários no Chromium. Não foram criados cursos, UCs, instrutores, contas ou turmas por seed/Prisma. O banco foi usado diretamente apenas para criar/aplicar migrations no banco temporário, conferir a persistência com consultas e remover esse banco ao terminar. O primeiro administrador também foi cadastrado pela interface.

## O que foi testado

- Primeiro acesso em instalação vazia e login do administrador recém-criado.
- Contas de coordenadores e instrutor: campos vazios, criação válida e e-mail duplicado.
- UC com carga zero recusada; UC de 20 h gravada como 1.200 minutos; código duplicado recusado sem diferença de caixa.
- Curso com UC existente e nova UC no próprio formulário. Uma soma acima do limite foi recusada sem gravar curso/UC parcial; a carga corrigida de 26 h foi salva junto com as duas UCs.
- Instrutor com e-mail inválido recusado; cadastro válido, duas habilitações e vínculo com a conta de acesso.
- Sala com capacidade inválida recusada; sala e laboratório cadastrados com tipos e recursos corretos.
- Turma com sala, coordenador, período, dias, horários e duas UCs. As cargas foram preenchidas automaticamente em 20 h e 6 h, sem o padrão incorreto de 1 h.
- Disponibilidade semanal: sobreposição recusada sem salvar; sete dias de disponibilidade cadastrados.
- Carga horária: edição acima da UC recusada; 18 h e 30 min gravados como 1.110 minutos.
- Aula em rascunho, invisível ao instrutor; publicação posterior com exibição na agenda; duplicidade de horário recusada sem segunda aula.
- Reagendamento com histórico; solicitação pelo instrutor sem alteração imediata; aprovação pelo coordenador que efetiva a mudança.
- Indisponibilidade solicitada pelo instrutor e aprovada pelo coordenador, preservando as aulas.
- Registro de realização de aula passada e cancelamento de aula futura com histórico preservado.
- Indicadores conferidos: 18,5 h previstas, 1 h planejada/realizada e 2 h canceladas. Neste cenário, a 1 h realizada é correta: somente uma aula de uma hora foi concluída.
- Exclusão do vínculo sem aulas com cancelar/confirmar; UC, curso e turma preservados.
- Exclusão de turma, curso, UC, instrutor e sala com vínculos recusada; exclusão de cadastro livre permitida após confirmação.
- Instrutor sem botões de escrita e coordenador sem turma sem acesso aos vínculos de outro coordenador.
- Prévia de relatório, PDF com assinatura `%PDF-` e CSV UTF-8 com BOM.
- Visualização da carga em desktop e celular, sem overflow da página.

## Persistência final conferida

| Registro | Quantidade |
| --- | --- |
| Contas | 4 |
| UCs | 2 |
| Curso | 1 |
| Instrutor | 1 |
| Sala/laboratório | 2 |
| Turma | 1 |
| Aulas | 2 — uma realizada e uma cancelada |
| Histórico de aulas | 5 registros |

O banco temporário foi removido após a verificação. Nenhum registro, conta, `.env` ou volume da instalação do usuário foi alterado.

## Houve algum erro?

Não foi reproduzida falha inesperada da aplicação nesta rodada. As mensagens de erro provocadas intencionalmente pelos dados inválidos ou ações proibidas foram verificadas como comportamento correto.

A primeira execução do novo roteiro parou por uma expectativa incorreta do próprio teste: a conferência do histórico não contava a publicação da aula, que também é auditada. A expectativa foi corrigida, sem alterar as regras da aplicação. A execução final passou integralmente.

## Repetir o teste

Use o checkout conjunto da infraestrutura e dos cinco módulos, Node.js compatível, dependências de desenvolvimento, Prisma gerado e build atual. Configure `DATABASE_URL` exclusivamente para o banco descartável `senac_www_test`, com permissão de criar/remover bancos de teste, conforme [testes](testing.md). A conexão é usada para criar um banco temporário com nome único; os registros anteriores de `senac_www_test` não são alterados.

```sh
npm ci
npm run db:generate
npm run build
npx playwright install chromium
# Defina DATABASE_URL para senac_www_test antes de executar:
npm run test:registration
```

Opcionalmente, `CHROMIUM_PATH` aponta para um Chromium já instalado. As portas locais 4000/5173 precisam estar livres: o roteiro recusa iniciar se estiverem ocupadas e não encerra servidores preexistentes. Usa endereços de documentação 192.0.2.x por perfil/etapa para separar a automação acelerada dos limites de requisição, sem mudar o limite configurado da aplicação.

Resultados, capturas desktop/celular e arquivos PDF/CSV ficam em `test-results/registration/` (ignorados pelo Git). [Resultado estruturado e commits verificados](evidence/completion/registration-results.json).

## Limites

Teste executado em Linux com API compilada, frontend Vite, PostgreSQL e Chromium. Não é um ensaio de carga/concorrência em larga escala, teste em Docker Desktop/Windows ou homologação na rede da unidade. Não foram testados aparelhos Android/iPhone, assinatura de instaladores, push real, impressora ou outros equipamentos físicos. Os resultados cobrem os fluxos e dados descritos acima.
