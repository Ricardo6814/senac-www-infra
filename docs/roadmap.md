# Situação da entrega — v1.0.0

Implementadas as melhorias de instalação/atualização, primeiro administrador pela interface, acompanhamento/execução/download/teste isolado de backups, auditoria administrativa, importação CSV com prévia, planejamento ordenado de múltiplas UCs, arraste confirmado, cores de calendário e layout móvel. Detalhes em [improvements.md](improvements.md).

O app Android/iPhone foi desenvolvido em React Native/Expo, com sessão segura, agenda, disponibilidade, pedidos, notificações e acompanhamento administrativo. TypeScript e exportação das duas plataformas aprovados. APK/AAB/IPA assinados, distribuição e testes físicos dependem das contas Expo/EAS/Apple e dos dispositivos; [instruções](../mobile/README.md). Não houve publicação em lojas.

A [validação](validation-etapa-12.md) registra testes executados e seus limites. Permanecem o build integral na máquina definitiva, certificado institucional, firewall/LAN/VPN, reboot, impressora e aceite dos usuários no equipamento real. Os ensaios existentes não autorizam marcar esses itens como realizados.

Painel do instrutor com foco na próxima aula, motivos/sugestões de planejamento, importação revisável de turmas/salas e infraestrutura de push opcional foram acrescentados; veja [uso e configuração](instructor-planning-push.md). Push precisa de contas Expo/FCM/APNs, build nativo assinado, saída HTTPS e teste em aparelhos reais.
