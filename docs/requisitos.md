# SENAC WWW
## Sistema Web de Gestão de Horários, Turmas e Instrutores
### Projeto Integrador — SENAC Caldas Novas, Goiás

---

# 1. OBJETIVO DO SISTEMA

Desenvolva um sistema web completo, funcional, moderno e profissional chamado **SENAC WWW**, destinado à gestão de horários acadêmicos da unidade SENAC Caldas Novas – GO.

O sistema será utilizado principalmente pela coordenação e administração dos cursos para organizar horários de aulas, instrutores, turmas, cursos, Unidades Curriculares (UCs), salas e laboratórios.

Atualmente, a organização de horários pode exigir verificações manuais para identificar se determinado instrutor já possui aulas em outra turma.

O SENAC WWW deverá centralizar essas informações e automatizar a identificação de conflitos.

O sistema deverá permitir:

- Cadastrar instrutores.
- Cadastrar cursos.
- Cadastrar Unidades Curriculares.
- Cadastrar turmas.
- Cadastrar salas e laboratórios.
- Definir a disponibilidade dos instrutores.
- Criar horários de aulas.
- Gerar propostas automáticas de horários.
- Visualizar calendários acadêmicos.
- Detectar conflitos de agendamento.
- Alterar datas e horários de aulas.
- Registrar faltas, viagens e indisponibilidades.
- Reagendar aulas.
- Controlar cargas horárias.
- Exportar horários e relatórios em PDF.
- Imprimir calendários.
- Manter histórico de alterações.

O sistema deverá ser simples para os usuários, mas possuir uma estrutura técnica profissional e escalável.

---

# 2. TECNOLOGIAS OBRIGATÓRIAS

## Frontend

- React.
- TypeScript.
- Vite.
- Tailwind CSS.
- React Router.
- TanStack Query.
- Axios.
- React Hook Form.
- Zod.
- FullCalendar.
- Lucide React.

## API REST

- Node.js.
- Express.
- TypeScript.
- JWT.
- Swagger / OpenAPI.
- Zod para validação.
- Middlewares de autenticação e autorização.

## Backend

- Node.js.
- TypeScript.
- Arquitetura modular.
- Services.
- Repositories.
- Regras de negócio.
- Algoritmo de verificação de conflitos.
- Algoritmo de disponibilidade.
- Serviço de geração de horários.
- Serviço de exportação de PDF.
- Auditoria de alterações.

## Banco de dados

- PostgreSQL.
- Prisma ORM.
- Prisma Migrations.

## Relatórios

- PDFKit.
- Exportação em PDF A4.
- Exportação CSV.
- Visualização e impressão pelo navegador.

## Infraestrutura

- Docker.
- Docker Compose.
- Rede local LAN.
- Instalação no computador do coordenador.
- Backup automático local.
- Variáveis de ambiente.
- Logs.
- Testes automatizados.

Não utilizar Firebase ou Supabase como banco principal.

O PostgreSQL deverá ser executado localmente.

---

# 3. ARQUITETURA DO PROJETO

Criar um monorepositório organizado com frontend, API e backend em pastas independentes.

Estrutura obrigatória:

```text
senac-www/
│
├── frontend/
│   ├── public/
│   ├── src/
│   │   ├── assets/
│   │   ├── components/
│   │   ├── layouts/
│   │   ├── pages/
│   │   ├── routes/
│   │   ├── hooks/
│   │   ├── services/
│   │   ├── contexts/
│   │   ├── types/
│   │   ├── utils/
│   │   └── styles/
│   ├── package.json
│   └── vite.config.ts
│
├── api/
│   ├── src/
│   │   ├── controllers/
│   │   ├── routes/
│   │   ├── middlewares/
│   │   ├── validators/
│   │   ├── config/
│   │   ├── swagger/
│   │   ├── app.ts
│   │   └── server.ts
│   └── package.json
│
├── backend/
│   ├── src/
│   │   ├── modules/
│   │   │   ├── auth/
│   │   │   ├── users/
│   │   │   ├── instructors/
│   │   │   ├── courses/
│   │   │   ├── curricular-units/
│   │   │   ├── classes/
│   │   │   ├── rooms/
│   │   │   ├── availability/
│   │   │   ├── schedules/
│   │   │   ├── conflicts/
│   │   │   ├── rescheduling/
│   │   │   ├── reports/
│   │   │   └── audit/
│   │   ├── services/
│   │   ├── repositories/
│   │   ├── database/
│   │   ├── errors/
│   │   └── utils/
│   └── package.json
│
├── database/
│   ├── prisma/
│   │   ├── schema.prisma
│   │   ├── migrations/
│   │   └── seed.ts
│   └── backups/
│
├── docker/
│   ├── frontend.Dockerfile
│   └── api.Dockerfile
│
├── docs/
│   ├── architecture.md
│   ├── database.md
│   ├── api.md
│   ├── installation.md
│   └── user-manual.md
│
├── docker-compose.yml
├── package.json
├── .env.example
├── .gitignore
└── README.md
```

## Responsabilidades

**Frontend:** interface visual e comunicação HTTP com a API.

**API:** servidor Express, rotas, controllers, autenticação, validação e documentação Swagger.

**Backend:** regras de negócio, agendamento, conflitos, carga horária, geração de PDF e persistência.

**Database:** estrutura do PostgreSQL, migrations e dados de demonstração.

O backend deverá ser consumido pela API como um módulo TypeScript interno.

Não criar servidores HTTP duplicados.

O frontend nunca deverá acessar diretamente o banco de dados.

---

# 4. HOSPEDAGEM LOCAL NA REDE DO SENAC

O SENAC WWW deverá funcionar na própria máquina do coordenador.

Não utilizar hospedagem pública obrigatória.

## Funcionamento

O computador do coordenador será o servidor principal.

Nesse computador serão executados:

- Frontend React compilado.
- API Node.js.
- Backend.
- PostgreSQL.
- Docker Compose.

Os demais computadores autorizados acessarão o sistema pelo navegador utilizando a rede local.

Exemplo ilustrativo:

```text
COMPUTADOR DO COORDENADOR
IP: 192.168.1.100
        |
        | Rede interna SENAC
        |
        ├── Administração
        ├── Coordenação
        ├── Instrutores
        └── Outros computadores autorizados
```

Endereço de exemplo:

http://192.168.1.100:3000

O IP real deverá ser configurado durante a instalação.

## Requisitos

1. Funcionar sem conexão com a internet.
2. Permitir acesso por computadores autorizados na LAN.
3. Possuir configuração de IP fixo ou reserva DHCP.
4. Iniciar automaticamente os serviços após a inicialização do computador.
5. Utilizar Docker Compose.
6. Manter o PostgreSQL inacessível diretamente pela rede.
7. Expor somente a porta necessária para acesso ao sistema.
8. Configurar regras de firewall.
9. Armazenar os dados em volume persistente.
10. Realizar backups automáticos.
11. Permitir restauração de backup.
12. Não perder dados após reinicialização do computador.
13. Não exigir instalação do sistema nos computadores clientes.

A API deverá ser acessada preferencialmente pelo mesmo endereço do frontend, utilizando um proxy reverso e o caminho /api.

O PostgreSQL e os serviços internos deverão permanecer isolados na rede Docker.

O acesso de produção deverá utilizar HTTPS com certificado confiável para os dispositivos da rede, quando disponibilizado pela infraestrutura de TI.

Não expor o sistema diretamente à internet.

---

# 5. IDENTIDADE VISUAL E DESIGN

Desenvolver uma interface extremamente clean, moderna, organizada e institucional.

O sistema deverá transmitir profissionalismo, simplicidade e facilidade de utilização.

## Paleta visual provisória

- Branco: #FFFFFF.
- Grafite: #17191D.
- Azul: #1769AA.
- Cinza claro: #F5F6F8.
- Cinza de texto: #667085.
- Verde: #16803C.
- Vermelho: #D92D20.
- Amarelo de alerta: #F59E0B.

