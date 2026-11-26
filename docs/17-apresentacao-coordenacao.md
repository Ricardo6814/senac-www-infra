# 17 — Apresentação prática do SENAC-WWW à coordenação

**Público:** coordenação da unidade SENAC de Caldas Novas – GO.  
**Objetivo:** demonstrar planejamento acadêmico, tratamento de imprevistos e acompanhamento de carga com menos conferências manuais.  
**Data da análise:** 21/11/2026. **Idioma:** português brasileiro. **Horário dos exemplos:** Brasília.  
**Natureza:** roteiro preparado a partir do código; não constitui apresentação realizada, aceite da coordenação nem comprovação de implantação em produção.

> Fala de abertura: “Vou apresentar situações que a coordenação enfrenta: organizar turmas, distribuir aulas, lidar com ausências e conferir o que ainda falta ministrar. Usaremos somente dados fictícios. Nosso foco é mostrar o trabalho que o sistema ajuda a executar e os pontos que continuam dependendo de decisão da equipe.”

> Complemento da entrega operacional: o texto antigo de 100 aulas foi substituído pela consulta do limite da instalação. A central da turma agora oferece pendências com ações e “Trocar horário com revisão”; a execução do piloto pode ser registrada em “Piloto e operação”. Ver [entrega-operacional.md](entrega-operacional.md). As revisões na seção 2.1 identificam a análise original do roteiro.

## 1. Como usar este roteiro

- **5 minutos:** use o percurso executivo da seção 4; comece com os cadastros preparados.
- **15 minutos:** use a seção 5; demonstre uma criação e um imprevisto completos.
- **30 a 45 minutos:** siga a seção 6 e as fichas indicadas. Cadastros volumosos devem estar preparados; não tente digitar toda a base durante a reunião.
- **Consulta completa:** as fichas F01–F28 incluem módulos de apoio, administração e operações opcionais. Não é viável demonstrar todos profundamente em 45 minutos. Use-as conforme as perguntas e em uma segunda sessão.
- Cada ficha apresenta fala, problema, acesso, campos/dados, cliques, resultado esperado, benefício e pergunta com resposta.
- Só diga “funcionou” quando a resposta real aparecer e a consulta confirmar a gravação. Não transforme um resultado esperado deste documento em resultado obtido.
- Se aparecer **Alterações não salvas**, **Continuar editando** mantém a tela; **Descartar alterações** permite sair sem gravar o registro. Quando um rascunho protegido existir, seu descarte é uma ação separada.
- As ações de escrita têm uma confirmação final. Clique no botão da tela, revise a confirmação e só então confirme. Cancelar não deve gravar.
- Diante de rótulo ou resultado diferente, interrompa essa etapa, registre a diferença e use a contingência. Não improvise capacidades.

**Perfis para a reunião:** uma janela com a coordenação, outra sessão isolada com João e uma janela administrativa reservada. Não confunda conta de acesso com cadastro de instrutor. O administrador prepara usuários, vínculos, salas e permissões; a coordenação opera apenas o seu escopo autorizado.

## 2. Base analisada e limites da apresentação

### 2.1 Revisões de referência

O roteiro foi elaborado na branch documental `docs/apresentacao-coordenacao`, a partir da infraestrutura estável abaixo. As revisões dos módulos são as fixadas em `integration-manifest.json` e não representam números de versão comercial.

| Repositório | Commit analisado |
| --- | --- |
| `senac-www-infra` | `0533f47f1eeb4d8af527b690a5db16f3ef77d40c` |
| `senac-www-front` | `80e72f179ebb75dd331a79571b370ad72657a5e6` |
| `senac-www-back` | `e850f3edc45f178144aef78a0891a84f77452ecd` |
| `senac-www-api` | `b97de3cd02e02996c1f0efaacdf5371aa282fa43` |
| `senac-www-database` | `82a7e55f5f4c593fdf2485ec818e49c9fcb178e3` |
| `senac-www-mobile` | `ce3485a5ef0eb24cdb1f1e1b53f1eb3e59ebcc55` |

### 2.2 O que não prometer

| Tema | Como apresentar com precisão |
| --- | --- |
| Ausência de instrutor | A solicitação pode ser aprovada/rejeitada e indicar aulas afetadas. Aprovação não substitui instrutor, cancela ou remarca essas aulas automaticamente. |
| Troca de horário da turma | O sistema protege aulas existentes incompatíveis. Reagende as aulas necessárias antes de reduzir a janela da turma. Não há migração automática de toda a grade. |
| Planejamento | Gera propostas sujeitas a disponibilidade, saldo e conflitos. Não é otimizador global, não garante a melhor grade e não rearranja aulas existentes sozinho. |
| Feriados | Demonstre bloqueio cadastrado no calendário acadêmico. Não prometa carga automática de todos os feriados municipais, estaduais e nacionais. |
| Dias de funcionamento | Novas operações respeitam segunda a sexta. Não ofereça sábado/domingo nesta implantação. Registros históricos não são apagados por isso. |
| Mais de 100 aulas | O limite técnico do servidor é configurável: padrão de 1.000, aceitando configuração de 1 a 5.000. A tela consulta o limite real da instalação. Ensaiar o volume configurado antes de prometê-lo. |
| Capacidade e equipamentos | Cadastro de capacidade/recursos auxilia a escolha. Não prometer validação automática de adequação pedagógica ou lotação por alunos sem conferência específica. |
| Relatórios | Exportação implementada em PDF e CSV. CSV pode ser aberto em planilhas; não anunciar exportação nativa XLSX. Há limite de 2.000 registros por documento, com recusa e orientação para filtrar. |
| Carga horária | Horas de relógio: 1h = 60 minutos. Carga sem alocação e carga ainda não realizada são conceitos diferentes. Rascunhos reservam recursos e carga; relatórios distribuíveis não incluem rascunhos. |
| Realização | Somente registrar aula efetivamente ocorrida, respeitando as validações. Não apresentar uma aula futura como realizada para produzir indicador. |
| Notificações | Avisos internos existem. Links dependem de referência reconhecida e acesso atual. Push depende de build/configuração/permissão; Expo Go não comprova push remoto Android. Não prometer WhatsApp, SMS ou e-mail automático. |
| App | Aplicativo Android/iOS existente; distribuição em loja e infraestrutura de push exigem preparação própria. Não demonstrar criação completa de cursos no celular: isso está no web. |
| Sem internet | Não há operação acadêmica completa offline nem fila automática de reenvio. Preserve o formulário e confira a gravação quando a resposta for incerta. |
| Segurança e alcance regional | Há perfis, escopo por unidade e verificações no servidor. Isso não substitui homologação, políticas da instituição, operação de backup ou avaliação de segurança. |
| Abrangência | O foco é planejamento de aulas. Não anunciar matrícula de alunos, frequência individual, notas, financeiro, folha, integração automática com outros sistemas SENAC ou aprovação institucional não comprovada. |

## 3. Cenário único da demonstração

### 3.1 Ambiente e pessoas

Use homologação isolada, identificada como **DEMONSTRAÇÃO — DADOS FICTÍCIOS**. O nome da unidade deve conter “Caldas Novas – DEMO”, UF GO, com acesso concedido às contas de teste. Não cadastre uma segunda unidade operacional real para fazer a apresentação.

| Pessoa fictícia | Conta de teste | Papel e vínculo |
| --- | --- | --- |
| Ana Costa — DEMO | `coordenacao.demo@example.invalid` | Coordenadora autorizada nas turmas A e B e na unidade DEMO |
| João Almeida — DEMO | `joao.demo@example.invalid` | Usuário Instrutor vinculado ao cadastro acadêmico de João |
| Maria Oliveira — DEMO | `maria.demo@example.invalid` | Usuária Instrutora vinculada ao cadastro acadêmico de Maria |
| Administração — DEMO | `administracao.demo@example.invalid` | Administrador; reservado à preparação e às fichas administrativas |

Senhas são definidas privadamente pelo administrador conforme a política da aplicação. Não inclua senhas reais, código de primeiro acesso, tokens ou `.env` em slides, gravações ou neste roteiro. Endereços `example.invalid` são fictícios e não devem receber mensagens.

### 3.2 Curso, UCs e instrutores

O curso é um exemplo didático de 240h, **não uma matriz oficial de curso técnico do SENAC**.

| Registro | Código | Carga | Responsável / habilitações |
| --- | --- | --- | --- |
| Desenvolvimento de Sistemas — DEMO | `DEMO-DS-240` | 240h | Presencial; ativo |
| Programação — DEMO | `DEMO-PROG` | 120h | João |
| Banco de Dados — DEMO | `DEMO-BD` | 60h | Maria |
| Redes — DEMO | `DEMO-REDES` | 60h | João; Maria também habilitada |

Ordem curricular: Programação = 1, Banco de Dados = 2, Redes = 3. João: área “Desenvolvimento e redes”; Maria: área “Banco de dados e redes”. Ambos ativos, com disponibilidade **segunda a sexta, 18:00–22:00**, cadastrada antes da alocação.

Habilitação é uma informação confirmada por quem cadastra; não significa que o sistema verificou diplomas. Instrutor responsável é definido no vínculo da UC com cada turma; o formulário de aula utiliza esse vínculo, sem oferecer troca livre de professor a cada gravação.

### 3.3 Ambientes e turmas

| Registro | Identificação | Configuração |
| --- | --- | --- |
| Laboratório de Informática 01 — DEMO | `DEMO-LAB01` | Laboratório; capacidade 25; computadores, projetor, internet |
| Laboratório de Informática 02 — DEMO | `DEMO-LAB02` | Laboratório; capacidade 25; mesmos recursos |
| Sala de Aula 01 — DEMO | `DEMO-SALA01` | Sala; capacidade 30; quadro, projetor |
| Desenvolvimento de Sistemas A — DEMO | `DEMO-TI-2027-A` | Curso DEMO-DS-240; 01/03/2027–30/11/2027; Noturno; seg–sex; janela 18:00–22:00; laboratório padrão 01 |
| Desenvolvimento de Sistemas B — DEMO | `DEMO-TI-2027-B` | Mesmo curso, período, turno e janela; laboratório padrão 02 |

