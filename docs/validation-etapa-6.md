# Validação — v0.6.0

| Verificação | Resultado |
|---|---|
| TypeScript e build frontend/API/backend | Aprovados |
| Testes unitários/API/validadores | 99 aprovados |
| Integração: autenticação | 29 aprovados |
| Integração: cadastros | 24 aprovados |
| Integração: disponibilidade | 22 aprovados |
| Integração: aulas/calendário | 32 aprovados |
| Integração: ciclo da aula/pedidos/carga | 30 aprovados |
| Integração: integridade PostgreSQL | 12 aprovados |
| Total automatizado | 248 aprovados |
| API compilada por HTTP real | Reagendamento/histórico, cancelamento/liberação, conclusão, pedido do instrutor aprovado e carga real aprovados |
| Migration 004 | Aplicada, preservando dados existentes |
| Revisão independente | Sem falha bloqueante de acesso, estado, rollback, versão ou privacidade encontrada |
| Compose config --quiet | Aprovado |
| Navegador desktop/mobile | Pendente: ferramenta de navegador/cua_repl.js indisponível na sessão |
| Imagens/Compose completo de produção | Pendente: build anterior excedeu cota de 7,9 GB/driver vfs |
| LAN, HTTPS, firewall e reboot final | Dependem da implantação na unidade |

Os novos 30 testes de integração verificam mesmo ID/versão/contador, conflitos com rollback, histórico imutável, cancelamento que libera reserva e carga, realização somente após fim, estados terminais, escopos, propostas pendentes/obsoletas/conflitantes, decisão concorrente única, métricas e equivalência. Há regressão concreta para que warnings/notificações não revelem rascunhos ao instrutor. Novos 23 testes unitários validam os contratos.

O fluxo HTTP real iniciou a API compilada com PostgreSQL existente: criou/publicou aula, reagendou, consultou histórico, cancelou e reutilizou o horário, registrou uma aula passada como realizada e conferiu 60 minutos concluídos. Uma conta fictícia de instrutor propôs alteração; o administrador aprovou, mantendo decisão, aula e histórico consistentes.

A retomada do ambiente deixou o PostgreSQL de teste parado; o mesmo contêiner foi iniciado e todos os testes rodaram com os dados preservados. Nenhum dado real foi utilizado. Node 24.22.1 no ensaio; imagens de produção declaram Node 22.

Histórico das validações e limites anteriores em validation-etapa-1.md até validation-etapa-5.md. O MVP completo ainda depende de exportações PDF/CSV, relatórios adicionais/dashboard consolidado, recorrência e validação da instalação final. Geração automática será implementada depois do MVP. Não houve publicação externa.
