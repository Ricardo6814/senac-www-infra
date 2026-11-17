# Validação completa do Compose — 13/11/2026

Os quatro serviços foram executados juntos, em modo de produção, em projeto e volume novos com dados exclusivamente fictícios. A aplicação ficou atrás do Nginx, com API e PostgreSQL sem portas publicadas. O banco de testes anterior foi preservado em seu volume, sem ser aberto pela imagem Alpine.

| Verificação | Resultado |
|---|---|
| Frontend, API, PostgreSQL e backup | Quatro serviços saudáveis |
| Runtime da API | Node 22 Alpine, UID 1000, dependências de produção, Prisma/Argon2 nativos funcionando |
| Migrations e seed | Aplicados; repetição do seed preservou a senha existente |
| HTTP pelo Nginx | Login, cadastros, sequência de 180 + 20 min, publicação, escopo e PDF aprovados |
| Privacidade | Instrutor não recebeu rascunhos; após publicação recebeu as aulas autorizadas |
| Repetição da sequência | Recusada sem duplicação |
| Backup do Compose | Cliente PostgreSQL 17, dump custom, fuso de Brasília e healthcheck de backup recente |
| Restauração em outro banco | 21 tabelas com contagens e checksums idênticos |
| Reinício dos serviços | Dados preservados |
| Encerramento inesperado do processo da API | Política de reinício automático confirmada |
| Remoção e recriação dos containers, preservando volumes | Dados originais e banco restaurado preservados |
| Portas | Somente frontend publicado; API 4000 e PostgreSQL 5432 internos |
| HTTPS | CA de teste e hostname verificados, inclusive no Chromium, sem ignorar erros de certificado |
| Protocolos | TLS 1.2/1.3 aprovados; TLS 1.0 recusado |
| Sessão HTTPS | Secure, HttpOnly e SameSite Strict; login/logout aprovados |
| HTTP no perfil HTTPS | Porta HTTP removida da publicação |
| Desktop e celular | Painel e relatório consultados; sem overflow horizontal no cenário móvel |
| PDF e impressão em arquivo | Download real e impressão A4 via Chromium aprovados |
| Impressora, LAN e reboot do equipamento da unidade | Exigem acesso ao ambiente real |

## Imagens e uso de disco

A API passou a manter somente dependências de execução. Prisma CLI e tsx são dependências explícitas de produção porque são necessários para migrations e seed. A poda `--omit=dev` remove dependências exclusivamente de desenvolvimento. O TypeScript permanece quando resolvido pelo npm como peer do Prisma CLI; essa presença foi registrada no inventário, sem alegar sua ausência. A compilação ocorre em montagem temporária; o filesystem de execução é consolidado para reduzir duplicações em drivers como vfs. Montagens de secrets e arquivos de certificados do build não são copiados para o runtime.

A imagem de backup contém o cliente PostgreSQL 17, sem um servidor inteiro. Inclui tzdata para timestamps de Brasília. O frontend mantém Nginx sem privilégios e arquivo de configuração legível pelo UID 101.

Mesmo com esses ajustes, o pico de montagem da imagem da API excedeu a cota de 7,9 GB do executor com vfs. Para este ensaio, o estágio de compilação foi exportado comprimido, o cache intermediário removido e seu filesystem de execução importado com os mesmos usuário, diretório, ambiente e comando do Dockerfile. Isso permitiu executar o Compose integralmente. Não foi um build convencional completo do Dockerfile dentro dessa cota; no equipamento final, reservar espaço suficiente e usar o driver apropriado.

O PostgreSQL do ensaio usou `POSTGRES_IMAGE=postgres:17-alpine` em volume novo. O padrão continua `postgres:17-bookworm` para preservar compatibilidade com instalações anteriores. Não trocar a família de imagem de um volume existente: usar dump e restauração lógica em volume novo. O volume antigo do banco de testes não foi modificado pelo PostgreSQL Alpine.

## Correções verificadas

- Healthcheck do frontend consulta o loopback diretamente (`wget -Y off`), sem encaminhar a requisição local ao proxy de saída do ambiente.
- Backup possui healthcheck que exige dump recente e usa timezone de Brasília.
- Nginx aceita o perfil HTTPS sem exigir root; certificado e chave ficam em montagem somente leitura, legíveis pelo UID 101.
- A publicação HTTP é substituída no perfil HTTPS, e a sessão usa cookie Secure.

## Evidências

Resultados em [HTTP](evidence/operational/full-compose-http.json), [persistência/backup](evidence/operational/full-compose-persistence.json), [runtime](evidence/operational/full-compose-runtime.json), [HTTPS](evidence/operational/full-compose-https.json) e [protocolos TLS](evidence/operational/full-compose-tls-protocols.json).

Capturas de [desktop HTTPS](evidence/operational/full-compose-https-desktop.png) e [celular HTTPS](evidence/operational/full-compose-https-mobile.png). Artefatos: [PDF baixado](evidence/operational/full-compose-https.pdf), [impressão em arquivo](evidence/operational/browser-print-to-pdf.pdf) e [PDF fictício para a impressora da unidade](evidence/operational/impressao-teste.pdf).

Os certificados desta rodada são fictícios para localhost e foram confiados somente em perfil isolado do navegador. Não constituem certificado institucional. Nenhuma chave privada foi incluída no projeto. Os containers de ensaio foram encerrados, mantendo seus volumes; o container do banco anterior foi recriado com seu volume preservado. Para caber no driver vfs, o filesystem da imagem Debian original foi consolidado em uma camada, mantendo a versão 17.11 e os mesmos hashes dos executáveis PostgreSQL e entrypoint. O banco original não foi aberto pela imagem Alpine. Essa consolidação foi restrita à recomposição do ambiente de testes e não altera a imagem PostgreSQL padrão do Compose.

Para concluir no local, seguir [HTTPS e verificação após reboot](https.md), executar `docker/verify-installation.sh` no equipamento real, testar o acesso de outra máquina autorizada e imprimir o PDF de teste. A validação técnica deste ambiente não substitui esses testes físicos.