Cada turma recebe as três UCs, respectivas cargas e responsáveis da tabela anterior. Vincule Ana às duas turmas. O mesmo nome de formação pode existir em turmas distintas; os códigos identificam cada oferta. Horário padrão e sala padrão não substituem a conferência de cada aula.

### 3.4 Aulas e acontecimentos: ordem obrigatória

As datas abaixo são futuras na data desta análise. Se a apresentação ocorrer depois, adapte **todo** o cenário de forma coerente e ensaie novamente, sem mudar apenas uma data isolada.

| Referência do roteiro | Ação | Resultado esperado |
| --- | --- | --- |
| A1 | Turma A, Programação/João, 01/03/2027, 19:00–22:00, Lab01, publicada | Reserva 3h |
| A2 | Turma A, Programação/João, 03/03/2027, 19:00–22:00, Lab01, publicada | Reserva mais 3h |
| B1 — tentativa | Turma B, Banco de Dados/Maria, 01/03/2027, 19:00–22:00, Lab01 | Recusada por sala ocupada; não gravar duplicidade |
| B1 — correção | Mesma aula, Lab02 | Grava 3h; não conflita com João no Lab01 |
| B2 — tentativa apenas | Turma B, Programação/João, 03/03/2027, 19:00–22:00, Lab02 | Recusada por instrutor ocupado em A2; turma B e Lab02 estão livres nesse dia |
| Ausência | João, 03/03/2027, 18:00–22:00; motivo pessoal, observação “Compromisso fictício da demonstração” | Solicitação pendente; após aprovação, A2 requer tratamento |
| A2 — remarcação | Mover para 04/03/2027, 19:00–22:00, Lab01; motivo “Ausência aprovada em 03/03 — DEMO” | Mesma aula, nova data e histórico; não criar outra aula por cima |
| B1 — troca de horário | Antes de alterar a turma B, reagendar B1 para 01/03/2027, 18:00–21:00, Lab02 | Mantém 3h; depois permite reduzir a janela da turma B para 18:00–21:00 |
| Bloqueio simulado | Calendário acadêmico: “Recesso simulado — DEMO”, 26/03/2027–26/03/2027, sem alocação | Impede novas aulas nessa data; não afirmar que é feriado oficial |
| Sequência A | Programação; 09/03/2027–30/06/2027; ter/qui/sex; 19:00–22:00; Lab01 com Lab02 alternativo; duração 180 min | Alocar o saldo real; com apenas A1/A2 de 3h, saldo 114h e 38 novas aulas |
| Planejamento B | Todas as UCs; 01/07/2027–30/11/2027; seg–sex; 18:00–21:00; Lab01/Lab02; 180 min por aula/dia; intervalo 0 | Se só B1 já estiver gravada, saldo 237h e 79 novas aulas |

A1, A2 e B1 são apelidos deste roteiro, não campos ou códigos criados automaticamente pela interface. Localize-as por turma, UC, data e horário.

**Controle de saldos:** antes da sequência, A/Programação tem 120h previstas, 6h planejadas, 114h sem alocação e 0h realizadas. Após sequência completa: 120h planejadas, 0h sem alocação, ainda 0h realizadas. Banco de Dados e Redes da turma A permanecem pendentes de planejamento. A turma B tem 240h previstas: B1 = 3h e plano = 237h. Não prometa esses números se a base contiver outras aulas, cancelamentos ou bloqueios.

**Não repetir gravações:** no ensaio, prepare uma cópia isolada limpa ou use a base já cadastrada e apenas consulte. Escolha um modo antes da reunião:

- **Modo criação:** não existem ainda os códigos DEMO; F04 cria o pacote e F05/F06 apenas conferem.
- **Modo consulta:** tudo está preparado; abra/edite sem salvar ou cancele. Não tente cadastrar os mesmos códigos novamente, salvo a tentativa negativa deliberada de F05.
- Não apague aulas e vínculos para “zerar” uma base que outras pessoas estejam usando. Restauração de homologação pertence à TI, fora da apresentação.

```mermaid
flowchart LR
    C[Curso DEMO] --> U[UCs e cargas]
    U --> T[Turmas A e B]
    I[Instrutores e disponibilidade] --> T
    T --> P[Prévia do planejamento]
    S[Salas e calendário acadêmico] --> P
    P --> V[Validação e confirmação]
    V --> A[Aulas publicadas]
    A --> N[Agenda e notificações]
    A --> R[Carga horária e relatórios]
```

## 4. Apresentação de 5 minutos — visão executiva

**Pré-condição:** cenário em modo consulta, A1/A2/B1 prontas, prévias não vencidas regeneradas na hora. Não digitar cadastros completos.

| Tempo | O que fazer | Fala exata |
| --- | --- | --- |
| 0:00–0:40 | Entrar como Ana; selecionar unidade DEMO; abrir Início e data 01/03/2027 | “Esta é a visão da coordenação. A unidade e o perfil delimitam o que posso consultar e alterar. Os indicadores vêm das aulas e solicitações cadastradas.” |
| 0:40–1:30 | Turmas → central da A → UCs e instrutores | “Aqui reúno responsáveis e carga horária da turma. Não preciso abrir várias telas para identificar o que ainda falta planejar.” |
| 1:30–2:30 | Calendário → mostrar A1 e B1 corrigida; exibir evidência identificada do ensaio da recusa no Lab01, sem tentar cadastrar B1 novamente | “As duas turmas podem ter aula no mesmo horário, mas não ocupar o mesmo laboratório. Quando há conflito, o sistema bloqueia a gravação; a coordenação escolhe outra opção.” |
| 2:30–3:30 | Abrir ausência aprovada e A2 remarcada → histórico | “Uma ausência não desaparece na conversa. Ela fica registrada; a coordenação decide a remarcação, e o histórico preserva o que mudou.” |
| 3:30–4:30 | Relatórios → Horário semanal por turma → A → 01/03–07/03/2027 → Gerar prévia → Visualizar PDF | “A mesma programação pode ser consultada e distribuída em documento, respeitando o acesso e o período selecionado.” |
| 4:30–5:00 | Voltar ao saldo da A | “A proposta é reduzir retrabalho e tornar pendências visíveis. O próximo passo é validar estas tarefas com a equipe, medir tempo e dificuldades e decidir a adoção com segurança.” |

Se o conflito exigir preenchimento demorado, mostre uma evidência do ensaio identificada como tal e faça a consulta ao vivo. Não diga que uma imagem é execução atual.

## 5. Apresentação de 15 minutos — um fluxo de ponta a ponta

| Tempo | Fichas e ação | Fala de transição |
| --- | --- | --- |
| 0–2 min | F01–F03: acesso, unidade, painel e pesquisa | “Vou começar pela rotina de quem coordena, não pela parte técnica.” |
| 2–4 min | F04/F08: curso preparado, currículo, instrutores e turmas | “O curso organiza a estrutura; cada turma identifica uma oferta e seus responsáveis.” |
| 4–7 min | F10–F12: criar A1, tentar B1 no mesmo laboratório, corrigir para Lab02 | “A verificação acontece antes de aceitar duas ocupações incompatíveis.” |
| 7–10 min | F13: ausência já pendente, aprovar e remarcar A2 | “A ausência pede uma decisão; o sistema não inventa uma substituição automática.” |
| 10–12 min | F16/F17: saldo e prévia da sequência A; não confirmar se o saldo não bater | “A prévia mostra o que cabe, o que falta e o que será gravado.” |
| 12–14 min | F21: gerar prévia e PDF do horário semanal; CSV se houver tempo | “A coordenação consulta a programação e produz um documento para comunicação.” |
| 14–15 min | F24: agenda de João no celular; fechamento | “O instrutor acompanha o que já foi publicado. Vamos homologar com a equipe antes de ampliar o uso.” |

Nesse percurso, preparar cadastros, A2 e sua solicitação pendente. Deixar A1 e B1 ainda não cadastradas para a criação ao vivo. Se a base já tiver essas aulas, consulte-as e use evidência identificada da tentativa recusada, em vez de recriá-las. Não cadastrar todos os usuários ao vivo.

## 6. Demonstração completa — 30 a 45 minutos

### Percurso principal de 40 minutos

**Estado inicial recomendado:** contas, curso, UCs, instrutores, turmas e ambientes preparados; ainda sem A1/A2/B1, ausência ou bloqueio simulado. Criar essas ocorrências durante as respectivas etapas. No trecho de cadastros, consultar os registros prontos, sem recriá-los. Se usar uma base totalmente pronta, substituir as gravações por consulta e evidências de ensaio identificadas. F14 é uma alternativa ao fluxo de ausência/remarcação, e não uma segunda alteração obrigatória da mesma A2.

| Tempo | Ação / fichas | Ponto de controle |
| --- | --- | --- |
| 0–3 | Contexto, F01–F03 | Unidade DEMO; perfil correto; data do painel ajustada |
| 3–8 | F04–F09: apresentar pacote, UCs agrupadas, turmas, ambientes e disponibilidade | Mostrar cadastros preparados; criar apenas o pacote se modo criação estiver ensaiado |
| 8–14 | F10–F12: A1/A2, conflito de laboratório e de João | Tentativas recusadas não acrescentam aulas |
| 14–20 | F13/F14: ausência, decisão, remarcação e diferença entre solicitação e alteração efetiva | A2 sai do dia 03 e aparece no dia 04 após aprovação/remarcação |
| 20–24 | F15/F16: troca de horário B e leitura da carga | Mudar B1 antes da janela B; A ainda tem 114h de Programação sem alocação |
| 24–30 | F19 antes de F17: cadastrar bloqueio; gerar e revisar sequência A; F18 apenas prévia do plano B | Não há aula no bloqueio; confirmar somente plano completo e coerente |
| 30–34 | F21/F22: PDF, CSV e notificação com destino | Arquivos abrem e filtros correspondem ao documento |
| 34–37 | F23/F24: recuperar rascunho e consultar agenda mobile | Não divulgar senha; não prometer envio push sem ensaio |
| 37–40 | Perguntas e proposta de piloto | Registrar restrições e critérios de aceite |

**Para 30 minutos:** reservar 5 min a cadastros já preparados; demonstrar somente um conflito; trocar F14 por consulta a uma solicitação pronta; não confirmar o plano B; apresentar app em 1 min.

