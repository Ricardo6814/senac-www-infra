# Usabilidade e operação regional

## Diagnóstico antes da alteração

A aplicação já tinha serviços de domínio, autenticação, permissões por perfil e turma, bloqueios transacionais e controle de versão nas aulas. API e backend são camadas do mesmo processo Node; continuam assim. Os cadastros relacionados de curso/turma já existiam e foram preservados. Não havia entidade de unidade, concessões regionais nem recuperação de formulários após desmontagem. Cursos, UCs, habilitações e disponibilidade de instrutores são recursos compartilhados.

## Entrega por frente

| Frente | Uso concreto |
| --- | --- |
| Rascunhos | Cursos (incluindo novas UCs, instrutores e turmas), turmas, instrutores, UCs, salas, nova aula e sequência: retomar ou descartar; sincronização privada com revisão concorrente; cópia local AES-GCM. App: formulário de indisponibilidade separado por instrutor e alteração de aula separado por aula, protegido pelo SecureStore. |
| Cadastro no contexto | Mantidos os fluxos atômicos de curso com UCs/docentes/turmas e turma com UCs/docentes. Adicionado cadastro de sala em diálogo próprio sem fechar a turma. Criar uma sala é uma confirmação independente: cancelar a turma não exclui essa sala. |
| Central da turma | Clique no nome da turma. Resumo, UCs/instrutores, horários, salas, pendências e histórico. Edição no contexto, calendário filtrado e visualização das UCs ainda sem vínculo. |
| Modelos e duplicação | Salve um modelo na central ou duplique a estrutura. Código/matrícula e datas precisam ser informados novamente. Não copia aulas, solicitações, auditoria, coordenadores ou dados pessoais de instrutores. Responsáveis e sala são revistos no novo cadastro. |
| Conflitos com alternativas | Na falha de criação de aula, “Sugerir horários e salas disponíveis”. Até três opções verificadas, busca limitada a 120 tentativas, até dez salas e oito dias. A escolha apenas preenche o formulário: salvar revalida permissões, disponibilidade, bloqueios, carga, sobreposições e deslocamento. O gerador recorrente mantém sua busca automática existente. |
| Busca e preferências | Busca de curso, UC, instrutor, turma e sala; turmas recentes autorizadas; filtros de cadastro na URL; última seleção e visualizações nomeadas privadas por usuário/unidade. |
| App por perfil | Atalhos para próximas aulas/indisponibilidade do instrutor e aulas/pedidos da gestão; mantém o painel real já existente, próxima aula, mudanças e pedidos. Unidade ativa com limpeza de listas e descarte de respostas antigas; escolha lembrada no armazenamento protegido. |
| Regional | Cursos, UCs e habilitações compartilhados; salas, turmas, aulas e calendário acadêmico por unidade; concessão por usuário; administrador regional; visão de contagens por unidade; nome institucional e deslocamento configuráveis. |

## Primeiro acesso regional

1. Atualize **todos os componentes nas revisões do manifesto da infraestrutura**, preservando o `.env` e o volume.
2. Entre como ADMIN e abra **Unidades e acessos**.
3. Confira a unidade original Caldas Novas/GO; todos os registros anteriores continuam nela. Seu cadastro pode ser editado pela API documentada, sem excluir registros.
4. Cadastre as demais unidades e conceda acesso aos usuários. ADMIN acessa todas as unidades; COORDINATOR continua precisando também do vínculo de coordenação da turma. INSTRUCTOR continua vendo somente as próprias aulas publicadas.
5. Escolha a unidade no cabeçalho ou no app. A seleção é validada no servidor a cada requisição. Não é uma autorização enviada pelo navegador.
6. Configure deslocamento por direção quando necessário. Sem regra específica, vale o padrão regional (inicialmente 60 minutos); na mesma unidade, não há deslocamento adicional.

Remover uma concessão revoga sessões. Uma lista explicitamente vazia não recupera acesso à unidade original. Contas legadas sem configuração explícita permanecem compatíveis somente com a unidade original; contas novas criadas na interface recebem a unidade ativa.

A disponibilidade é compartilhada porque o instrutor é o mesmo profissional entre unidades. Avisos administrativos de alterações desse recurso são genéricos, sem motivos privados ou detalhes de aulas de outra unidade. Reservas de outras unidades podem impedir o agendamento, mas seus detalhes não são expostos na mensagem de conflito.

## Rascunho não é cadastro

O rascunho aceita preenchimento incompleto e não cria UC, instrutor, turma ou aula. A confirmação usa os validadores normais. Os registros acadêmicos continuam sujeitos às permissões e às transações existentes.

A cópia local web é cifrada com AES-GCM, nonce aleatório e associação ao usuário, unidade e formulário. A chave é obtida após autenticação e permanece em memória. Senhas/tokens não entram no rascunho. O conteúdo local só pode ser retomado após autenticar novamente. O servidor guarda rascunhos privados com validade de 30 dias; a cópia do navegador também expira. Ao confirmar o cadastro, as cópias são limpas; um marcador local protegido evita restaurar uma cópia já confirmada se a limpeza remota falhar.

