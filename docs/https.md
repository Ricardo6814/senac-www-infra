# HTTPS e validação no equipamento final

O perfil `docker-compose.https.yml` exige Compose 2.24.4 ou mais recente. Ele substitui a publicação HTTP por uma única porta HTTPS, ativa cookies Secure e usa TLS 1.2/1.3 no Nginx. API e PostgreSQL continuam sem portas publicadas.

## Certificado da unidade

Solicite à TI um certificado confiável para o nome usado pelos clientes na LAN, sua cadeia completa e a chave privada correspondente. Não envie a chave pelo chat nem a inclua no repositório. Prepare um diretório externo ao projeto com:

- `certificate.pem`: certificado do servidor com a cadeia intermediária.
- `key.pem`: chave privada correspondente.

O Nginx roda como UID/GID 101. No Linux, a TI pode atribuir GID 101 ao diretório/chave, diretório com modo 750 e chave com modo 640, mantendo a chave inacessível a outros usuários. O certificado público pode ter modo 644. A pasta é montada somente para leitura. No Windows/WSL, conferir o acesso efetivo do container e as ACLs do host; não tornar a pasta pública para contornar permissões.

Configure no `.env`, usando o endereço real e a porta autorizada pela TI:

```dotenv
APP_ORIGIN=https://horarios.unidade.local:3443
HTTPS_PORT=3443
APP_BIND_ADDRESS=0.0.0.0
TLS_DIR=/caminho/protegido/senac-tls
```

O nome acima é ilustrativo; precisa resolver no DNS da unidade e constar no certificado. `APP_ORIGIN` deve ser HTTPS e conter a origem exata, sem caminho ou barra final. O perfil configura `SESSION_COOKIE_SECURE=true`. Não reative HTTP ou desabilite a verificação de certificados para contornar uma falha de confiança.

```sh
docker compose -f docker-compose.yml -f docker-compose.https.yml config --quiet
docker compose -f docker-compose.yml -f docker-compose.https.yml up -d --build
```

HSTS permanece válido por um ano; habilitar este perfil com certificado confiável e DNS estável. Ao renovar o certificado, preserve as permissões e reinicie o frontend para reler os arquivos.

## Verificação após instalação ou reboot real

Exporte a mesma origem e execute na pasta do projeto:

```sh
export APP_ORIGIN=https://horarios.unidade.local:3443
# Somente quando a CA institucional não está no repositório de confiança do sistema:
export CURL_CA_BUNDLE=/caminho/ca-institucional.pem
sh docker/verify-installation.sh -f docker-compose.yml -f docker-compose.https.yml
```

O script exige os quatro serviços saudáveis, verifica o banco pelo proxy e recusa publicação de portas da API/PostgreSQL. Não altera dados. Se a inicialização ainda está em andamento, aguarde os healthchecks antes de repeti-lo. Argumentos de projeto, arquivos de ambiente e overrides podem ser repassados ao script.

Na unidade, registrar também:

1. Reiniciar o computador com autorização da TI; executar a verificação depois que o Docker iniciar. Em Windows, distinguir inicialização após login de serviço disponível antes do login.
2. Abrir o endereço em outra máquina autorizada da LAN; testar login e os perfis de acesso. Confirmar confiança do certificado sem exceções no navegador.
3. Conferir firewall a partir de máquina autorizada e de origem bloqueada. Só a porta HTTPS deve ser permitida conforme a sub-rede definida pela TI.
4. Abrir [PDF fictício de impressão](evidence/operational/impressao-teste.pdf), imprimir em A4 paisagem e conferir cabeçalho, acentos, tabela e rodapé na folha. Registrar impressora, navegador e resultado.
5. Verificar um backup recente no destino separado da unidade e repetir uma recuperação isolada; não usar `down -v`, DROP ou restauração sobre dados existentes.

## O que foi executado neste ambiente

A [validação completa](full-compose-validation.md) usou certificado fictício de localhost, CA confiada em perfil isolado do Chromium, verificação de cadeia/hostname pelo curl e nenhuma opção global para ignorar erros TLS. TLS 1.2/1.3, recusa de TLS 1.0, cookies Secure/HttpOnly/Strict, HSTS, login, logout, download e impressão em arquivo passaram. Isso valida a configuração, sem substituir o certificado real, o reboot do computador, a LAN e a impressora da unidade.