Utilizar a fonte Inter.

A identidade visual oficial do SENAC deverá ser aplicada somente após autorização e fornecimento dos arquivos institucionais.

## Características

- Fundo branco.
- Sidebar lateral.
- Cabeçalho discreto.
- Calendários bem organizados.
- Tabelas profissionais.
- Formulários simples.
- Cards com bordas suaves.
- Ícones Lucide.
- Layout responsivo.
- Navegação rápida.
- Botões objetivos.
- Mensagens claras.

Evitar:

- Gradientes.
- Elementos 3D.
- Sombras exageradas.
- Animações desnecessárias.
- Excesso de cores.
- Ícones decorativos.
- Aparência genérica de sistema criado por IA.

O sistema deverá ser otimizado principalmente para computadores desktop, mas também funcionar em tablets e celulares.

---

# 6. AUTENTICAÇÃO E PERFIS

Implementar login com e-mail e senha.

## Administrador

Permissões:

- Gerenciar usuários.
- Cadastrar instrutores.
- Cadastrar cursos.
- Cadastrar UCs.
- Cadastrar turmas.
- Cadastrar salas.
- Criar horários.
- Alterar horários.
- Cancelar aulas.
- Reagendar aulas.
- Gerenciar calendário acadêmico.
- Visualizar relatórios.
- Exportar PDFs.
- Configurar o sistema.

## Coordenador

Permissões:

- Consultar instrutores.
- Consultar disponibilidade.
- Gerenciar turmas autorizadas.
- Criar horários.
- Verificar conflitos.
- Reagendar aulas.
- Aprovar solicitações.
- Gerar calendários.
- Exportar PDFs.
- Visualizar relatórios.

## Instrutor

Permissões:

- Consultar sua agenda.
- Visualizar turmas atribuídas.
- Consultar UCs.
- Informar disponibilidade.
- Solicitar indisponibilidade.
- Solicitar alteração de aula.
- Consultar histórico de alterações.

O instrutor não poderá alterar diretamente uma aula publicada sem autorização.

Todas as permissões deverão ser validadas no backend.

---

# 7. DASHBOARD

Criar uma página inicial com indicadores reais.

Exibir:

- Instrutores cadastrados.
- Instrutores ativos.
- Cursos ativos.
- Turmas ativas.
- UCs cadastradas.
- Aulas programadas hoje.
- Aulas programadas na semana.
- Solicitações pendentes.
- Conflitos detectados.
- Aulas canceladas.
- Aulas reagendadas.

Adicionar:

- Calendário resumido.
- Próximas aulas.
- Alertas administrativos.
- Solicitações recentes.
- Atalhos para criar horários.
- Botão para exportar relatórios.

Os dados deverão ser consultados diretamente no PostgreSQL.

---

# 8. CADASTRO DE INSTRUTORES

Criar módulo completo de instrutores.

Campos:

- ID.
- Nome completo.
- E-mail.
- Telefone.
- Matrícula ou código interno, quando necessário.
- Área de atuação.
- Cursos habilitados.
- UCs habilitadas.
- Disponibilidade.
- Status.
- Observações.

Funcionalidades:

- Cadastrar.
- Editar.
- Desativar.
- Pesquisar.
- Filtrar.
- Consultar agenda.
- Consultar disponibilidade.
- Visualizar carga horária.
- Visualizar turmas atribuídas.

Um instrutor poderá ministrar diferentes UCs em diferentes cursos.

---

# 9. DISPONIBILIDADE DOS INSTRUTORES

Criar uma funcionalidade para cadastrar os dias e horários em que cada instrutor poderá ministrar aulas.

Exemplo:

Instrutor: João Silva.

Segunda: 08:00 às 12:00.

Terça: 19:00 às 22:00.

Quarta: indisponível.

Quinta: 13:00 às 18:00.

Sexta: 19:00 às 22:00.

Permitir múltiplos períodos de disponibilidade no mesmo dia.

## Indisponibilidades excepcionais

O instrutor poderá informar:

- Viagem.
- Consulta médica.
- Compromisso pessoal.
- Férias.
- Licença.
- Outros motivos.

Campos:

- Data inicial.
- Data final.
- Horário inicial.
- Horário final.
- Motivo.
- Observação.
- Status da solicitação.

Se já existir uma aula no período, o sistema deverá alertar a coordenação.

Não cancelar automaticamente aulas existentes.

---

# 10. CADASTRO DE CURSOS

Campos:

- Código.
- Nome do curso.
- Modalidade.
- Carga horária total.
- Descrição.
- Status.

Permitir associar várias UCs ao mesmo curso.

Exemplo:

Curso: Técnico em Informática.

Carga horária: definida pela coordenação.

UCs: cadastradas conforme o plano de curso.

---

# 11. CADASTRO DE UNIDADES CURRICULARES

Campos:

- Código da UC.
- Nome.
- Curso associado.
- Carga horária.
- Ordem de execução.
- Instrutores habilitados.
- Descrição.
- Status.

Uma UC poderá estar associada a diferentes turmas e, conforme o modelo acadêmico, a diferentes cursos.

Exemplo:

UC: Redes de Computadores.

Carga horária: 60 horas.

Instrutores habilitados: João e Maria.

Permitir consultar:

- Horas previstas.
- Horas planejadas.
- Horas publicadas.
- Horas realizadas.
- Horas restantes.

---

# 12. CADASTRO DE TURMAS

Campos:

- Código da turma.
- Nome.
- Curso.
- Data de início.
- Data de término prevista.
- Turno.
- Dias habituais.
- Horário padrão.
- Sala.
- Status.
- Observações.

Exemplo:

Turma: TI-2026.

Curso: Técnico em Informática.

Turno: Noturno.

Horário: 19:00 às 22:00.

Permitir vincular as UCs e definir os instrutores responsáveis.

---

# 13. CADASTRO DE SALAS E LABORATÓRIOS

Campos:

- ID.
- Nome.
- Identificação.
- Tipo.
- Capacidade.
- Recursos disponíveis.
- Status.

Exemplos:

- Sala 01.
- Sala 02.
- Laboratório de Informática.
- Laboratório de Hardware.

O sistema deverá impedir que duas turmas ocupem a mesma sala simultaneamente.

---

# 14. MÓDULO PRINCIPAL — CALENDÁRIO DE AULAS

Desenvolver um calendário interativo utilizando FullCalendar.

Visualizações:

- Diária.
- Semanal.
- Mensal.
- Por turma.
- Por instrutor.
- Por sala.
- Por curso.

Cada aula deverá apresentar:

- Curso.
- Turma.
- UC.
- Instrutor.
- Sala.
- Data.
- Horário inicial.
- Horário final.
- Duração.
- Status.

## Criação manual

O coordenador poderá:

1. Selecionar a turma.
2. Selecionar a UC.
3. Selecionar o instrutor.
4. Selecionar a sala.
5. Definir a data.
6. Definir os horários.
7. Verificar a disponibilidade.
8. Salvar a aula.

Antes de salvar, o sistema deverá verificar conflitos.

## Criação recorrente

Permitir criar sequências de aulas.

Exemplo:

Turma: TI-2026.

UC: Redes.

Instrutor: João.

Dias: segunda, quarta e sexta.

Horário: 19:00 às 22:00.

Carga horária: 60 horas.

O sistema deverá gerar as datas propostas até completar a carga horária, respeitando as configurações acadêmicas.

---

# 15. GERAÇÃO AUTOMÁTICA DE HORÁRIOS

Implementar um assistente de planejamento.

O coordenador selecionará:

- Curso.
- Turma.
- UC.
- Instrutor.
- Carga horária.
- Data inicial.
- Data limite.
- Dias permitidos.
- Horários permitidos.
- Sala.

O sistema deverá:

1. Consultar a disponibilidade.
2. Consultar as aulas existentes.
3. Consultar os bloqueios.
4. Consultar feriados e recessos.
5. Identificar datas livres.
6. Calcular a distribuição de horas.
7. Gerar uma proposta de calendário.
8. Mostrar possíveis conflitos.
9. Permitir ajustes manuais.
10. Solicitar confirmação antes de publicar.

A geração automática não deverá alterar aulas já publicadas sem autorização.

Caso não exista uma combinação viável, informar claramente o motivo e apresentar alternativas.

---

# 16. DETECÇÃO AUTOMÁTICA DE CONFLITOS

Essa é uma das funcionalidades mais importantes do projeto.

O sistema deverá identificar automaticamente:

1. Instrutor com duas aulas simultâneas.
2. Turma com duas aulas simultâneas.
3. Sala ocupada por outra turma.
4. Instrutor indisponível.
5. Aula fora do horário permitido.
6. Aula em data bloqueada.
7. Aula em dia sem atividade acadêmica.
8. Instrutor não habilitado para a UC.
9. Excesso de carga horária.
10. Conflitos durante reagendamento.

## Regra de sobreposição

Duas aulas apresentam sobreposição quando:

inicioA &lt; fimB E fimA &gt; inicioB.

Aulas consecutivas sem sobreposição deverão ser permitidas.

## Exemplo

O coordenador tenta agendar:

Instrutor: João.

Turma: TI-2026.

Quarta-feira.

19:00 às 22:00.

Entretanto, João já está agendado em outra turma no mesmo período.

Exibir:

"Conflito de horário: este instrutor já possui uma aula agendada nesse período."

Mostrar:

- Turma conflitante.
- UC.
- Data.
- Horário.
- Sala.

Permitir consultar horários alternativos.

O frontend poderá apresentar alertas preventivos, mas a validação definitiva deverá acontecer no backend.

Utilizar transações e proteção contra concorrência para impedir que dois administradores confirmem agendamentos conflitantes simultaneamente.

---

# 17. EDIÇÃO E REAGENDAMENTO DE AULAS

Permitir alterar uma aula já cadastrada.

Motivos:

- Viagem do instrutor.
- Ausência.
- Compromisso pessoal.
- Feriado.
- Evento institucional.
- Problema na sala.
- Alteração solicitada pela coordenação.

## Fluxo

1. Selecionar a aula.
2. Clicar em "Reagendar".
3. Informar o motivo.
4. Selecionar nova data.
5. Selecionar novo horário.
6. Verificar disponibilidade.
7. Verificar conflitos.
8. Confirmar alteração.
9. Atualizar calendário.
10. Registrar histórico.

## Histórico obrigatório

Armazenar:

- Data original.
- Horário original.
- Nova data.
- Novo horário.
- Instrutor.
- Turma.
- Motivo.
- Usuário responsável.
- Data e horário da alteração.

Não apagar o histórico anterior.

Permitir cancelar uma aula mantendo o registro.

---

# 18. CONTROLE DE CARGA HORÁRIA

Criar controle por UC, turma e instrutor.

Informações:

- Carga horária prevista.
- Horas planejadas.
- Horas publicadas.
- Horas realizadas.
- Horas restantes.
- Percentual de conclusão.

Exemplo:

UC: Redes de Computadores.

Carga horária prevista: 60h.

Horas realizadas: 36h.

Horas restantes: 24h.

Conclusão: 60%.

Aulas canceladas não deverão contar como horas realizadas.

Permitir registrar quando uma aula foi efetivamente ministrada.

A unidade deverá poder configurar a equivalência entre horas-aula e horas-relógio conforme suas regras acadêmicas.

---

# 19. CALENDÁRIO ACADÊMICO

Criar módulo para cadastrar:

- Feriados nacionais.
- Feriados estaduais.
- Feriados municipais.
- Recessos.
- Eventos institucionais.
- Dias letivos especiais.
- Bloqueios de calendário.

Permitir que o administrador determine se uma data permite ou não agendamentos.

Essas informações deverão ser consideradas na geração automática de horários.

---

# 20. EXPORTAÇÃO EM PDF

