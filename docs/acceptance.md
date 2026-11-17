# Aceite final da unidade — SENAC WWW v1.0.0

O desenvolvimento disponível pode ser verificado neste repositório. O aceite de uso real exige os equipamentos e a rede da unidade. Este documento é um formulário de execução; caixas vazias não representam testes aprovados.

## Evidências técnicas disponíveis

- [Validação v0.9.0](validation-etapa-9.md): contratos, integração PostgreSQL, automação, relatórios e navegador.
- [Ensaio anterior do Compose/HTTPS](full-compose-validation.md): quatro serviços, recuperação, TLS e impressão em arquivo da v0.8.0. Não substitui novo build da v0.9.0 na máquina final.
- [Automação](automation.md), [manuais por perfil](admin-manual.md) e [HTTPS](https.md).

## Preparação com TI

- [ ] Registrar equipamento, sistema, arquitetura, versões do Docker/Compose, espaço livre e responsável técnico.
- [ ] Reservar endereço/DNS e certificado institucional confiável, mantendo chave fora do repositório.
- [ ] Definir senhas próprias, administrador responsável e destino de backup em disco separado.
- [ ] Executar build convencional da versão entregue com espaço suficiente; registrar commit, data e resultado.
- [ ] Subir quatro serviços e executar `docker/verify-installation.sh` com os arquivos do perfil HTTPS.
- [ ] Conferir que somente a porta HTTPS está publicada e que API/PostgreSQL continuam internos.

## Uso na unidade

- [ ] Abrir por outra máquina autorizada da LAN, sem exceção de certificado no navegador.
- [ ] Testar acesso permitido e bloqueado pelo firewall conforme a política da TI.
- [ ] Executar login individual como administrador, coordenador e instrutor, verificando escopo e menus.
- [ ] Cadastrar turma/vínculo, preparar proposta, revisar salas e publicar; confirmar agenda do instrutor.
- [ ] Demonstrar recusa de conflito, reagendamento com motivo, histórico e apuração de carga.
- [ ] Conferir prévia, PDF/CSV e imprimir uma folha A4 na impressora real; registrar navegador/modelo/resultado.
- [ ] Reiniciar o computador com autorização e conferir inicialização do Docker/serviços, login e dados preservados.
- [ ] Confirmar backup recente no destino separado e restaurá-lo em ambiente isolado, preservando o original.
- [ ] Registrar orientação aos usuários e responsável pela operação/backup/atualizações.

## Registro de aceite

Preencher após executar: unidade; endereço de acesso; commit; data/hora de Brasília; responsável de TI; coordenador; equipamento/impressora; evidências; incidentes e correções; resultado aprovado ou recusado; assinaturas conforme o procedimento institucional.

O log de cada execução e eventuais capturas devem omitir credenciais e dados pessoais desnecessários. Não marcar os testes físicos com base apenas nos ensaios deste ambiente.

## Complemento v1.0.0

- [ ] Conferir painel do instrutor, próxima aula atual, pedidos pendentes e alterações sem dados de outros instrutores.
- [ ] Revisar diagnóstico de uma UC incompleta e importar turma/sala com aviso de duplicidade antes de confirmar.
- [ ] Com Expo/EAS, FCM/APNs e saída HTTPS configurados, testar push opt-in em Android/iPhone: permissão, app em segundo plano/fechado, toque, logout/expiração e troca de conta.
- [ ] No Windows real, executar os atalhos de instalação, diagnóstico e atualização; conferir descoberta do Docker instalado fora do PATH, inclusive em outro disco.
- [ ] Quando aplicável, conferir instalação pelo WinGet, eventual reinício e primeiro início do Docker Desktop/WSL 2.
- [ ] Executar assistente no Windows real e conferir backup prévio à atualização.
- [ ] Validar primeiro acesso somente em instalação nova isolada, preservando a conta atual na atualização.
- [ ] Conferir agente de backup sem porta publicada, segredo próprio e teste de recuperação isolada.
- [ ] Revisar uma importação CSV e um plano de várias UCs com dados autorizados.
- [ ] Confirmar arraste com motivo/histórico e perfis sem permissão de edição.
- [ ] Vincular contas institucionais de build/assinatura e gerar APK/IPA/AAB do app.
- [ ] Testar em Android e iPhone reais: certificado/rede, armazenamento seguro, expiração/logout, agenda, pedidos e notificações.
- [ ] Registrar a distribuição aprovada e a política de privacidade antes de enviar às lojas.
