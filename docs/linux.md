# Instalação fácil no Linux

O assistente prepara o `.env`, gera os segredos, constrói os serviços e aguarda PostgreSQL, API, frontend e backup ficarem saudáveis. Não exige Node.js ou npm no computador e não instala dados acadêmicos fictícios. Requer Bash, Python 3.9+, Git, Docker Engine e Docker Compose v2. Para HTTPS, o Compose precisa ser 2.24.4 ou superior.

## 1. Preparar o computador

Se Docker e Compose já funcionam, pule para a próxima etapa.

Em **Ubuntu 24.04 LTS**, uma opção é instalar os pacotes da distribuição:

```bash
sudo apt update
sudo apt install -y git python3 docker.io docker-compose-v2
sudo systemctl enable --now docker
sudo docker info
sudo docker compose version
```

Se já usa os pacotes oficiais `docker-ce`, não misture com `docker.io`. Para Debian, Fedora e outras distribuições, siga a [instalação oficial do Docker Engine](https://docs.docker.com/engine/install/) e do [plugin Compose](https://docs.docker.com/compose/install/linux/). Esses comandos de preparação precisam de internet e privilégios administrativos; o assistente não altera repositórios de pacotes nem instala o Docker sozinho.

O usuário precisa ter acesso ao Docker. Os exemplos abaixo usam `sudo` para Docker rootful. Se `docker info` funcionar sem `sudo` (inclusive em Docker rootless), execute o assistente **sem sudo**. Não é necessário adicionar usuários ao grupo `docker`.

## 2. Baixar e instalar

Escolha uma pasta em disco já montado e gravável. No Linux os discos usam caminhos, como `/mnt/dados`, em vez de letras como `F:`.

```bash
git clone https://github.com/Ricardo6814/senac-www.git
cd senac-www
sudo bash scripts/install.sh
```

Para instalar em outro disco, use, por exemplo, `git clone https://github.com/Ricardo6814/senac-www.git /mnt/dados/senac-www` e entre nessa pasta antes de executar o assistente. O repositório é privado; autentique o Git com sua conta autorizada, sem colocar tokens nos comandos.

Ao terminar, o terminal mostra `http://localhost:3000/primeiro-acesso` e um código local de instalação. Abra o endereço e use esse código para cadastrar o primeiro administrador com uma senha própria. Não existe senha padrão. Em servidor remoto, `localhost` aponta para o próprio servidor: configure o endereço da rede conforme abaixo.

O `.env` recebe permissão `600`. Guarde-o com segurança e não compartilhe o código de instalação. O assistente preserva configurações existentes e nunca redefine a senha de um administrador.

## 3. Acessar pela rede

Na **primeira instalação**, informe o IP reservado para o servidor. A porta publicada é ajustada junto com a origem:

```bash
sudo bash scripts/install.sh --origin http://192.168.1.100:3000 --no-browser
```

Substitua o IP pelo endereço real. Antes do uso com usuários reais, configure certificados confiáveis e HTTPS conforme [docs/https.md](https.md). Ajuste `.env` com `TLS_DIR`, `APP_ORIGIN=https://...` e `HTTPS_PORT`, por exemplo `3443`, e execute:

```bash
sudo bash scripts/install.sh --https --no-browser
```

`TLS_DIR` precisa conter `certificate.pem` e `key.pem`, legíveis pelo contêiner conforme o guia HTTPS. Não são gerados certificados automaticamente. O assistente ativa o cookie seguro e o perfil HTTPS; também detecta automaticamente uma origem `https://` existente.

Na atualização, uma mudança de origem não altera a porta automaticamente: ajuste `APP_PORT` ou `HTTPS_PORT` no `.env` para corresponder ao endereço. Restrinja o acesso à rede autorizada; confira as regras do Docker e do firewall conforme [instalação e rede](installation.md).

## Atualizar

```bash
cd /caminho/para/senac-www
git pull --ff-only
sudo bash scripts/install.sh --update --no-browser
```

O assistente exige o `.env` original, valida a configuração e faz backup usando o serviço atual **antes** de reconstruir os contêineres. Se o backup falhar, interrompe a atualização e preserva o `.env`. O serviço `backup` precisa estar em execução. Não remova volumes para corrigir uma falha. Uma senha modelo de banco existente é preservada; um segredo JWT ausente ou modelo é substituído e exige novo login dos usuários.

O assistente não executa `git pull`, não faz rollback automático e não muda a localização dos dados existentes. O PostgreSQL continua em volume Docker: clonar o projeto em outro disco não move esse volume. Para mudar o diretório de dados do Docker, planeje a migração com backup conforme a documentação do Docker. Não copie um PostgreSQL em execução.

## Diagnóstico

```bash
sudo bash scripts/install.sh --check-only
sudo docker compose ps
sudo docker compose logs --tail=50
```

`--check-only` não grava configuração nem inicia/atualiza serviços. `--help` lista as opções. Se os serviços não ficarem saudáveis após quatro minutos, o assistente informa a falha e preserva os volumes; examine os logs antes de tentar novamente. Na execução com `sudo` ou sem sessão gráfica, o endereço é mostrado no terminal, sem abrir navegador como root.

Os contêineres usam `restart: unless-stopped`. Com Docker habilitado no boot, voltam quando o serviço inicia, exceto se foram parados explicitamente. Valide reinício, acesso pela LAN, HTTPS e recuperação de backup no equipamento final.

## Verificação do assistente

```bash
bash -n scripts/install.sh
python3 tests/installation/check-linux-installer.py
```

Os cenários usam o script Bash/Python real e Docker simulado, cobrindo segredos/permissões, credenciais preservadas, backup antes da atualização, falhas sem gravação, volumes existentes, endereço LAN, HTTPS e leitura do `.env` sem executar código. Esse teste não substitui a instalação com Docker e o aceite na distribuição final.

Consulte `python3 scripts/update-status.py --fetch` para comparar o comprovante da instalação saudável com as fontes locais e a referência remota. O instalador mostra quatro etapas e só atualiza `.installed-version.json` depois dos health checks. Esse arquivo não contém credenciais.