Se aparecer um rascunho anterior, escolha **Continuar rascunho** ou **Descartar rascunho** antes de iniciar outro preenchimento protegido. Uma revisão alterada em outra janela recebe 409; não há sobrescrita silenciosa. Se a proteção não puder iniciar, a tela informa o erro: mantenha o formulário aberto. Não há fila de gravações acadêmicas offline. Filas de rascunhos e preferências são invalidadas ao trocar de conta ou unidade; voltar à unidade anterior não reativa uma fila antiga.

No app, o armazenamento local usa SecureStore, separado por usuário/unidade/formulário/instrutor ou aula e conferido pelo endereço do servidor; não sincroniza rascunhos entre aparelhos. Retomar exige confirmação. As notificações nativas continuam desabilitadas no Expo Go, preservando os avisos internos.

## Concorrência e medições

Os novos formulários de edição de catálogos/turmas enviam `expectedUpdatedAt`, verificado sob o bloqueio de escrita acadêmica. Uma edição antiga recebe 409. Clientes antigos que ainda não enviam essa condição continuam compatíveis; migre-os antes de depender dessa proteção em toda integração. Aulas mantêm a versão obrigatória; carga horária mantém a comparação dos valores anteriores; sequências mantêm token de plano e proteção contra repetição.

A página de unidades mostra eventos reais de abertura, confirmação, recuperação e falha de formulário, com duração média e contagem, sem conteúdo digitado. Tempo de formulário aberto não mede produtividade de pessoas. Fechamentos com preenchimento não confirmado podem gerar eventos de abandono; chamadas interrompidas pela rede/fechamento não são contabilidade infalível. Nenhum dado de piloto é inventado.

## Migration e recuperação

Migration: `202611200001_regional_foundation`. Cria unidades/concessões, vínculos de unidade, rascunhos, modelos, preferências, métricas e deslocamentos. As FKs compostas impedem turma/sala e aula/turma/sala de unidades diferentes. A identificação de sala passa a ser única por unidade. Código de turma continua único regionalmente para manter compatibilidade.

A migration usa uma transação. A proteção imutável da auditoria é suspensa **somente dentro dessa transação**, para preencher a nova coluna de unidade; conteúdo, autor, data e ação não são alterados. A proteção é reativada antes do commit. Falha reverte integralmente.

Existe SQL de reversão em `database/prisma/rollback/202611200001_regional_foundation.sql`, destinado à recuperação antes de uso regional. Recusa prosseguir se houver outra unidade ou dados das funções novas. Não executá-lo automaticamente nem apagar histórico de migrations para forçar reaplicação. Após uso regional, o caminho seguro é restaurar um backup validado e as revisões de código compatíveis, ou preparar uma migration corretiva. O teste `npm run test:migration` exercita atualização legada, proteção da auditoria e reversão em banco descartável.

## Atualizar no Linux/Kali

No clone da infraestrutura, com árvore Git limpa e backup configurado:

```bash
git pull --ff-only origin main
bash scripts/bootstrap-repositorios.sh
python3 scripts/aplicar-manifesto.py --apply
bash scripts/install.sh --update --no-browser
```

O aplicador seleciona as revisões compatíveis do manifesto, preservando branches; o instalador exige backup antes de reconstruir. Se o backup falhar por senha de PostgreSQL, corrija a credencial da instalação existente; não remova o volume nem troque a senha só no `.env`. Para uma instalação manual, consulte `atualizacao-modulos.md`.

## Validação e limites operacionais

Os testes automatizados usam dados fictícios e bancos descartáveis. Incluem cadastros reais no Chromium, persistência, recuperação cifrada, modelos, troca de unidade, permissões web/native, acesso por ID, relações/contagens, concorrência, conflito entre unidades, deslocamento, sugestões sem reserva, migrations, reversão e regressões existentes. A CI integrada também executa o ambiente Docker/Nginx e backup/restauração.

Antes de operação regional, a TI precisa conferir concessões reais, horários/deslocamentos, equivalência acadêmica, HTTPS, backup restaurável, capacidade do servidor e regras de retenção. É necessário um piloto com pessoas da operação: não substituímos esse piloto por testes automáticos. Distribuição nas lojas, credenciais push e teste em aparelhos físicos dependem da organização; exportar bundles não equivale a publicar um aplicativo.

A primeira cobertura de rascunhos não inclui formulários de senha, administração de usuários, importação de arquivos ou todas as telas auxiliares. Busca unificada é destinada à coordenação/administração; instrutores usam sua agenda. A central exibe até 100 vínculos, 20 próximas aulas e 20 alterações, com limites identificados. A separação regional é lógica na mesma base PostgreSQL, não uma base/processo por unidade.