Implementar um módulo profissional de geração de PDF utilizando PDFKit no backend Node.js.

Todos os documentos deverão ser gerados localmente.

Não utilizar APIs externas.

## Tipos de documentos

### 20.1. Horário semanal por turma

Gerar uma tabela contendo:

- Nome do curso.
- Identificação da turma.
- Dias da semana.
- Horários.
- UCs.
- Instrutores.
- Salas.
- Período de referência.

Formato A4 paisagem.

### 20.2. Horário individual do instrutor

Gerar relatório com:

- Nome do instrutor.
- Turmas atribuídas.
- UCs.
- Datas.
- Horários.
- Salas.
- Carga horária.

### 20.3. Calendário mensal

Gerar calendário com:

- Mês.
- Ano.
- Datas das aulas.
- Turmas.
- Instrutores.
- Aulas canceladas.
- Aulas reagendadas.

### 20.4. Relatório de carga horária

Gerar documento com:

- Curso.
- Turma.
- UC.
- Instrutor.
- Horas previstas.
- Horas realizadas.
- Horas restantes.
- Percentual de conclusão.

### 20.5. Relatório de alterações

Gerar documento com:

- Aula original.
- Nova data.
- Novo horário.
- Motivo da alteração.
- Usuário responsável.
- Data da modificação.

### 20.6. Planejamento completo

Gerar um documento com o planejamento das aulas de determinada turma durante um período selecionado.

## Formatação dos documentos

- Papel A4.
- Retrato ou paisagem.
- Cabeçalho institucional.
- Identificação SENAC WWW.
- Unidade SENAC Caldas Novas – GO.
- Nome do relatório.
- Data de emissão.
- Período consultado.
- Tabelas legíveis.
- Quebra automática de páginas.
- Numeração de páginas.
- Rodapé.
- Espaçamento adequado.
- Cores discretas.
- Preparação para impressão.

Utilizar o logotipo oficial somente se autorizado.

## Interface de exportação

Adicionar botão "Exportar PDF" nas telas:

- Calendário.
- Turmas.
- Instrutores.
- Cursos.
- UCs.
- Relatórios.

Permitir selecionar:

- Tipo de documento.
- Curso.
- Turma.
- Instrutor.
- Data inicial.
- Data final.
- Orientação da página.
- Incluir ou excluir aulas canceladas.

Adicionar opções:

- Visualizar PDF.
- Baixar PDF.
- Imprimir.

Permitir exportar somente aulas publicadas, evitando distribuir planejamentos ainda não aprovados.

---

# 21. RELATÓRIOS ADMINISTRATIVOS

Criar uma central de relatórios.

Relatórios disponíveis:

- Horários por turma.
- Horários por instrutor.
- Aulas por período.
- Carga horária por UC.
- Carga horária por instrutor.
- Disponibilidade.
- Indisponibilidades.
- Cancelamentos.
- Reagendamentos.
- Conflitos.
- Histórico de alterações.

Permitir filtros e exportação em PDF e CSV.

---

# 22. BANCO DE DADOS POSTGRESQL

Criar um modelo relacional normalizado.

Tabelas principais:

users

roles

instructors

courses

curricular_units

course_curricular_units

instructor_qualifications

classes

class_curricular_units

rooms

instructor_availability

instructor_unavailability

lessons

lesson_change_requests

lesson_change_history

academic_calendar

notifications

audit_logs

Configurar:

- Chaves primárias.
- Chaves estrangeiras.
- Índices.
- Constraints.
- Relacionamentos.
- Integridade referencial.
- Timestamps.
- Migrations.

Utilizar UUIDs para os identificadores principais.

Criar seed com dados fictícios para demonstração.

Não cadastrar dados reais de instrutores sem autorização.

---

# 23. API REST

Criar rotas versionadas utilizando:

/api/v1

## Autenticação

POST /auth/login

POST /auth/logout

GET /auth/me

## Instrutores

GET /instructors

POST /instructors

GET /instructors/:id

PATCH /instructors/:id

GET /instructors/:id/availability