**Para 45 minutos:** acrescentar 5 min para uma ficha de apoio escolhida pelo coordenador, entre F20/F25–F28. Não executar restauração de backup nem inativação de usuário conectado ao vivo.

**Fala de encerramento:** “Vimos cadastro, planejamento, controle de choque de horários, tratamento de ausência e consulta de resultados. A ferramenta apoia a coordenação, mas decisões pedagógicas, qualidade dos cadastros e autorização continuam com a instituição. Sugiro um piloto com tarefas reais em ambiente controlado, registro das dificuldades e avaliação conjunta antes de expandir.”

## 7. Fichas práticas — funcionalidades e situações acadêmicas

### F01 — Acesso, perfil, sessão e saída

- **Diga:** “Cada pessoa entra com sua conta. O acesso é definido pelo perfil e pelas unidades e turmas autorizadas.”
- **Problema:** uso compartilhado de credenciais e exposição de informações fora da responsabilidade da pessoa.
- **Acesso/permissão:** página Login; qualquer conta ativa; administração prepara as contas.
- **Campos/dados:** E-mail = conta de Ana da seção 3; Senha = senha privada de demonstração. Não projetar sua digitação nem abrir o arquivo de configuração.
- **Faça/clique:** preencher → **Entrar** → selecionar **Unidade** DEMO → ícone **Perfil do usuário** → **Meu perfil**. Mostrar nome e cargo reais da sessão. Ao final, **Sair do sistema** → primeiro **Cancelar**, depois repetir e confirmar **Sair**.
- **Resultado esperado:** acesso ao painel, identificação da conta; cancelamento mantém a sessão; confirmação encerra e protege as páginas.
- **Benefício:** responsabilidade individual e menor risco de acesso indevido.
- **Pergunta:** “Se a pessoa esquecer a senha?” **Responda:** “O administrador pode redefini-la no cadastro de usuários. Não vou prometer recuperação automática por e-mail. A sessão também tem prazo e um aviso nos minutos finais.” Não espere a expiração durante a apresentação; mostre evidência de ensaio ou explique o comportamento.

### F02 — Painel inicial e acessos rápidos

- **Diga:** “Começo pelo que exige atenção: aulas, solicitações e pendências do planejamento.”
- **Problema:** conferir agendas e recados separadamente.
- **Acesso/permissão:** **Início**; dados variam conforme o usuário autorizado.
- **Campos/dados:** data de referência **01/03/2027**. Com a data atual de 2026, as aulas de março não devem aparecer como aulas de hoje.
- **Faça/clique:** ajustar a data do painel; mostrar indicadores disponíveis, semana, solicitações e pontos de atenção; usar **Criar aula**, **Criar sequência**, **Carga horária**, **Disponibilidade** ou **Exportar relatórios**.
- **Resultado esperado:** os atalhos abrem a funcionalidade e preservam contexto quando implementado; números correspondem à base e ao período, não a um exemplo estático.
- **Benefício:** identificar prioridades e reduzir navegação.
- **Pergunta:** “O painel mostra tudo da regional?” **Responda:** “Ele respeita a unidade ativa e o perfil. Não é uma autorização para consultar todas as unidades nem promessa de painel regional consolidado.”

### F03 — Pesquisa global, menu e aparência

- **Diga:** “Podemos chegar ao módulo pela pesquisa sem percorrer todo o menu.”
- **Problema:** tempo perdido procurando telas e controles.
- **Acesso/permissão:** barra **Buscar no sistema...**, cabeçalho e menu lateral; todos os perfis, respeitando acesso.
- **Campos/dados:** pesquisar **DEMO-TI-2027-A** ou **Turmas**; não há dados a salvar.
- **Faça/clique:** **Ctrl+K** → digitar → usar setas → **Enter**; **Esc** fecha. Mostrar limpar busca, tema pelo botão sol/lua e recolher/expandir menu; no celular, **Abrir menu**.
- **Resultado esperado:** resultados autorizados, abertura do destino, tema alternado sem recarregar e preferência preservada quando o armazenamento estiver disponível.
- **Benefício:** orientação mais rápida e leitura confortável.
- **Pergunta:** “A busca libera uma página restrita?” **Responda:** “Não. Resultados e abertura continuam sujeitos às permissões. ‘Nenhum resultado’ pode indicar falta de registro ou de acesso.”

### F04 — Curso com UCs, instrutores e turmas no mesmo fluxo

- **Diga:** “Posso preparar a estrutura do curso e suas ofertas no mesmo formulário, evitando sair e recomeçar o preenchimento.”
- **Problema:** cadastros fragmentados e repetição de dados.
- **Acesso/permissão:** **Cursos → Cadastrar curso**; administrador ou coordenador autorizado. No modo consulta, abrir **Editar** sem recriar códigos.
- **Campos/dados:** curso DEMO-DS-240, nome, 240h, modalidade Presencial, status Ativo; UCs, cargas e ordens da seção 3.
- **Faça/clique:** **Cadastrar nova UC** para cada uma das três UCs, ou **Vincular UC existente** se elas já existirem. Abrir **Instrutores do curso** → **Adicionar instrutor ao curso** → modo novo/existente → nomes, e-mails e áreas de João/Maria → UCs habilitadas → confirmar habilitação. Abrir **Turmas do curso** → adicionar A e B → preencher códigos, nomes, período, turno, janela, dias úteis → vincular UCs e responsáveis. Revisar a soma 120 + 60 + 60 = 240h; **Cadastrar** e confirmação final.
- **Resultado esperado:** curso, UCs, instrutores e turmas coerentes persistem juntos; validação inválida impede o pacote. Depois conferir em cada lista. Preparar vínculos de conta e coordenação com a administração.
- **Benefício:** menos deslocamentos e menor risco de estrutura incompleta.
- **Pergunta:** “Criar professor aqui já cria login?” **Responda:** “Não. Cadastro acadêmico e conta de acesso são separados; o administrador faz o vínculo.”

### F05 — UCs por curso, carga e prevenção de duplicidade

- **Diga:** “O currículo fica organizado por curso, com carga explícita e verificação de duplicidade.”
- **Problema:** listas longas, UCs repetidas e interpretações erradas de horas.
- **Acesso/permissão:** **Unidades curriculares**; gestão por administrador/coordenador.
- **Campos/dados:** filtro curso DEMO-DS-240; Programação 120h, Banco de Dados 60h, Redes 60h. Na criação separada, usar os mesmos códigos somente se ainda não existirem.
- **Faça/clique:** selecionar o curso, expandir grupo e conferir vínculos; mostrar **Editar**. Para demonstração negativa, **Cadastrar unidade curricular**, tentar o código `DEMO-PROG` já existente com outra capitalização e demais campos válidos; confirmar se solicitado. Não substituir isso por uma tentativa com campos obrigatórios vazios. Fechar após a recusa.
- **Resultado esperado:** registro duplicado recusado e lista sem nova cópia; espaços e caixa entram nas regras de comparação existentes. Não assegurar que qualquer UC de nome semelhante seja sempre proibida fora do escopo validado.
- **Benefício:** currículo mais confiável e busca menos poluída.
- **Pergunta:** “Pode excluir uma UC usada?” **Responda:** “O servidor protege vínculos e histórico. Inativação ou revisão do cadastro pode ser necessária; não há limpeza automática de UCs antigas.”

### F06 — Instrutores e habilitações agrupadas

- **Diga:** “O responsável precisa estar habilitado para a UC. A seleção por curso evita procurar em uma lista única enorme.”
- **Problema:** escolher professor sem vínculo correto e se perder em muitas UCs.
- **Acesso/permissão:** **Instrutores → Editar João**; administrador/coordenador conforme autorização. Se criação separada for necessária, **Cadastrar instrutor** antes das turmas.
- **Campos/dados:** nome, e-mail, área, status e habilitações de João/Maria da seção 3; matrícula opcional; conta de acesso vinculada, quando apresentada ao administrador.
- **Faça/clique:** abrir grupo do curso DEMO, conferir Programação/Redes para João e Banco de Dados/Redes para Maria; procurar outro grupo e retornar sem perder seleções. Se alterar, **Salvar alterações** e confirmar; se apenas consultar, cancelar sem gravação.
- **Resultado esperado:** habilitações preservadas; um instrutor inelegível não deve ser apresentado como livremente válido para qualquer UC. Conta vinculada permite agenda própria.
- **Benefício:** responsáveis organizados e menos erros no vínculo turma/UC.
- **Pergunta:** “Isso comprova a qualificação profissional?” **Responda:** “Não. É um registro de habilitação confirmado pela gestão; a verificação documental continua sendo institucional.”

### F07 — Salas e laboratórios

- **Diga:** “Cadastramos os ambientes que podem ser reservados e deixamos seus recursos visíveis para a escolha.”
- **Problema:** reserva de sala ambígua e uso simultâneo do mesmo laboratório.
- **Acesso/permissão:** **Salas e laboratórios → Cadastrar sala ou laboratório**, janela administrativa. Coordenador consulta e usa as opções autorizadas; não assumir permissão administrativa de edição.
- **Campos/dados:** nomes, identificações, tipo, capacidade e recursos da seção 3; status Ativo. Recursos em linhas separadas, conforme o formulário.
- **Faça/clique:** conferir os dois laboratórios e a sala; demonstrar **Editar** sem mudar o ambiente já em uso; cadastrar apenas se a base estiver no modo criação. Confirmar cadastro e consultar a lista.
- **Resultado esperado:** ambientes distintos nas opções de alocação; identificação inválida/repetida ou capacidade inválida deve produzir validação.
- **Benefício:** referências claras para escolher e conferir ocupação.
- **Pergunta:** “O sistema sabe se o software da disciplina está instalado?” **Responda:** “Não automaticamente. Recursos cadastrados ajudam, mas a adequação do ambiente precisa ser validada pela equipe.”

### F08 — Turma como central de trabalho e modelos

