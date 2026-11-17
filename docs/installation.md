> Prefira o assistente para [Linux](linux.md) ou [Windows com dois cliques](windows.md), com primeiro acesso pela interface. Os comandos manuais abaixo permanecem como referência de infraestrutura. O app nativo tem [guia próprio](../mobile/README.md).

# Instalação e rede
1. Instalar Docker Engine/Compose v2 ou Docker Desktop com WSL2.
2. Reservar IP por DHCP ou configurar fixo com TI.
3. Copiar .env.example para .env; usar segredos próprios, APP_PORT e APP_ORIGIN real, por exemplo http://192.168.1.100:3000.
4. Definir BACKUP_DIR em disco separado, montado e gravável pelo Docker.
5. Executar docker compose config --quiet e docker compose up -d --build.
6. Conferir docker compose ps e docker compose logs --tail=100.
7. Abrir pelo IP na LAN e verificar API/PostgreSQL.

No PowerShell use Copy-Item .env.example .env. Os comandos Docker são iguais. Scripts .sh exigem WSL/Git Bash ou comandos Compose equivalentes.

O primeiro build precisa de internet. Para instalação offline, preparar imagens na mesma arquitetura, transferir com docker save/load e iniciar com docker compose up -d --no-build. Levar também Compose/scripts. Imagens não contêm dados do volume. Nenhum asset depende de CDN.

## Inicialização automática
No Windows habilitar “Start Docker Desktop when you sign in”. Isso inicia após login, não garante serviço antes do login. TI deve avaliar política institucional; quando execução antes de login for obrigatória, preferir Linux/VM com Docker habilitado no boot. unless-stopped reinicia os contêineres quando Docker inicia, exceto os parados explicitamente. Validar reboot na máquina final.

## Firewall e HTTPS
Permitir apenas APP_PORT da sub-rede autorizada. Não criar encaminhamento no roteador. Docker pode criar regras próprias: validar DOCKER-USER/nftables no Linux ou firewall Windows/WSL; não presumir que UFW basta. Testar acesso permitido e bloqueado em máquinas distintas.

Somente frontend deve publicar porta. API 4000 e PostgreSQL 5432 são internos. Porta localhost:55432 usada no ensaio é exclusiva do banco de teste e não está no Compose entregue.

HTTP é configuração inicial de infraestrutura. Antes de usuários reais, TI deve configurar TLS confiável no Nginx, montar certificado/chave read-only, atualizar APP_ORIGIN e manter somente a porta necessária. Não expor à internet. Não aplicar logotipo sem arquivo autorizado.

## Atualização
Validar backup e guardar imagens anteriores; executar docker compose up -d --build. Migration falha impede API saudável. Reversão de imagem não reverte schema; planejar recuperação em ambiente separado. Nunca executar down -v em dados reais.

Autenticação já está implementada. Para o primeiro login, definir SEED_ADMIN_EMAIL/SEED_ADMIN_PASSWORD e executar docker compose exec api npm run db:seed. Reexecutar seed não redefine senha existente. Após configurar TLS, usar SESSION_COOKIE_SECURE=true. A liberação para uso real depende do [aceite na unidade](acceptance.md).

## Resultado do ensaio operacional

Consulte [validação operacional](operational-validation.md). O frontend de produção foi construído com Node 22 Alpine e Nginx sem privilégios; nginx.conf recebe modo 644 explicitamente. A API passou a usar Node 22 Alpine e filesystem de runtime consolidado, com Prisma/Argon2 nativos verificados. Em ambientes Docker com driver vfs, builds e containers podem duplicar arquivos em disco; a primeira rodada não coube na cota de 7,9 GB. A rodada posterior executou os quatro serviços com runtime consolidado, conforme o relatório abaixo. A versão entregue precisa de build convencional no equipamento final e do aceite local. Builds usam BuildKit, inclusive montagem temporária do cache npm.

A [rodada completa do Compose](full-compose-validation.md) executou quatro serviços saudáveis e validou recuperação/reinício. Para HTTPS, usar [o perfil e a verificação após reboot](https.md). `POSTGRES_IMAGE` mantém Debian como padrão; Alpine foi usado apenas em volume novo no ensaio. Não trocar família de imagem sobre volume existente.