POST /instructors/:id/unavailability

## Cursos

GET /courses

POST /courses

PATCH /courses/:id

## UCs

GET /curricular-units

POST /curricular-units

PATCH /curricular-units/:id

## Turmas

GET /classes

POST /classes

PATCH /classes/:id

## Aulas

GET /lessons

POST /lessons

PATCH /lessons/:id

POST /lessons/:id/reschedule

POST /lessons/:id/cancel

## Planejamento

POST /schedules/validate

POST /schedules/preview

POST /schedules/publish

## Relatórios

GET /reports/classes/:id/schedule/pdf

GET /reports/instructors/:id/schedule/pdf

GET /reports/workload/pdf

GET /reports/calendar/pdf

GET /reports/changes/pdf

Documentar todas as rotas utilizando Swagger / OpenAPI.

---

# 24. SEGURANÇA

Implementar:

- Autenticação segura.
- Senhas com Argon2id.
- JWT com expiração.
- Controle de permissões.
- Validação com Zod.
- Rate limiting.
- CORS restrito.
- Proteção contra SQL Injection.
- Tratamento de erros.
- Auditoria de ações.
- Variáveis de ambiente.
- Backup.
- Princípios da LGPD.

Não armazenar senhas em texto simples.

Não disponibilizar o PostgreSQL diretamente na rede.

Não permitir que instrutores acessem funções administrativas.

---

# 25. BACKUP E RECUPERAÇÃO

Como o sistema será instalado no computador do coordenador, implementar um mecanismo de backup confiável.

Requisitos:

- Backup automático diário do PostgreSQL.
- Retenção configurável.
- Possibilidade de backup manual.
- Exportação do arquivo de backup.
- Registro de sucesso ou falha.
- Procedimento de restauração.
- Testes periódicos de recuperação.

Utilizar pg_dump para gerar backups consistentes.

Armazenar cópias também em um destino separado do disco principal, definido pela equipe de TI, para reduzir o risco de perda de dados.

O backup não deverá depender da internet.

---

# 26. DOCKER COMPOSE

Criar um docker-compose.yml funcional contendo:

- frontend
- api
- postgres

O backend deverá ser utilizado pela API como módulo interno.

Requisitos:

- Volumes persistentes.
- Healthchecks.
- Política de reinicialização.
- Rede interna.
- Variáveis de ambiente.
- Dependências entre serviços.
- Logs.
- Build de produção.

Disponibilizar o frontend na rede local por meio de uma única porta configurável.

Não publicar a porta do PostgreSQL.

Não publicar diretamente portas internas desnecessárias.

Configurar o sistema para reiniciar automaticamente após a inicialização do Docker, desde que o Docker esteja em execução.

Documentar a inicialização automática no Windows.

---

# 27. TESTES AUTOMATIZADOS

Criar testes para:

1. Login válido.
2. Login inválido.
3. Permissões de acesso.
4. Cadastro de instrutor.
5. Cadastro de turma.
6. Cadastro de UC.
7. Criação de aula.
8. Conflito entre instrutores.
9. Conflito entre turmas.
10. Conflito entre salas.
11. Indisponibilidade.
12. Reagendamento.
13. Cancelamento.
14. Cálculo de carga horária.
15. Geração de PDF.
16. Exportação de relatórios.
17. Persistência no PostgreSQL.
18. Tentativas simultâneas de agendamento.

Testar especialmente a integridade dos horários e a preservação do histórico.

---

# 28. DOCUMENTAÇÃO

Gerar:

- README.md.
- Manual de instalação.
- Manual do administrador.
- Manual do coordenador.
- Manual do instrutor.
- Documentação da API.
- Diagrama de arquitetura.
- Diagrama entidade-relacionamento.
- Instruções de backup.
- Instruções de restauração.
- Guia de configuração da rede.
- Guia de execução no Docker.
- Roteiro de testes.

Toda a documentação deverá estar em português brasileiro.

---

# 29. ETAPAS DE DESENVOLVIMENTO

## Etapa 1 — Infraestrutura

