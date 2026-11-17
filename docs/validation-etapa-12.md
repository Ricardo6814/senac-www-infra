# Validação de operação e app — v1.0.0 — 14/11/2026

| Verificação | Resultado |
|---|---|
| TypeScript e build web/API/backend | Aprovados |
| Unitários/API | 162 aprovados |
| Integração PostgreSQL | 272 aprovados |
| Total unitários + integração | 434 aprovados |
| Navegador Chromium | 20 cenários aprovados, sem pageerror |
| Assistente PowerShell | 9 cenários com Docker simulado; sintaxe analisada em PowerShell 7.5.4 |
| Agente de backup Python | 8 testes de segurança, falha, exclusão isolada e concorrência |
| Imagem de backup | Build Docker real aprovado |
| Dump e recuperação do agente | Formato PGDMP, autenticação, concorrência e restauração de 21 tabelas em banco temporário aprovados |
| Compose HTTP/HTTPS | Configurações sintáticas aprovadas |
| App nativo | TypeScript aprovado, compatibilidade Expo verificada e bundles Hermes Android/iOS exportados |
| APK/AAB/IPA assinados e aparelhos reais | Pendentes de contas/assinatura e ambiente/dispositivos |
| Docker Desktop Windows e homologação da unidade | Dependem da máquina/rede/impressora reais |

## Integridade e segurança

Novos testes cobrem sessão móvel com audiência distinta, rejeição de mistura cookie/Bearer, CSRF web preservado, logout revogando sessões anteriores, criação inicial concorrente única em banco separado, importação sem gravação na prévia, rollback/anti-replay, planejamento de várias UCs em ordem com limite diário/intervalo e revalidação antes de confirmar. Backups exigem administrador, recusam nomes/symlinks e erros de agente não são apresentados como sucesso.

O assistente foi executado em PowerShell real com comando Docker simulado: diagnóstico sem alterações, primeira instalação, atualização preservando senha, configuração legada, falha de backup, motor indisponível, volume preexistente e perfil HTTPS com validação de origem/caminhos. Isso não equivale a executar Docker Desktop no Windows.

O agente foi construído em Alpine com PostgreSQL client 17/Python/flock. O ensaio real usa banco fictício `senac_www_test`; restaura em banco aleatório `senac_verify_*` e o remove, preservando o banco original. O endpoint HTTP de teste foi publicado somente no loopback do executor e não existe como porta publicada no Compose entregue.

## Navegador

Além dos 13 cenários anteriores, sete verificações: importação CSV; auditoria por ação; falha de backup visível; plano revisável de várias UCs; arraste com cancelamento e confirmação com histórico; primeiro acesso bloqueado em instalação com contas; menu/cartões em celular. O roteiro cria banco exclusivo `senac_www_test_browser_*`, aplica migrations e descarta somente esse banco ao terminar. Não depende dos dados acumulados das integrações.

## App

Código nativo em `mobile/`, Expo SDK 58, React Native 0.88.1 e SecureStore. Cliente e contratos de autenticação/datas possuem testes. Bundles Hermes das duas plataformas foram gerados; isso não é um instalador nativo assinado e não comprova funcionamento físico de TLS, Keychain/Keystore, navegação ou rede nos aparelhos. Nenhuma conta/assinatura/loja foi acessada ou publicada. Instruções em [mobile/README.md](../mobile/README.md).

## Limites

Não houve build integral da imagem API/frontend atual nem reboot físico/impresso em dispositivo real nesta rodada. Build das aplicações, imagem de backup, suíte PostgreSQL, Chromium e exportação nativa são as evidências executadas. A liberação continua dependente do [aceite da unidade](acceptance.md) e da assinatura/teste do app.
