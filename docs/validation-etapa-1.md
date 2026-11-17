# Resultado da validação — v0.1.0

Ensaio em ambiente Linux gerenciado. Código Node 24.22.1; PostgreSQL 17 em contêiner Docker real. Imagens de produção declaram Node 22.

| Verificação | Resultado |
|---|---|
| Prisma format / generate | Aprovado |
| Migration inicial em PostgreSQL vazio | Aplicada com sucesso |
| TypeScript frontend/API/backend/seed/testes | Aprovado |
| Build local dos três pacotes | Aprovado |
| Testes unitários/API | 11 aprovados |
| Testes integração PostgreSQL | 12 aprovados |
| Compose config --quiet | Aprovado |
| Seed executado duas vezes | Sucesso, sem duplicar dados de demonstração |
| Backup pelo script pg_dump | Criado e validado |
| Restauração transacional em banco separado | Sucesso |
| Comparação após recuperação | 9 aulas, 1 usuário, 1 auditoria em ambos os bancos no momento do backup |
| Reinício PostgreSQL | 9 aulas permaneceram no ensaio inicial |
| Build Docker completo | Inconclusivo: ENOSPC na cota de disco de 7,9 GB com driver vfs |
| Compose completo com proxy frontend | Não validado: depende das imagens |
| Navegador desktop/mobile | Não validado: ferramenta de navegador não disponível nesta sessão |
| LAN, firewall e reinício do computador final | Dependem da instalação na unidade |

O segundo ensaio de integração acrescentou mais registros fictícios depois do backup. A comparação acima refere-se ao instante da recuperação, não ao banco após a segunda execução.

O cache das tentativas Docker foi removido. Os Dockerfiles foram simplificados para reduzir camadas; API declara OpenSSL para Prisma. O build final precisa ser repetido em máquina com espaço disponível. A validação sintática do Compose não comprova que todas as imagens e conexões de produção funcionam.

Login, autorização, CRUD, calendários, reagendamento, carga e relatórios ainda não foram implementados e não são considerados aprovados. Este projeto não está liberado para uso acadêmico real.