- **Diga:** “A turma concentra suas UCs, responsáveis, carga e próximas aulas; não preciso repetir a busca em vários módulos.”
- **Problema:** dados espalhados e retrabalho ao abrir outra oferta do mesmo curso.
- **Acesso/permissão:** **Turmas → clicar no nome Desenvolvimento de Sistemas A — DEMO**; coordenação vinculada ou administração. O nome da turma é o link para sua central; conferir o código antes.
- **Campos/dados:** A e B da seção 3. Na criação separada: código, nome, curso, datas, turno, dias, horários, sala padrão, coordenadores, UCs, cargas e responsáveis.
- **Faça/clique:** mostrar abas **Resumo**, **UCs e instrutores**, **Horários**, **Salas**, **Pendências**, **Histórico**. Usar **Adicionar UC ou cadastrar instrutor nesta turma**, **Editar carga e instrutor** e **Consultar ou ajustar aula**. Mostrar **Duplicar estrutura da turma**, sem salvar uma terceira oferta. Em Resumo, modelo “Estrutura DS — DEMO”; **Salvar modelo**; na lista, **Usar modelo de turma** e cancelar após conferir.
- **Resultado esperado:** vínculos e aulas reais visíveis; edição abre na própria central. Modelos/duplicação exigem completar novos dados e não copiam aulas, histórico, responsáveis e matrículas como se fossem a mesma oferta.
- **Benefício:** continuidade do trabalho e reaproveitamento controlado da estrutura.
- **Pergunta:** “Duas turmas podem usar o mesmo curso?” **Responda:** “Sim. A e B usam o mesmo currículo, mas têm códigos e planejamento próprios.”

### F09 — Disponibilidade semanal dos instrutores

- **Diga:** “Antes de planejar, registramos os períodos em que cada instrutor está disponível.”
- **Problema:** oferecer um horário que o professor não pode cumprir.
- **Acesso/permissão:** **Disponibilidade**; João consulta/edita o próprio cadastro quando permitido; coordenação autorizada gerencia os responsáveis de suas turmas.
- **Campos/dados:** selecionar João; adicionar cinco períodos, de segunda a sexta, 18:00–22:00. Repetir para Maria na preparação.
- **Faça/clique:** **Adicionar período** → dia, início e fim → **Salvar disponibilidade** → confirmação. Não acrescentar uma segunda cópia dos períodos numa base pronta; apenas consultar.
- **Resultado esperado:** grade persistida sem sobreposição inválida; novas aulas devem respeitar a disponibilidade. Fins de semana não são opções para nova operação.
- **Benefício:** planejar a partir de condições concretas.
- **Pergunta:** “Mudar a disponibilidade move as aulas?” **Responda:** “Não. Pode indicar aulas afetadas e restringir novas alocações; aulas existentes exigem tratamento pela gestão.”

### F10 — Aula manual, rascunho, publicação e filtros

- **Diga:** “Posso criar uma aula específica e decidir quando torná-la visível ao instrutor.”
- **Problema:** programar uma ocorrência sem conferência de turma, UC, professor e ambiente.
- **Acesso/permissão:** **Calendário de aulas → Nova aula**, administrador/coordenador autorizado.
- **Campos/dados:** A1 da seção 3: turma A, UC e instrutor responsável Programação/João, Lab01, 01/03/2027, início 19:00, fim 22:00; situação Rascunho inicialmente.
- **Faça/clique:** preencher → **Salvar rascunho** → confirmação final; localizar no calendário → detalhes → **Confirmar publicação** → **Publicar aula** na confirmação. Criar A2 como publicada se ainda não existir. Mostrar botões **Dia**, **Semana**, **Mês** e filtros disponíveis por turma, curso, UC, instrutor, sala e turno. Se filtros estiverem recolhidos, expandi-los; usar turma A e período de março.
- **Resultado esperado:** rascunho reserva o horário, mas não aparece ao instrutor; publicação aceita aparece na agenda dele. Não há aula nova na simples navegação ou prévia.
- **Benefício:** preparação reservada e comunicação do plano aprovado.
- **Pergunta:** “Por que não escolho qualquer professor nesta aula?” **Responda:** “O responsável vem do vínculo da UC com a turma, reduzindo escolhas inconsistentes.”

### F11 — Dois instrutores querendo o mesmo laboratório

- **Diga:** “Maria está disponível e a turma B também, mas o laboratório já foi reservado por outra aula.”
- **Problema:** duas turmas em um único laboratório no mesmo horário.
- **Acesso/permissão:** **Calendário de aulas → Nova aula**, após A1 publicada.
- **Campos/dados:** B1 tentativa: B, Banco de Dados/Maria, Lab01, 01/03/2027, 19:00–22:00, Publicada.
- **Faça/clique:** **Publicar aula** → confirmar → ler o conflito; conferir que não surgiu segunda aula. Alterar apenas para Lab02 e reenviar, com nova confirmação. Se aparecer **Buscar alternativas**, consultar as opções reais e revisar antes de salvar.
- **Resultado esperado:** tentativa no Lab01 recusada; gravação no Lab02 aceita se nada mudou na base.
- **Benefício:** evita dupla reserva sem impedir aulas simultâneas em espaços diferentes.
- **Pergunta:** “Ele troca o laboratório sozinho?” **Responda:** “Há propostas de alternativas em fluxos específicos. A escolha e a confirmação continuam com a coordenação; não existe remanejamento irrestrito de todas as aulas.”

### F12 — Instrutor em duas turmas e turma com duas aulas

- **Diga:** “Sala livre não basta: professor e turma também precisam estar livres.”
- **Problema:** João receber dois compromissos simultâneos ou a turma receber duas aulas incompatíveis.
- **Acesso/permissão:** **Calendário de aulas → Nova aula**, antes da remarcação de A2.
- **Campos/dados:** B2 tentativa: B, Programação/João, Lab02, 03/03/2027, 19:00–22:00. João já tem A2 no Lab01; B e Lab02 estão livres.
- **Faça/clique:** tentar publicar e confirmar; ler bloqueio de instrutor; cancelar o formulário. Para conflito isolado de turma, tentar A/Banco de Dados/Maria no Lab02 em 03/03/2027, 19:00–22:00, enquanto A2 ainda está nesse dia; depois cancelar. Maria e Lab02 estão livres em 03/03; B1 ocupa esses recursos somente em 01/03.
- **Resultado esperado:** ambas as tentativas recusadas; quantidade de aulas permanece igual. Não tentar corrigir trocando só a sala num conflito de professor.
- **Benefício:** evita uma agenda inviável para equipe e alunos.
- **Pergunta:** “Quem prevalece se duas pessoas salvarem ao mesmo tempo?” **Responda:** “O servidor revalida a gravação e pode recusar uma proposta que deixou de estar livre. Uma prévia não é reserva garantida; atualizamos e revisamos.”

### F13 — Instrutor precisa faltar e coordenação remarca

- **Diga:** “Vamos registrar a ausência, decidir sobre ela e tratar a aula afetada sem perder o histórico.”
- **Problema:** faltas combinadas fora do sistema sem atualizar o planejamento.
- **Acesso/permissão:** sessão de João → **Solicitações → Nova solicitação**; depois sessão de Ana → mesma lista → **Detalhes** da solicitação.
- **Campos/dados:** João, 03/03/2027, 18:00–22:00, motivo Pessoal, observação fictícia da seção 3. Não usar informações médicas reais.
- **Faça/clique:** João envia a solicitação e confirma. Ana filtra Pendentes → Detalhes → decisão **Aprovar indisponibilidade**, observação “Ausência analisada — DEMO” → **Confirmar decisão** e confirmação final. Mostrar A2 afetada. Abrir A2 no calendário → **Reagendar** → nova data 04/03/2027, 19:00–22:00, Lab01, motivo da seção 3 → enviar e confirmar.
- **Resultado esperado:** solicitação aprovada; A2 mantém registro/histórico, muda de data após remarcação aceita. Aprovar sozinho não move a aula.
- **Benefício:** decisão rastreável e tratamento explícito do impacto.
- **Pergunta:** “Uma ausência aprovada resolve todas as aulas?” **Responda:** “Não. A coordenação precisa tratar cada aula afetada. Uma nova reserva no período indisponível será validada e pode ser recusada.”

### F14 — Solicitação de alteração de aula pelo instrutor

- **Diga:** “O instrutor pode solicitar uma mudança sem alterar unilateralmente a programação.”
- **Problema:** mudanças de data sem ciência da coordenação.
- **Acesso/permissão:** João → aula pública → **Solicitar alteração**; Ana → **Alterações de aulas** → detalhes da solicitação.
- **Campos/dados:** modo de consulta: usar solicitação preparada referente a A2; modo alternativo ao F13: João propõe 04/03/2027, 19:00–22:00, motivo “Solicitação de remarcação — DEMO”. Não executar dois pedidos de remarcação redundantes para a mesma A2 na mesma reunião.
- **Faça/clique:** preencher Nova data, Novo início, Novo fim e Motivo → enviar e confirmar; mostrar status Pendente. Na coordenação, abrir detalhes, conferir proposta, escolher aprovação/rejeição e preencher os campos de decisão exigidos pela tela; confirmar. Em base já remarcada pelo F13, apenas consultar o fluxo ou rejeitar um pedido preparado sem mudar a agenda.
- **Resultado esperado:** pedido pendente não muda aula; aprovação válida aplica a mudança atomicamente; conflito na revisão bloqueia a mudança.
- **Benefício:** autonomia para solicitar com governança para decidir.
- **Pergunta:** “A aprovação dispensa conferir horário?” **Responda:** “Não. A proposta é validada novamente na decisão. Outra aula pode ter ocupado o horário desde o pedido.”

### F15 — Turma precisa trocar de horário

- **Diga:** “Mudar o padrão não deve deixar aulas antigas fora das condições permitidas da turma.”
- **Problema:** alterar a janela da turma e esquecer compromissos já marcados.
- **Acesso/permissão:** **Turmas → B → Editar turma e responsáveis**, antes do plano em lote B.
- **Campos/dados:** nova janela B = 18:00–21:00, turno Noturno, dias úteis mantidos. B1 inicialmente está em 19:00–22:00.
- **Faça/clique:** tentar salvar a janela com fim 21:00; ler a recusa por aulas incompatíveis. Cancelar edição. Abrir B1 → Reagendar para 01/03/2027, 18:00–21:00, Lab02; motivo “Ajuste do horário da turma B — DEMO”; confirmar. Retornar à turma B, ajustar janela para 18:00–21:00, salvar e confirmar.
- **Resultado esperado:** primeira alteração bloqueada; após ajustar a aula, novo padrão aceito. A turma A continua com sua própria janela.
- **Benefício:** evita alteração cadastral que contrarie a agenda existente.
- **Pergunta:** “É possível mover o semestre inteiro com um clique?” **Responda:** “Não há esse fluxo global de migração de aulas. Aulas existentes devem ser revisadas; o novo padrão orienta novos planejamentos.”

