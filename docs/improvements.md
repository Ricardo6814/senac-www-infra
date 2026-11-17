# Operação e melhorias — v1.0.0

Complementos: [painel do instrutor, diagnóstico por UC, importação de turmas/salas e push opcional](instructor-planning-push.md).

## Instalar e atualizar no Windows

Prefira abrir `instalar-windows.cmd`, `atualizar-windows.cmd` ou `diagnosticar-windows.cmd`. O [guia Windows](windows.md) explica os atalhos, descoberta do Docker em outros discos e instalação opcional pelo WinGet.

O assistente `scripts/install.ps1` localiza Docker mesmo fora do PATH, verifica Compose, reconhece falha do motor, gera segredos ausentes para uma instalação nova e acompanha a saúde dos quatro serviços. Não apaga volumes, não usa prune/reset e não redefine usuários.

Na pasta do projeto, PowerShell:

```powershell
# Apenas diagnóstico, sem editar configuração:
powershell -NoProfile -ExecutionPolicy Bypass -File .\scripts\install.ps1 -CheckOnly

# Instalação inicial:
powershell -NoProfile -ExecutionPolicy Bypass -File .\scripts\install.ps1

# Atualização de uma instalação existente:
git pull --ff-only
powershell -NoProfile -ExecutionPolicy Bypass -File .\scripts\install.ps1 -Update
```

No perfil HTTPS, acrescente `-Https`; para não abrir o navegador, `-NoBrowser`. `-InstallDocker` permite instalar Docker Desktop pelo WinGet se estiver ausente; `-DockerPath` informa um executável em local personalizado. `-CheckOnly` não instala programas nem abre Docker Desktop. A liberação de execução acima vale para o processo, sem alterar permanentemente a política do PowerShell. Restrições institucionais devem ser tratadas pela TI.

A atualização executa backup antes de reconstruir. Falha de backup interrompe o fluxo. A senha do banco existente é preservada, mesmo quando ainda for a senha do modelo; a troca real do PostgreSQL deve ser planejada com a TI. Segredo JWT ausente ou do modelo é substituído, exigindo novo login, sem mudar senhas de usuários. Segredos personalizados são preservados. Em instalação nova com volume existente e configuração ausente/modelo, o assistente recusa trocar credenciais automaticamente.

O script não configura DNS, certificado, firewall ou execução do Docker antes do login do Windows. Essas verificações continuam no [aceite da unidade](acceptance.md).

## Primeiro administrador pela interface

O assistente apresenta um código local de instalação. Abra `/primeiro-acesso`, informe o código, nome, e-mail e senha de pelo menos 14 caracteres. A criação é atômica e só ocorre se não houver nenhum usuário. Duas tentativas concorrentes não criam dois administradores. Se já houver contas, use o login existente. Nenhuma senha padrão é criada. Não compartilhe o código ou inclua `.env` no repositório.

## Backups e recuperação

**Backups**, disponível ao administrador, apresenta arquivos, datas/tamanhos, atraso superior a 48 horas, falhas e estado da operação. O cabeçalho administrativo avisa quando há cópias ausentes/antigas ou falhas. Pode solicitar backup, baixar arquivo e **Testar recuperação isolada** com confirmação.

O teste cria um banco com nome aleatório próprio, restaura integralmente, verifica tabelas e remove somente esse banco. Não restaura sobre a produção. Erro ao criar o banco nunca causa remoção de banco preexistente. A restauração definitiva permanece no procedimento assistido pela TI.

A API não recebe socket Docker nem lê diretamente o diretório protegido de dumps. O agente no serviço `backup`, acessível somente pela rede interna, valida um segredo próprio. Sua porta não é publicada no Compose. Downloads validam nome e abrem arquivos sem seguir links simbólicos. Operações concorrentes são recusadas; o script de dump também usa flock, liberado pelo sistema após encerramento. Retenção só ocorre após um dump concluído e validado.

`BACKUP_AGENT_TOKEN` é gerado pelo assistente e injetado na API/agente. Sem controle configurado, a interface informa indisponibilidade e não oferece um botão que simule sucesso. A rotina diária continua funcionando. Configure `BACKUP_DIR` em disco separado; no Linux, preserve permissões adequadas ao processo de backup. Downloads contêm dados da instalação.

## Auditoria

**Auditoria**, restrita ao administrador, consulta responsável, data de Brasília, ação, entidade e identificador. Filtra ação, cadastro, usuário e período; pagina os resultados. Não distribui detalhes sensíveis, hashes, tokens, contatos ou observações pessoais presentes em snapshots. A consulta não altera históricos.

## Importação de planilhas

**Importar planilha**, para administrador/coordenador, oferece modelos CSV UTF-8 de instrutores, cursos e UCs. Exporte a planilha Excel/LibreOffice como CSV; arquivos XLSX não são lidos diretamente nesta versão.

Até 100 registros e 50.000 caracteres por arquivo. Aceita separador `;` ou vírgula, BOM, CRLF, aspas escapadas e campos multilinha. O modelo possui cabeçalhos em português: Código, Nome, Carga horária (h) e demais campos do cadastro. A carga usa horas de relógio. Em cursos/instrutores, Códigos das UCs recebe códigos existentes separados por `|`. UCs precisam existir antes; a busca ignora diferença entre maiúsculas/minúsculas e não escolhe arbitrariamente códigos ambíguos.

A prévia informa erros por registro e não grava. Corrija e gere nova prévia. A confirmação revalida todos os dados sob lock e grava o lote inteiro ou reverte. Não sobrescreve cadastros existentes. A prévia é vinculada ao arquivo/usuário/sessão, dura dez minutos e só pode ser confirmada uma vez. Alterar conteúdo/cadastro descarta a prévia.

## Calendário e planejamento

No calendário, **Cores por** escolhe situação, turma ou instrutor. A legenda acompanha a seleção. Arrastar ou redimensionar uma aula autorizada abre confirmação com antes/depois e motivo. Cancelar não grava; confirmar usa o reagendamento existente, com versão, conflitos e histórico. Instrutores não recebem permissão de edição por arraste.

**Planejar UCs** prepara o saldo de todas as UCs da turma na ordem definida pelo curso. Permite salas, período, dias, janela, duração máxima, carga diária e intervalo entre novas aulas. Busca cronológica em passos de 15 minutos, com até 100 aulas por plano. A carga diária considera aulas já reservadas. Durações podem ser reduzidas para cumprir saldo, limite diário ou janela.

A heurística busca horários livres e reduz a espera por avançar cronologicamente; não promete otimização global nem reorganiza aulas existentes. Planejamento anterior incompatível com a ordem impede completar o plano e precisa de revisão. Não é permitido confirmar plano incompleto. Na confirmação, revalida ordem, habilitações, vínculo, disponibilidade, ocupação e carga; grava tudo ou reverte. Prévia assinada dura dez minutos e não pode ser reutilizada.

## Celular e app nativo

O web possui menu recolhível, filtros de calendário recolhíveis, ações maiores e tabelas administrativas em cartões nos celulares. O calendário mantém a grade com rolagem própria.

O [app Android/iPhone](../mobile/README.md) usa React Native/Expo, componentes nativos e sessão própria no armazenamento seguro. Agenda, disponibilidade, pedidos, notificações e acompanhamento administrativo estão implementados. Ele precisa alcançar a LAN/VPN autorizada e confiar no certificado do servidor. Publicação, APK/IPA assinados e testes físicos dependem das contas e dos aparelhos da instituição.