- Criar monorepositório.
- Configurar TypeScript.
- Configurar Docker.
- Configurar PostgreSQL.
- Configurar Prisma.
- Criar API Express.
- Configurar frontend React.

## Etapa 2 — Autenticação

- Login.
- Usuários.
- Perfis.
- Permissões.

## Etapa 3 — Cadastros

- Instrutores.
- Cursos.
- UCs.
- Turmas.
- Salas.

## Etapa 4 — Disponibilidade

- Disponibilidade semanal.
- Indisponibilidades.
- Bloqueios.
- Solicitações.

## Etapa 5 — Calendário

- Visualização de aulas.
- Cadastro manual.
- Recorrência.
- Filtros.

## Etapa 6 — Conflitos

- Validação de instrutor.
- Validação de turma.
- Validação de sala.
- Validação de indisponibilidades.

## Etapa 7 — Reagendamento

- Alteração de aulas.
- Cancelamento.
- Solicitações.
- Histórico.

## Etapa 8 — Relatórios

- Carga horária.
- Calendário.
- Exportação PDF.
- Exportação CSV.

## Etapa 9 — Automação

- Geração automática de propostas de horários.
- Sugestões de datas.
- Sugestões de horários.
- Identificação de períodos disponíveis.

## Etapa 10 — Implantação

- Testes.
- Correções.
- Build de produção.
- Instalação no computador do coordenador.
- Configuração de rede.
- Backup.
- Documentação.
- Preparação da apresentação final.

---

# 30. CRITÉRIOS DE ACEITAÇÃO

O sistema somente deverá ser considerado funcional quando:

1. O administrador conseguir acessar o sistema.
2. O coordenador conseguir cadastrar instrutores.
3. O coordenador conseguir cadastrar cursos e UCs.
4. O coordenador conseguir cadastrar turmas.
5. O coordenador conseguir registrar a disponibilidade dos instrutores.
6. O coordenador conseguir criar horários.
7. O sistema impedir conflitos.
8. O sistema permitir reagendar aulas.
9. O histórico de alterações permanecer salvo.
10. A carga horária ser calculada corretamente.
11. O calendário exibir as aulas cadastradas.
12. O sistema gerar PDFs reais.
13. O PostgreSQL persistir os dados.
14. O sistema funcionar na rede local.
15. Os usuários acessarem pelo navegador.
16. Os dados permanecerem após reinicialização.
17. As permissões funcionarem corretamente.
18. O backup e a restauração forem testados.

---

# 31. INSTRUÇÕES FINAIS PARA O DESENVOLVIMENTO

Desenvolva o SENAC WWW como um sistema real, não apenas como um protótipo visual.

Todas as funcionalidades deverão utilizar dados persistidos no PostgreSQL.

Não utilizar dados estáticos como substitutos do banco.

Não criar botões sem funcionalidade.

Não criar páginas vazias apresentadas como concluídas.

Não duplicar regras de negócio.

Não permitir conflitos de horários.

Não apagar históricos de reagendamento.

Priorizar:

- Simplicidade.
- Organização.
- Desempenho.
- Segurança.
- Código limpo.
- Manutenibilidade.
- Facilidade de uso.
- Funcionamento offline na rede local.
- Instalação simplificada.
- Exportação profissional de PDFs.

A interface deverá estar inteiramente em português brasileiro.

Utilizar o fuso horário America/Sao_Paulo e apresentar datas no padrão brasileiro DD/MM/AAAA e horários no formato de 24 horas.

O sistema deverá estar preparado para uso no computador do coordenador do SENAC Caldas Novas – GO.

**Comece criando a arquitetura completa, o modelo de banco de dados, a estrutura de pastas e o Docker Compose. Depois implemente cada módulo gradualmente, com código real, testes e integração entre frontend, API, backend e PostgreSQL.**

Não tente entregar todas as funcionalidades em uma única implementação sem testes. Priorize um MVP operacional com cadastros, calendário, conflitos, reagendamento e exportação PDF antes de avançar para a geração automática de horários.