### F16 — Carga horária pendente e modal em horas

- **Diga:** “Aqui distingo o que ainda não recebeu aula do que ainda não foi efetivamente ministrado.”
- **Problema:** tratar aula apenas planejada como carga cumprida ou interpretar minutos como horas.
- **Acesso/permissão:** **Carga horária**, filtro turma A; ou central A → **UCs e instrutores → Editar carga e instrutor**. Instrutor consulta sem gestão administrativa irrestrita.
- **Campos/dados:** A/Programação = 120h previstas; antes da sequência, A1/A2 somam 6h. Na modal conferir Horas previstas = 120, Minutos adicionais = 0; duração estimada de aula = 180 minutos. Não reduzir a carga curricular apenas para “zerar pendência”.
- **Faça/clique:** mostrar carga total, planejada, realizada e sem alocação; abrir **Cargas em Horas** e a estimativa de aulas; fechar sem alterar. Se houver necessidade pedagógica autorizada, editar horas/minutos dentro dos limites, salvar e confirmar; não executar essa variação no cenário principal.
- **Resultado esperado:** 114h ainda sem alocação no ponto indicado. Após planejar, a falta de realização continua até aulas efetivamente realizadas.
- **Benefício:** planejamento baseado em saldo verdadeiro.
- **Pergunta:** “As 114h significam que os alunos já cursaram 6h?” **Responda:** “Não. As 6h estão planejadas. Carga realizada é registrada separadamente, após a aula.”

### F17 — Planejar vários meses com sequência de uma UC

- **Diga:** “Em vez de cadastrar dezenas de ocorrências, gero uma proposta para o saldo, reviso e só depois confirmo.”
- **Problema:** digitar manualmente cada aula de uma UC longa.
- **Acesso/permissão:** **Calendário de aulas → Criar sequência**; administrador/coordenador da turma.
- **Campos/dados:** turma A; Programação/João; Lab01; 09/03/2027–30/06/2027; ter/qui/sex; 19:00–22:00; **Usar esta carga** para carregar o saldo; horas/minutos adicionais devem refletir o saldo consultado. Em **Configurações avançadas · busca de alternativas**, marcar **Buscar horários e salas alternativos**; duração 180 minutos; intervalo entre tentativas 15 minutos; Lab02 alternativo.
- **Faça/clique:** seguir **Continuar** nas etapas de turma/UC, sala, período e carga; revisar saldo; **Gerar prévia da sequência**. Ler quantidade, datas, duração, salas, dias omitidos e falta de carga. Com saldo 114h, esperar 38 novas aulas de 3h; não considerar concluído se faltar carga. **Publicar sequência** → revisar resumo → **Confirmar geração**; conferir calendário e carga.
- **Resultado esperado:** proposta válida sem gravação na prévia; gravação integral só após confirmação e nova validação. A data bloqueada é evitada; o plano expira em dez minutos e precisa ser regenerado se parâmetros mudarem.
- **Benefício:** rapidez com revisão antes do compromisso.
- **Pergunta:** “Ele escolhe sempre o melhor horário?” **Responda:** “Não. Ele busca propostas conforme as condições informadas. A coordenação avalia conveniência e pedagogia.”

### F18 — Planejar o saldo de várias UCs da turma

- **Diga:** “Também posso revisar um plano com várias UCs na ordem do curso, preservando aulas já existentes.”
- **Problema:** distribuir o currículo inteiro em operações isoladas sem ver o saldo conjunto.
- **Acesso/permissão:** **Calendário de aulas → Planejar UCs**; turma B autorizada.
- **Campos/dados:** B; salas Lab01/Lab02; **De** 01/07/2027, **Até** 30/11/2027; dias seg–sex; janela 18:00–21:00; duração máxima 180 min; carga máxima por dia 180 min; intervalo entre novas aulas 0 min.
- **Faça/clique:** **Gerar prévia do planejamento** → revisar ordem, responsáveis, datas, salas e faltas. Se apenas B1 estiver cadastrada, são 237h e 79 novas aulas. Se incompleto, ler motivos e ajustes sugeridos, ampliar período/janelas válidas ou rever recursos; gerar outra prévia. Na apresentação curta, apenas revisar e fechar; se houver tempo e ensaio, **Publicar plano das UCs** e confirmação final.
- **Resultado esperado:** plano completo pode ser confirmado; incompleto não deve ser gravado como se fosse completo. Aulas existentes não são rearranjadas. A modal consulta o limite configurado na instalação; esta massa de 79 respeita o limite padrão.
- **Benefício:** revisão conjunta do currículo e compreensão dos impedimentos.
- **Pergunta:** “Ele coloca todas as UCs em paralelo?” **Responda:** “Este fluxo respeita a ordem curricular e as regras da busca. Não devemos prometer uma otimização pedagógica global ou ignorar a revisão humana.”

### F19 — Calendário acadêmico e bloqueios

- **Diga:** “Um período sem funcionamento precisa estar registrado para que o planejamento possa respeitá-lo.”
- **Problema:** gerar aulas em recesso ou outra data bloqueada.
- **Acesso/permissão:** **Calendário acadêmico → Novo período**, na sessão de Administrador; a coordenação consulta os períodos. Preparar antes da sequência A e depois retornar à conta Ana.
- **Campos/dados:** nome “Recesso simulado — DEMO”, tipo Bloqueio, início/fim **26/03/2027**, opção que permite alocação desmarcada.
- **Faça/clique:** na sessão administrativa, **Novo período**, preencher nome, tipo e datas → salvar e confirmar. Consultar o evento no calendário de aulas. Na sequência A, revisar que 26/03 não foi usado; tentativa manual nessa data deve ser recusada.
- **Resultado esperado:** bloqueio persistido; novas reservas incompatíveis recusadas. Se houver aulas anteriores afetadas, ler o aviso e tratá-las, sem afirmar que foram canceladas automaticamente.
- **Benefício:** calendário institucional considerado no planejamento.
- **Pergunta:** “Todos os feriados já vêm prontos?” **Responda:** “Não estou demonstrando importação automática de feriados. A equipe mantém os eventos aplicáveis e precisa conferir o calendário oficial.”

### F20 — Reagendamento por arraste, cancelamento, realização e histórico

- **Diga:** “Mudanças precisam de motivo e histórico; mover um bloco na tela não significa alteração silenciosa.”
- **Problema:** perder o horário anterior ou contabilizar uma aula cancelada como reserva ativa.
- **Acesso/permissão:** calendário → aula → **Reagendar**, **Cancelar aula**, **Ver histórico de alterações**; ações dependem do estado e da permissão.
- **Campos/dados:** A2; motivo de cancelamento “Cancelamento didático — DEMO”; se arrastar, usar data/horário ensaiados e cancelar a confirmação para preservar o cenário principal.
- **Faça/clique:** arrastar A2 para outro dia → revisar a janela de remarcação → **Voltar/Cancelar**. Mostrar que a posição original continua. Abrir histórico da remarcação já feita. Para demonstrar cancelamento persistido, fazer apenas após sequência/relatórios principais: **Cancelar aula**, informar motivo, enviar e confirmar. Registrar antes/depois da carga. Para realização, usar **Registrar aula realizada** somente em uma aula passada, efetivamente ocorrida e autorizada; as aulas futuras de 2027 deste cenário não devem ser concluídas hoje.
- **Resultado esperado:** cancelamento mantém aula/histórico e libera sua reserva; cancelar A2 de 3h após a sequência deixa 3h novamente sem alocação. Remarcação aceita mantém histórico. Realização futura não deve ser prometida.
- **Benefício:** rastreabilidade sem apagar o acontecimento.
- **Pergunta:** “Excluir a aula é igual a cancelar?” **Responda:** “Não. O fluxo demonstrado preserva a aula cancelada e o histórico; não apresentamos exclusão física de aula como recurso.”

### F21 — Relatórios, PDF, CSV e impressão

- **Diga:** “Agora transformamos o planejamento em informação que a coordenação pode conferir e compartilhar.”
- **Problema:** montar documentos manualmente a partir de várias consultas.
- **Acesso/permissão:** **Relatórios**, ou **Exportar PDF** no calendário/cadastros. Coordenação somente no seu escopo; instrutor tem restrições, inclusive nos relatórios administrativos.
- **Campos/dados:** tipo **Horário semanal por turma**; turma A; 01/03/2027–07/03/2027; Paisagem. Depois **Carga horária** com período 01/03/2027–30/11/2027. Aplicar curso/instrutor/UC/sala quando pertinentes.
- **Faça/clique:** **Gerar prévia** → conferir registros → **Visualizar PDF**, **Baixar PDF**, **Exportar CSV**. No visualizador, **Imprimir PDF**; se indisponível, **Abrir em nova aba** e imprimir pelo navegador. Alterar filtro deve exigir nova prévia. Não distribuir arquivo com seleção antiga.
- **Resultado esperado:** documentos com filtros, período e dados públicos autorizados; CSV legível em planilha. Histórico de alterações é filtrado pela data da alteração, não pela data futura da aula: para demonstrá-lo, usar o dia real da apresentação como período.
- **Benefício:** comunicação padronizada e conferência de planejamento.
- **Pergunta:** “Por que a carga do relatório difere do painel?” **Responda:** “O relatório considera o período selecionado e suas regras de publicação. O painel interno pode incluir rascunhos e acumulados diferentes. Precisamos ler período e legenda antes de comparar.”

**Os 12 tipos implementados — mesma sequência de cliques e estes ajustes de campos:**

