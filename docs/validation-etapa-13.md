# Validação — painel do instrutor, planejamento, importação e push

Rodada de 15/11/2026 (Brasília). Código executado em Linux com PostgreSQL descartável, Chromium e PowerShell 7 quando aplicável.

| Verificação | Resultado |
| --- | --- |
| TypeScript API/backend/frontend | Aprovado |
| Testes unitários | 162 aprovados em 12 arquivos |
| Integração PostgreSQL | 289 aprovados em 15 arquivos |
| Navegador real | 24 cenários aprovados |
| Assistente Windows com Docker simulado | 15 cenários aprovados |
| Descoberta Windows/WinGet simulados | 10 cenários aprovados na rodada anterior, código de descoberta preservado |
| Assistente Linux com Docker simulado | 16 cenários aprovados |
| Build API/backend/frontend | Aprovado |
| Compose HTTP/push e HTTPS/push | Configuração validada |
| Migration aditiva de push | Aplicada no banco de teste e nos bancos isolados do navegador |
| TypeScript do app | Aprovado |
| Exportação Hermes Android e iOS | Aprovada com expo-notifications |

Total de 451 testes unitários/de integração. A suíte inteira foi executada após as alterações; os cenários de navegador incluem abertura de detalhes pelo destaque do instrutor, alerta de possível duplicidade de laboratório, importação de turma por códigos e diagnóstico de janela incompatível no plano.

O transporte Expo é simulado nos testes. Foram verificados consentimento/registro nativo, limite de dispositivos e reaproveitamento após expiração, privacidade do conteúdo, isolamento de contas, revogação/expiração, mensagens já lidas, histórico anterior ao consentimento, fila persistente, ticket/recibo, token inválido, falhas temporárias, limite de taxa e exclusão mútua entre workers. Nenhuma chamada de teste enviou push a um aparelho real.

Evidências estruturadas: [navegador](evidence/completion/instructor-planning-browser-results.json), [bundles Android/iOS](evidence/completion/mobile-push-build-results.json), [Windows](evidence/completion/installer-results.json), [Linux](evidence/completion/linux-installer-results.json). Uso e ativação: [guia das melhorias](instructor-planning-push.md).

## Limites

Não foram gerados APK/AAB/IPA assinados, vinculadas contas Expo/EAS/FCM/APNs, enviadas notificações reais ou executados testes em Android/iPhone físicos. A configuração está disponível no código e no guia; exige as contas e certificados do titular, um novo build nativo e saída HTTPS do servidor. Expo Go e bundles JavaScript não substituem isso.

Os testes dos assistentes não instalam Docker Desktop/WSL/WinGet reais nem comprovam execução dos atalhos no Windows. Não foram feitos deploy no servidor definitivo, novo build integral das imagens Docker, homologação com dados reais ou mudanças de firewall/certificado. Esses itens permanecem no [aceite](acceptance.md).
