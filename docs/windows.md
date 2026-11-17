# Instalação fácil no Windows

Atualize ou clone o repositório e abra a pasta `senac-www` no Explorador de Arquivos. Não precisa instalar Node.js, npm ou PostgreSQL no computador.

## Instalar com dois cliques

Abra **`instalar-windows.cmd`**. A janela permanece aberta para você ler o resultado.

O assistente:

1. Procura o Docker no PATH, no registro e em pastas conhecidas dos discos locais fixos, inclusive `F:\Docker` e `F:\Program Files\Docker\Docker`.
2. Se não encontrar, solicita a instalação do pacote `Docker.DockerDesktop` pelo WinGet. O Windows pode pedir elevação de privilégios. Esse fluxo aceita os termos apresentados pelo gerenciador de pacotes; use apenas em equipamento onde tenha autorização para instalar Docker Desktop.
3. Se o Docker estiver instalado com o motor parado, abre o Docker Desktop e aguarda até dois minutos.
4. Verifica Compose, prepara os segredos e inicia os quatro serviços.
5. Aguarda a saúde dos serviços, mostra o código local e abre `/primeiro-acesso` para cadastrar o primeiro administrador.

Se a instalação do Docker solicitar reinício, salve seu trabalho, reinicie o computador e abra `instalar-windows.cmd` novamente. O assistente não reinicia o Windows sozinho.

Sem WinGet, atualize o **Instalador de Aplicativo** pela Microsoft Store ou instale o [Docker Desktop pelo site oficial](https://www.docker.com/products/docker-desktop/). Depois execute o assistente novamente. O Windows precisa atender aos requisitos do Docker Desktop, com virtualização e WSL 2 disponíveis. Se o Docker pedir WSL, execute `wsl --install` em PowerShell administrador e reinicie quando solicitado.

O WinGet usa o local padrão do instalador. Esse botão **não escolhe nem move o Docker para F:**. Se quiser escolher o disco da instalação, use o instalador oficial com as opções apropriadas. Mover imagens/volumes existentes é uma operação separada: faça backup e use a configuração de armazenamento do Docker. Clonar o projeto em F: não move o volume PostgreSQL.

## Docker já instalado em outra pasta

Não é necessário editar permanentemente o PATH. O assistente usa o executável encontrado diretamente. Se o local não estiver entre os conhecidos, informe o arquivo real:

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File .\scripts\install.ps1 -DockerPath "F:\Minha pasta Docker\resources\bin\docker.exe"
```

Substitua o exemplo pelo caminho existente no seu computador. Um caminho inexistente é recusado antes de alterar configuração. A procura não percorre o disco inteiro nem acessa unidades de rede.

## Diagnosticar sem instalar ou alterar serviços

Abra **`diagnosticar-windows.cmd`** ou execute:

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File .\scripts\install.ps1 -CheckOnly
```

O diagnóstico mostra o executável localizado, versões de Docker/Compose, contexto e uso de armazenamento. Se o motor estiver indisponível, orienta abrir Docker Desktop, conferir WSL/virtualização e lidar com erro 500. Não instala programas, não abre Docker Desktop e não modifica `.env` ou serviços. `-CheckOnly` não pode ser combinado com `-InstallDocker`.

Não use Factory reset, prune ou exclusão de volumes para corrigir instalação. `wsl --shutdown` encerra outras sessões WSL; salve os trabalhos antes de usá-lo manualmente.

## Atualizar com backup

Na pasta do projeto:

```powershell
git pull --ff-only
```

Depois abra **`atualizar-windows.cmd`**. O atalho atualiza os serviços com o código já presente na pasta; não executa Git nem baixa código automaticamente. Também pode executar:

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File .\scripts\install.ps1 -Update
```

A atualização exige o `.env` original e o serviço de backup em execução. Valida a configuração candidata e conclui um backup antes de substituir `.env` ou reconstruir contêineres. Se a validação ou o backup falhar, preserva o arquivo original e não inicia a atualização. As senhas de usuários não são redefinidas. Segredo JWT ausente ou modelo é substituído, exigindo novo login.

Os atalhos não alteram permanentemente a política de execução do PowerShell; `Bypass` vale para o processo. Se uma política institucional bloquear scripts, trate com a TI.

## Rede, HTTPS e homologação

Os atalhos preservam `APP_ORIGIN`, portas, diretório de backups e demais configurações do `.env`. No acesso pela LAN, configure a origem exata do servidor. Uma origem `https://` ativa o perfil HTTPS automaticamente; configure antes `TLS_DIR` com certificado/chave conforme [HTTPS](https.md). Para escolher explicitamente o perfil, use `-Https` no comando PowerShell.

O código está testado com PowerShell e Docker simulado; a instalação real do WinGet/WSL/Docker Desktop e o clique nos atalhos precisam ser validados no Windows de destino. Reserve IP, valide acesso por outra máquina, HTTPS confiável, permissões por perfil, reinício e recuperação de backup no [aceite da unidade](acceptance.md). O assistente não configura firewall, certificados ou regras institucionais.