| Tipo apresentado na tela | Seleção demonstrativa | O que observar / pergunta e resposta |
| --- | --- | --- |
| Horário semanal por turma | A, 01/03–07/03 | Até sete dias; “Mostra a semana toda?” — “A consulta é semanal e as aulas seguem os dias úteis da implantação.” |
| Agenda do instrutor | João, março/2027 | Aulas públicas próprias/autorizadas; “Vejo outros professores?” — “Somente conforme perfil e escopo.” |
| Calendário mensal | março/2027, mesmo mês | Distribuição no mês; “Posso misturar meses?” — “Neste tipo, use um único mês.” |
| Carga horária | A, março–novembro/2027 | Prevista, pública, realizada e saldo conforme período; não confundir saldo com ausência de aula futura |
| Histórico de alterações | Período real da apresentação, A | Antes/depois e motivo autorizados; “Por que vazio em março?” — “A mudança foi registrada hoje, não necessariamente na data da aula.” |
| Planejamento do período | A, março–junho/2027 | Distribuição publicada; “Rascunho sai?” — “Não nos documentos distribuíveis.” |
| Disponibilidade semanal | João | Grade cadastrada; “Disponível significa sala livre?” — “Não; a sala é validada separadamente.” |
| Indisponibilidades | João, março/2027 | Ausência registrada e estado; acesso a detalhes é restrito; não distribuir motivos pessoais sem necessidade |
| Conflitos e impedimentos | A/B e período do exemplo | Diagnóstico conforme escopo; tentativa recusada pode não gerar registro persistido para relatório. “Por que não aparece o erro que acabamos de ver?” — “O sistema impediu a gravação; não criamos conflito persistido só para preencher relatório.” |
| Cancelamentos | A, após F20 | Só terá linha se uma aula pública tiver sido cancelada; ajustar inclusão de canceladas quando a tela permitir |
| Aulas reagendadas | A, março/2027 | A2 remarcada; ler período/regra do documento, sem assumir filtro idêntico ao histórico de alterações |
| Carga horária por instrutor | João, março–novembro/2027 | Totais do instrutor no escopo e período; não equivale automaticamente a folha/pagamento |

Os documentos têm limite técnico de 2.000 registros. Para volume maior, dividir período/filtros; não prometer arquivo truncado ou exportação ilimitada. CSV é formato de intercâmbio, não um vínculo vivo com o sistema. Para confirmar presença de registro, use a prévia; não prever totais sem consultar os dados atuais.

### F22 — Notificações com acesso ao registro

- **Diga:** “O aviso pode levar à aula ou solicitação relacionada, sem obrigar a pessoa a procurar tudo de novo.”
- **Problema:** aviso sem contexto e mudança que passa despercebida.
- **Acesso/permissão:** sino no cabeçalho ou **Notificações**; cada conta consulta seus próprios avisos.
- **Campos/dados:** avisos gerados pelos fluxos de ausência/remarcação do cenário; não há campo a preencher na leitura.
- **Faça/clique:** abrir sino → ler título, conteúdo, horário e leitura → **Abrir registro relacionado**, quando existir → consultar destino → voltar e **Marcar como lida**, confirmando se solicitado.
- **Resultado esperado:** aviso persistido, indicador atualizado e destino real autorizado. Se o aviso antigo não tem referência reconhecida, pode não ter botão.
- **Benefício:** menos navegação e contexto para agir.
- **Pergunta:** “O link contorna uma permissão removida?” **Responda:** “Não. O acesso é verificado novamente. Ter recebido um aviso não concede acesso permanente ao registro.”

### F23 — Confirmações, rascunhos e conexão instável

- **Diga:** “O sistema pede revisão antes de alterar dados e protege vários preenchimentos interrompidos.”
- **Problema:** salvar acidentalmente, perder texto ou repetir gravação por falta de resposta.
- **Acesso/permissão:** formulários autorizados; exemplo na central A → edição de carga. Senhas não entram nos rascunhos.
- **Campos/dados:** abrir carga sem salvar valor novo; depois da sequência, alterar apenas um campo de texto de um cadastro de demonstração, por exemplo descrição do curso para “Texto temporário do ensaio”; não modificar carga para número incompatível.
- **Faça/clique:** esperar indicação de proteção disponível; digitar → aguardar **Rascunho salvo** quando houver suporte → tentar fechar → **Continuar editando**. Fechar com **Descartar alterações** não deve ser descrito como apagar automaticamente todas as cópias de rascunho. Reabrir → **Continuar rascunho**, quando oferecido, ou **Descartar rascunho** se quiser limpar a cópia própria. Cancelar cadastro na confirmação final. Teste offline só no ensaio, desconectando exclusivamente o cliente de teste e restabelecendo a rede depois.
- **Resultado esperado:** cancelamento não grava; campos permanecem ou podem ser recuperados nos formulários suportados; aviso de falta de rede; nenhuma fila automática de reenvio.
- **Benefício:** menos retrabalho e menos risco de duplicidade.
- **Pergunta:** “Se der timeout, posso clicar várias vezes?” **Responda:** “Não. A gravação pode ter chegado ao servidor. Preserve os dados, reconecte e confira o registro antes de reenviar. O bloqueio de cliques simultâneos não equivale a garantia universal de repetição segura.”

### F24 — Aplicativo do instrutor e recursos por perfil

- **Diga:** “O instrutor acompanha a programação publicada e pode participar dos fluxos de solicitação pelo celular.”
- **Problema:** depender do computador ou de uma grade enviada que já ficou desatualizada.
- **Acesso/permissão:** app instalado/aberto no ambiente ensaiado; conta João vinculada e autorizada à unidade DEMO. O endereço deve ser alcançável pelo aparelho.
- **Campos/dados:** **Servidor HTTPS** = endereço real de homologação fornecido pela TI; e-mail de João; senha privada. Não digitar `localhost` no celular como se apontasse para o servidor da unidade.
- **Faça/clique:** **Entrar** → unidade DEMO → abas **Início**, **Agenda**, **Disponibilidade**, **Pedidos**, **Notificações**. Na agenda, consultar A1/A2 publicadas; preencher **De (DD/MM/AAAA)** = 01/03/2027 e **Até (DD/MM/AAAA, até 93 dias)** = 31/03/2027 → **Aplicar período**. A próxima aula de hoje pode estar vazia; a agenda aceita consulta de até 93 dias por período. Em Notificações, **Abrir registro relacionado** quando oferecido. Em Disponibilidade/Pedidos, mostrar os controles da própria conta sem recriar a ausência já aprovada. Mostrar **Sair**, cancelando primeiro.
- **Resultado esperado:** dados do mesmo servidor e do mesmo usuário; rascunhos administrativos não aparecem como agenda pública. Perfil administrativo pode ter aba Gestão, sem equivaler a todos os módulos web.
- **Benefício:** consulta e acompanhamento próximos ao instrutor.
- **Pergunta:** “Todo Android recebe push pelo Expo Go?” **Responda:** “Não. Notificação interna e push são diferentes. Push requer build compatível, serviço e credenciais configurados, permissão e ensaio no aparelho. No Expo Go Android não vou prometer esse envio remoto.”

## 8. Fichas de apoio e administração — fora do percurso principal

### F25 — Importação revisável de CSV

- **Diga:** “Quando já existem planilhas, podemos revisar um lote antes de gravar, sem sobrescrever cadastros silenciosamente.”
- **Problema:** redigitar planilhas e importar dados errados sem revisão.
- **Acesso/permissão:** **Importar planilha**, administrador/coordenador; salas somente quando disponibilizadas ao administrador.
- **Campos/dados:** **Cadastro** = UCs; **Baixar modelo CSV**. Utilizar o formato baixado com as três UCs da seção 3. Se já existem na base, usar o arquivo somente para demonstrar a recusa de duplicidades; não confirmar uma segunda criação. Não inventar cabeçalhos que não constem no modelo.
- **Faça/clique:** selecionar Arquivo CSV ou Conteúdo CSV → **Gerar prévia da importação** → ler erros e possíveis duplicidades. No modo criação alternativo, importar UCs antes do curso e referenciá-las no F04; somente lote válido → **Confirmar importação de N registros** → digitar **CONFIRMAR** na confirmação reforçada.
- **Resultado esperado:** prévia não grava; lote inválido bloqueado; confirmação válida grava lote inteiro ou reverte. Turmas importadas não ganham automaticamente todos os vínculos de UC/instrutor.
- **Benefício:** revisão em lote com menos digitação.
- **Pergunta:** “Basta enviar meu Excel?” **Responda:** “A entrada implementada é CSV UTF-8 no modelo. Há limite de 100 registros e 50.000 caracteres por lote; é preciso conferir referências e campos.”

### F26 — Usuários, unidades e permissões

- **Diga:** “A coordenação não precisa administrar infraestrutura; a TI prepara acessos e cada pessoa trabalha dentro do seu escopo.”
- **Problema:** conta sem vínculo, acesso amplo demais ou mistura entre unidades.
- **Acesso/permissão:** janela administrativa → **Usuários**, **Unidades e acessos**; não esperar esses controles na conta Ana.
- **Campos/dados:** contas da seção 3; nome, e-mail, perfil, estado ativo e senha definida privadamente; unidade DEMO/GO e acesso autorizado; coordenação vinculada às turmas A/B.
- **Faça/clique:** abrir usuário de demonstração → conferir perfil; abrir unidade → conferir usuários autorizados; não remover a permissão da própria sessão. Para explicar alteração, preencher apenas em homologação, revisar consequências e **CONFIRMAR** quando exigido. Demonstrar seletor de unidade apenas com outra unidade fictícia previamente autorizada, sem trocar para dados reais.
- **Resultado esperado:** usuários e unidades acessíveis conforme autorização; cursos/UCs/habilitações compartilhados e turmas/salas/calendários separados por unidade, conforme arquitetura atual.
- **Benefício:** organização regional e responsabilidade sobre acessos.
- **Pergunta:** “Perfil coordenador já vê todas as turmas?” **Responda:** “Não. Perfil, unidade e vínculos de turma precisam estar corretos. Alterações de acesso podem revogar sessões; a administração deve revisá-las.”

### F27 — Auditoria, backup e ambiente

