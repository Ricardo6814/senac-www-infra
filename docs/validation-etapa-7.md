# Validação — v0.7.0

| Verificação | Resultado |
|---|---|
| TypeScript e build frontend/API/backend | Aprovados |
| Testes unitários/API/validadores | 122 aprovados |
| Integração: autenticação | 29 aprovados |
| Integração: cadastros | 24 aprovados |
| Integração: disponibilidade | 22 aprovados |
| Integração: aulas/calendário | 32 aprovados |
| Integração: ciclo da aula/pedidos/carga | 30 aprovados |
| Integração: relatórios | 31 aprovados |
| Integração: integridade PostgreSQL | 12 aprovados |
| Total automatizado | 302 aprovados (122 unitários + 180 de integração) |
| API compilada por HTTP real | Seis prévias, seis PDFs, CSV, seis aliases, sessão e 51 caminhos OpenAPI aprovados |
| PDFKit/PDF real | A4, acentos, conteúdo completo, cabeçalhos, rodapés e paginação verificados por extração e inspeção de páginas |
| Revisão independente | Sem falha bloqueante de escopo, publicação, filtros ou compatibilidade encontrada |
| Compose config --quiet | Aprovado |
| Navegador desktop/mobile e impressão | Pendentes: ferramenta de controle de navegador/cua_repl.js não oferecida na sessão |
| Imagens/Compose completo de produção | Pendente: build anterior excedeu cota de 7,9 GB/driver vfs |
| LAN, HTTPS, firewall, backup/restauração e reboot final | Dependem da validação de implantação na unidade |

Os 23 novos testes unitários verificam filtros, datas, limites, CSV com escape/neutralização de fórmulas e PDFs reais com conteúdo em português, orientação A4, cabeçalhos, paginação e conservação do último registro de tabelas longas. São usados Poppler e Python/PyMuPDF para ler os arquivos, conforme [testing.md](testing.md).

Os 31 testes de integração de relatórios consultam PostgreSQL e verificam os seis tipos, permissões por perfil, filtros combinados, exclusão de rascunhos para todos, cancelamentos públicos opcionais, histórico e snapshots legados, limite de 2.000 registros sem truncamento, horário de Brasília, PDF/CSV, aliases e auditoria sem conteúdo privado. Há regressões para salas alternativas de aulas públicas, ocultação de salas usadas somente em rascunhos e identificação de aulas reagendadas no calendário mensal.

A suíte completa passou. Após os ajustes finais de relatório/auditoria, a suíte de relatórios foi executada novamente com 31 aprovações. O build completo passou; a API foi recompilada após o último ajuste. Nenhuma migration foi acrescentada nesta etapa: as quatro migrations existentes permanecem aplicadas no PostgreSQL de teste.

O ensaio por HTTP iniciou a API compilada numa porta local, autenticou uma conta administrativa fictícia e gerou prévias e arquivos usando registros persistidos. Os PDFs foram lidos por pdftotext/pdfinfo/PyMuPDF, com verificação de conteúdo, dimensões A4 e ausência de dados privados. O CSV preservou BOM UTF-8; disposição inline/anexo, no-store, aliases e recusa de sessão ausente/revogada foram conferidos. O processo de ensaio foi encerrado ao terminar. Isso não substitui a interação do visualizador e impressão no navegador.

Uma inspeção adicional do renderizador usou uma tabela com 123 registros e célula de 7.000 caracteres, calendário mensal com alta ocupação e documento vazio. Conteúdo final, quebra de páginas, margens e rodapés foram conferidos; uma página do calendário foi inspecionada visualmente. Não foi aplicado logotipo oficial.

A retomada do ambiente deixou o PostgreSQL de teste parado; o mesmo contêiner foi iniciado com os dados preservados. Os ensaios usam exclusivamente registros fictícios no banco senac_www_test. Node 24.22.1 no ambiente; as imagens de produção declaram Node 22. O ambiente informou desktop habilitado com estado unknown, mas não forneceu ferramenta JavaScript de controle nem open_in_codex; a validação visual da aplicação permanece pendente.

Histórico em validation-etapa-1.md até validation-etapa-6.md. A versão 0.7.0 implementa a central e os seis documentos descritos em [reports.md](reports.md); relatórios administrativos adicionais de disponibilidade/indisponibilidade/conflitos, dashboard consolidado, recorrência e validação da instalação ainda estão pendentes. A geração automática seguirá depois do MVP. Não houve publicação externa.
