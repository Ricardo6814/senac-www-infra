# Validação — v0.2.0

| Verificação | Resultado |
|---|---|
| TypeScript frontend/API/backend/seed/testes | Aprovado |
| Build local dos três pacotes | Aprovado |
| Testes unitários/API/limite de login | 13 aprovados |
| Integração PostgreSQL: autenticação/usuários/escopo | 29 aprovados |
| Integração PostgreSQL: conflitos/integridade | 12 aprovados |
| Total automatizado | 54 aprovados |
| HTTP real com servidor compilado | Readiness, login, sessão, usuários, ambiente, logout e revogação aprovados |
| Compose config --quiet | Aprovado |
| Revisão independente | Correções de corrida de sessão frontend e revalidação transacional aplicadas |
| UI desktop/mobile em navegador | Não executada: cua_repl.js e ferramenta equivalente indisponíveis na sessão |
| Build Docker completo | Pendente: etapa anterior atingiu ENOSPC na cota de 7,9 GB com driver vfs |
| LAN/firewall/reboot na unidade | Dependem da implantação final |

Os 29 testes de autenticação verificam credenciais válidas/inválidas/inativas, cookie HttpOnly, expiração, algoritmo/emissor/audiência, ausência de segredos no JSON, logout revogando sessões, CSRF por origem, perfis sem permissão, escopo de turma, paginação, hashing, duplicidade, rebaixamento próprio bloqueado, troca de senha/perfil/ativação, auditoria e sessão revogada durante operação administrativa.

A revisão encontrou resposta 401 antiga capaz de limpar sessão nova: consultas agora propagam AbortSignal e respostas são vinculadas à geração da sessão. TypeScript e build passaram depois da correção; seu comportamento visual ainda precisa de teste no navegador.

Ensaio usa Node 24.22.1 e PostgreSQL 17 real em Docker. Imagens declaram Node 22. As imagens finais e o proxy Nginx não foram validados em execução nesta etapa. Não há publicação externa. Resultado da recuperação de backup e persistência da base permanece documentado em [validação da etapa 1](validation-etapa-1.md).

A autenticação e gestão de usuários são funcionais no ensaio HTTP/PostgreSQL. O MVP acadêmico continua incompleto: cadastros acadêmicos, calendário, reagendamento, carga e relatórios serão implementados por etapa.