- **Diga:** “Além da operação acadêmica, há controles de acompanhamento e recuperação administrados pela TI.”
- **Problema:** desconhecer quem alterou registros e não perceber falhas nas cópias.
- **Acesso/permissão:** janela administrativa → **Auditoria**, **Backups**, **Ambiente**.
- **Campos/dados:** Auditoria: filtrar pelo dia real da apresentação e ações dos registros DEMO. Backups/Ambiente: apenas consultar estado e configuração não secreta; não preencher credenciais.
- **Faça/clique:** consultar eventos, autor/ação/data disponíveis; em Backups, ler última cópia, falha e última verificação, quando presentes. Mostrar botões manuais somente se o agente estiver configurado; não disparar restauração de produção. Em Ambiente, consultar parâmetros existentes e explicar minutos por hora-aula separadamente de horas de relógio; não mudar parâmetros durante a reunião.
- **Resultado esperado:** estado real exibido, inclusive indisponibilidade/falha. Uma cópia existente não comprova restauração bem-sucedida; conferir verificação registrada e ensaio de recuperação pela TI.
- **Benefício:** acompanhamento operacional e responsabilidade definida.
- **Pergunta:** “O backup elimina qualquer risco de perda?” **Responda:** “Não. Precisamos de retenção, armazenamento adequado e testes de restauração. Não prometemos recuperação nunca ensaiada.”

### F28 — Edição, inativação e exclusão de cadastros

- **Diga:** “Nem todo registro deve ser apagado. O histórico e os vínculos são protegidos.”
- **Problema:** excluir parte da estrutura e deixar aulas sem referência.
- **Acesso/permissão:** ações **Editar**, **Excluir** ou status do cadastro nas listas autorizadas; sala e usuário exigem administração.
- **Campos/dados:** escolher Sala de Aula 01 — DEMO, sem aulas, somente para mostrar confirmação cancelada; curso/UC/turma já vinculados servem para explicar impedimento. Não introduzir um registro diferente no cenário sem registrá-lo no controle do ensaio.
- **Faça/clique:** ações da linha → **Excluir** → ler identificação e consequência → **Cancelar**; consultar que o registro permanece. Se for indispensável demonstrar exclusão efetiva, fazê-la apenas numa cópia isolada da base, depois de todos os demais fluxos, com registro sem vínculos; **Confirmar exclusão** e consultar ausência. Para inativação, abrir edição, escolher status Inativo e revisar a confirmação; no percurso principal, cancelar.
- **Resultado esperado:** cancelar preserva; registros protegidos geram recusa; exclusão permitida remove somente o alvo confirmado. Aula cancelada é diferente de cadastro excluído.
- **Benefício:** evita remoção acidental e preserva integridade.
- **Pergunta:** “Posso apagar tudo e começar de novo?” **Responda:** “Não pela rotina de demonstração. Dados reais não devem ser apagados para corrigir um problema de operação; a gestão revisa vínculos, estados e histórico.”

## 9. Perguntas que a coordenação pode fazer

Use respostas curtas e complemente com a ficha correspondente. Se não souber algo da instalação real, diga que vai confirmar com a TI; não invente uma resposta.

| Pergunta | Resposta sugerida, para falar |
| --- | --- |
| “O que isso muda em relação à planilha?” | “Centraliza vínculos, aulas, disponibilidade e carga; verifica incompatibilidades no salvamento e mantém histórico. A redução de tempo deve ser medida no piloto.” |
| “Quanto trabalho vamos economizar?” | “Ainda não temos medida operacional da sua equipe. Vamos comparar as mesmas tarefas antes e depois, registrando tempo, cliques e retrabalho.” |
| “É um sistema oficial aprovado pelo SENAC?” | “Esta apresentação demonstra o projeto. Adoção, uso de marca, segurança e integração dependem da avaliação e autorização da instituição.” |
| “Posso usar em outras unidades?” | “A estrutura contempla unidades e acessos, mas cada implantação precisa de configuração e homologação. Não vou garantir operação regional sem esse processo.” |
| “Uma mudança chega imediatamente a todos?” | “Depois de gravada, fica disponível no servidor; a consulta precisa atualizar. Notificações e push têm condições próprias. Não prometemos entrega instantânea em qualquer conexão.” |
| “O professor pode trocar de turma sozinho?” | “Ele consulta sua agenda e faz solicitações permitidas. Alterações administrativas ficam com os perfis autorizados.” |
| “Um professor pode ministrar UCs diferentes?” | “Sim, se estiver habilitado e vinculado, com disponibilidade e sem sobreposição.” |
| “Podemos trocar o responsável de uma UC já com aulas?” | “Há restrições para preservar as aulas e o histórico. O cadastro não faz substituição automática das aulas existentes; é necessário analisar o caso.” |
| “Como fica um atraso ou aula com duração diferente?” | “Planejamento e realização precisam ser registrados conforme os controles disponíveis. Não estamos apresentando ponto eletrônico nem frequência de alunos.” |
| “Horas de 50 minutos são iguais às horas da carga?” | “Não devemos presumir isso. A carga usa minutos de relógio; há parâmetros de equivalência apresentados separadamente. A instituição define a regra aplicável.” |
| “E se faltarem salas ou horários?” | “A prévia explica os impedimentos encontrados e pode sugerir ajustes. Ela pode não completar a carga; nesse caso revisamos os parâmetros, sem gravar um plano incompleto como completo.” |
| “Existem sábados letivos?” | “Nesta configuração as novas operações estão restritas a segunda a sexta. Se a operação institucional mudar, isso exige análise e alteração validada.” |
| “Posso planejar seis meses de uma vez?” | “Sim, dentro das datas, saldo, disponibilidade e limites técnicos. A prévia da sequência aceita até 366 dias; o lote precisa caber nos recursos e ser revisado.” |
| “Mais de 100 aulas funcionam?” | “O servidor atual tem limite configurável, padrão 1.000, e há testes para sequências maiores que 100. A modal consulta o limite do servidor; ainda precisamos ensaiar o lote pretendido na instalação.” |
| “Esse sistema decide a melhor ordem pedagógica?” | “Não substitui a coordenação. A ordem e os parâmetros são informados e a proposta precisa de revisão pedagógica.” |
| “Se eu fechar o navegador, perco tudo?” | “Vários formulários têm rascunho protegido, mas é preciso observar a indicação de salvamento. Não é garantia para qualquer campo ou dispositivo, e senhas não são recuperadas por rascunho.” |
| “Funciona sem internet?” | “Não como sistema acadêmico offline completo. Preserve o preenchimento e reconecte. Escritas sem resposta precisam ser conferidas antes de repetir.” |
| “Posso enviar PDF pelo WhatsApp?” | “Você pode baixar o PDF e seguir os procedimentos de compartilhamento autorizados pela instituição. Envio automático pelo sistema não foi demonstrado.” |
| “Tem frequência, notas e matrícula de aluno?” | “Esses recursos não fazem parte do escopo demonstrado. O código da turma não é um módulo de matrícula de alunos.” |
| “E acesso indevido a dados pessoais?” | “Há autenticação e verificação de escopo no servidor. Ainda precisamos cumprir políticas de acesso, privacidade, retenção e avaliação institucional; testes não equivalem a certificação.” |
| “Já podemos colocar em produção?” | “A decisão depende do piloto, validação da TI, backup/restauração, infraestrutura e aceite dos responsáveis. A demonstração sozinha não é esse aceite.” |
| “Quem presta suporte?” | “Precisamos definir responsáveis, canal, prioridades e processo de atualização antes da adoção. Este roteiro não estabelece contrato ou prazo de atendimento.” |

## 10. Checklist de preparação

### Até o dia anterior — responsável: apresentador e TI

- [ ] Escolher duração e fichas; confirmar se será modo criação ou consulta.
- [ ] Confirmar homologação isolada, sem dados reais e sem envio push a usuários reais.
- [ ] Conferir revisão instalada frente ao manifesto analisado; se diferente, revisar os rótulos e limitações antes de usar este roteiro.
- [ ] Verificar acesso da coordenação à unidade DEMO e às turmas A/B.
- [ ] Verificar contas ativas, vínculos de João/Maria e disponibilidade semanal; credenciais fora de slides e gravações.
- [ ] Conferir códigos únicos e evitar duplicar a massa existente; separar base de ensaio da base da reunião.
- [ ] Conferir salas, capacidades declaradas, recursos e habilitações com nomes da seção 3.
- [ ] Ensaiar a ordem A1/A2 → conflitos → ausência → remarcação → janela B → bloqueio → planos. Confirmar saldos em cada marco.
- [ ] Cadastrar somente o bloqueio simulado; conferir se existem outros bloqueios que alterem as quantidades previstas.
- [ ] Abrir todos os relatórios que serão mostrados, testar PDF/CSV e impressão no navegador da reunião.
- [ ] Guardar PDF/CSV e capturas do ensaio com data e revisão, identificados como evidências anteriores, sem dados pessoais.
- [ ] Testar servidor no celular pela rede e endereço corretos; verificar certificado, conta e unidade. Não pressupor publicação nas lojas.
- [ ] Testar a conexão do projetor, resolução, zoom e legibilidade; tema claro costuma facilitar projeção, mas validar no local.
- [ ] Confirmar backup e recuperação de homologação com a TI; não programar restauração durante a reunião.
- [ ] Preparar plano de contingência e registrar contato de suporte da apresentação.

### Quinze minutos antes — responsável: apresentador

- [ ] Abrir navegador atualizado, sem extensões/pop-ups interferindo e sem abas pessoais.
- [ ] Abrir coordenação, instrutor e administração em sessões separadas; identificar visualmente cada sessão.
- [ ] Selecionar unidade DEMO e data correta; contas podem ter expirado desde o ensaio.
- [ ] Validar consulta simples e uma exportação; não repetir gravações usadas no roteiro.
- [ ] Deixar arquivo do roteiro e PDFs de apoio acessíveis localmente.
- [ ] Preparar smartphone com bateria, rede e app funcionando; silenciar notificações pessoais.
- [ ] Não deixar prévia assinada aberta esperando toda a reunião: a validade é de dez minutos; regenerar na hora.
- [ ] Confirmar com o coordenador o tempo disponível e o foco: planejamento, ausências ou relatórios.

### Durante e depois

- [ ] Dizer quando uma ação é tentativa negativa planejada e quando é falha inesperada.
- [ ] Esperar a resposta real antes de declarar sucesso; reconsultar ao menos um registro salvo.
- [ ] Anotar perguntas, dificuldades, decisões e limitações reconhecidas.
- [ ] Não afirmar ganho de produtividade não medido ou aprovação institucional inexistente.
- [ ] Sair das contas ao encerrar; manter ou limpar apenas a base isolada conforme combinado com a TI.
- [ ] Propor piloto com coordenação e instrutores, seguindo [roteiro-piloto-usabilidade.md](roteiro-piloto-usabilidade.md).

## 11. Plano de contingência

**Fala padrão:** “Esta etapa não apresentou o resultado esperado. Vou preservar os dados, registrar a ocorrência e seguir com uma evidência identificada do ensaio ou outro fluxo que esteja disponível. Não vou confirmar uma operação incerta nem tratar essa falha como funcionamento normal.”

| Situação | Ação imediata e limite | Fala e continuidade |
| --- | --- | --- |
| Não entra na conta | Conferir endereço, usuário e estado de sessão; uma nova tentativa após conferir. Não projetar senha nem contornar permissão usando conta real de outra pessoa. | “Vamos verificar o acesso de demonstração. Enquanto isso, mostro a gravação do ensaio, identificada como anterior.” |
| Sessão expirou | Entrar novamente; conferir unidade, registro e rascunho antes de reenviar. | “O prazo da sessão protege o acesso. Vou retomar a conta e verificar onde paramos.” |
| API/rede indisponível | Manter formulário aberto; não insistir no salvar; pedir à TI diagnóstico. Limitar a tentativa de recuperação a dois minutos. | “Sem conexão, não vou afirmar que a gravação falhou nem repetir às cegas.” Seguir com PDF/captura local. |
| Salvar ficou sem resposta | Consultar o registro em outra consulta, após reconectar, antes de nova gravação. | “A resposta é incerta. Primeiro verificamos se o servidor registrou a operação.” |
| Conflito não esperado | Ler mensagem, conferir data/UC/sala/professor, indisponibilidades, rascunhos e unidade. Não apagar reservas para forçar sucesso. | “A base mudou ou há uma restrição que precisamos revisar.” Mostrar motivo e uma alternativa real, ou seguir ao relatório. |
| Conflito planejado não aparece | Parar a tentativa e conferir se A1/A2 existem e se horário/UC estão corretos. Se a aula indevida foi gravada, não declarar teste aprovado; registrar e tratar em homologação com autorização. | “O resultado divergiu do ensaio; precisamos investigar antes da adoção.” |
| Plano incompleto | Ler saldo e impedimentos; gerar uma nova prévia com parâmetros válidos se houver tempo. Nunca afirmar que todo o currículo foi planejado. | “O sistema não encontrou espaço suficiente nessas condições; isso precisa de decisão sobre período e recursos.” |
| Prévia expirou | Gerar outra prévia e revisar novamente; não tentar reutilizar o token ou pular validação. | “A proposta precisa estar atualizada antes da confirmação.” |
| Saldo diferente de 114h/237h | Conferir registros adicionais, cancelados, rascunhos e duração; apresentar o saldo real. | “Os números dependem da base. Vou usar o valor consultado, sem forçar o exemplo.” |
| PDF não abre/print bloqueado | Usar Baixar PDF ou Abrir em nova aba; abrir PDF do ensaio só se o arquivo atual não funcionar. | “A exportação e o visualizador são etapas distintas; este arquivo de apoio é do ensaio.” |
| CSV com acentos/colunas ruins na planilha | Importar como CSV UTF-8 com separador compatível com o arquivo, em vez de editar o cadastro para resolver visualização. | “O arquivo precisa ser aberto com a configuração de importação adequada.” |
| App não conecta | Conferir servidor alcançável, rede, HTTPS, unidade e conta; não trocar para HTTP público nem expor a API na internet para improvisar. | “O web permanece disponível; a conectividade do aparelho será verificada separadamente.” |
| Push não chega | Consultar aviso interno no app/web; não prometer que Expo Go ou notificações desabilitadas receberão push. | “O registro interno existe; a entrega remota depende da configuração e permissão do aparelho.” |
| Sem autorização | Conferir perfil/unidade/vínculo com a administração; não conceder acesso amplo durante a reunião só para vencer a restrição. | “A restrição é relevante; faremos a correção formal do acesso de demonstração.” |
| Falha de backup | Não atualizar, restaurar ou tentar apagar volumes na reunião; encaminhar à TI. | “A recuperação precisa estar validada antes de uma mudança operacional.” |

**Não fazer:** editar banco diretamente, apagar volumes, desativar validações, executar comandos de produção, revelar segredos, chamar imagem antiga de execução atual ou registrar um teste que falhou como aprovado.

## 12. Registro de ensaio e encaminhamento

Preencher após cada ensaio. O estado inicial abaixo não afirma execução desta demonstração.

| Item | Esperado | Obtido / evidência | Estado inicial |
| --- | --- | --- | --- |
| Unidade e perfis | Somente acesso autorizado | A preencher, sem credenciais | Não executado neste roteiro |
| Pacote curso/UC/instrutor/turma | Dados consistentes e persistidos | A preencher | Não executado neste roteiro |
| Conflito de laboratório | Recusa em Lab01; sucesso em Lab02 | A preencher | Não executado neste roteiro |
| Conflito de instrutor/turma | Recusa e ausência de duplicidade | A preencher | Não executado neste roteiro |
| Ausência e remarcação | Decisão registrada e A2 no dia 04 | A preencher | Não executado neste roteiro |
| Mudança da turma B | Proteção inicial; aceite após ajustar B1 | A preencher | Não executado neste roteiro |
| Carga e sequência A | Saldo consultado; proposta integral válida | A preencher | Não executado neste roteiro |
| Plano B | Prévia coerente e decisão consciente de confirmar ou apenas consultar | A preencher | Não executado neste roteiro |
| Relatórios | Arquivo e filtros conferidos | A preencher | Não executado neste roteiro |
| Rascunho e confirmação | Cancelar preserva; recuperar quando disponível | A preencher | Não executado neste roteiro |
| App/notificação | Agenda pública e destino autorizado | A preencher | Não executado neste roteiro |

**Encaminhamento para falar:** “Sugiro começar com uma turma de homologação, uma pessoa da coordenação e dois instrutores. Vamos medir se conseguem planejar, tratar uma ausência e exportar um documento sem ajuda. Qualquer acesso indevido, perda de dados ou duplicidade bloqueia a expansão até correção e nova validação.”

Registre: data, revisão instalada, perfis, dispositivo, tarefa, duração, passos repetidos, erros, resultado, evidência e responsável pelo próximo passo. Não registrar dados pessoais desnecessários. Separar “recurso implementado”, “ensaio bem-sucedido” e “aceite da unidade”: são verificações diferentes.

## 13. Fontes e verificação documental

A lista usa caminhos relativos à raiz da infraestrutura integrada, onde os módulos são clones independentes. No repositório `senac-www-docs`, esses caminhos identificam fontes nos outros repositórios, não arquivos locais do próprio docs.

| Área conferida | Fontes principais |
| --- | --- |
| Menus, perfis, cabeçalho e rotas | `frontend/src/layouts/AppLayout.tsx`, `frontend/src/main.tsx`, `frontend/src/components/header/HeaderAccount.tsx` |
| Painel e pesquisa | `frontend/src/pages/HomePage.tsx`, `frontend/src/components/GlobalSearch.tsx` |
| Curso integrado e habilitações | `frontend/src/components/academic/CatalogForm.tsx`, `CourseSetupFields.tsx`, `frontend/src/pages/AcademicPage.tsx` |
| Turma e validação de mudança de janela | `frontend/src/components/academic/ClassForm.tsx`, `frontend/src/pages/ClassWorkspacePage.tsx`, `backend/src/modules/academic/class-service.ts` |
| Calendário e ciclo da aula | `frontend/src/pages/CalendarPage.tsx`, `frontend/src/components/calendar/LessonForm.tsx`, `LessonDetails.tsx`, `LessonActionForm.tsx`, `DragLessonDialog.tsx` |
| Sequência, lote e limites | `frontend/src/components/calendar/LessonSeriesForm.tsx`, `BatchPlanForm.tsx`, `backend/src/modules/schedules/series.ts`, `batch.ts`, `planning-limits.ts`, `service.ts` |
| Disponibilidade e solicitações | `frontend/src/pages/AvailabilityPage.tsx`, `RequestsPage.tsx`, `LessonChangeRequestsPage.tsx`, `frontend/src/components/availability/RequestForm.tsx` |
| Carga, relatórios e filtros | `frontend/src/components/workload/WorkloadAction.tsx`, `frontend/src/pages/WorkloadPage.tsx`, `ReportsPage.tsx`, `frontend/src/types/reports.ts`, `backend/src/modules/reports/` |
| Confirmações, rascunhos e rede | `frontend/src/components/feedback/`, `frontend/src/services/feedback/`, `frontend/src/hooks/useFormDraft.tsx`, `api/src/routes/experience.ts` |
| Avisos e aplicativo | `backend/src/modules/notifications/service.ts`, `frontend/src/pages/NotificationsPage.tsx`, `frontend/src/types/availability.ts`, `mobile/App.tsx`, `mobile/src/` |
| Administração | `frontend/src/pages/UsersPage.tsx`, `RegionalPage.tsx`, `EnvironmentPage.tsx`, `frontend/src/pages/operations/ImportPage.tsx`, `AuditPage.tsx`, `BackupPage.tsx` |
| Base da análise | `integration-manifest.json`, `docs/entrega-usabilidade.md`, `docs/roteiro-piloto-usabilidade.md` |

**Verificação realizada para este arquivo:** inspeção dos códigos e rótulos acima, confronto das permissões e regras críticas, revisão das datas/dias úteis, consistência de cargas e ordem dos cenários e checagem das referências documentais. Esta tarefa não executou cadastros nem alterou registros da instalação da unidade. Os testes de software das entregas anteriores não são registrados aqui como apresentação realizada.

**Problema identificado na análise original e corrigido na entrega operacional:** a frase de limite fixo de 100 aulas foi substituída por consulta ao limite real da instalação, e o guia de automação foi atualizado. Documentos de versões antigas são registros históricos. Não se deve confundir o limite de aulas com o limite de registros por lote de importação CSV.
