# Compatibilidade de notificações com Expo Go

A importação estática de `expo-notifications` e a chamada global de
`setNotificationHandler` podiam inicializar o SDK antes da verificação do Expo Go.
Bloquear somente o registro do token era tarde demais.

Agora o carregador verifica plataforma e ambiente antes de importar o SDK. Expo Go,
web e ambientes desconhecidos não carregam o módulo. Builds nativos Android/iOS nos
ambientes `bare` ou `standalone` carregam o SDK sob demanda e configuram o handler uma
vez, compartilhando o carregamento. Falhas permitem nova tentativa. Listeners são
removidos ao sair e um carregamento que termine após a desmontagem não cria listeners.

No Expo Go, a central interna de notificações, leitura e demais funções do aplicativo
continuam disponíveis. A ativação de push fica desabilitada com mensagem. No build
nativo são preservados os fluxos de permissão opt-in, canal Android, projeto EAS,
registro/rotação de token, toque no aviso e desativação no servidor. O plugin permanece
em `app.json`, pois é configuração de build e não importação JavaScript executada pelo
Expo Go. Nenhuma credencial nativa é criada nem publicada por esta correção.

## Atualizar

No clone `senac-www-mobile`, pare o Metro com Ctrl+C e execute:

```sh
git switch main
git pull --ff-only origin main
npm ci
npx expo start --clear
```

Feche o projeto no Expo Go e abra novamente pelo novo QR Code. Para testar push remoto,
use um build nativo em aparelho físico, com projeto EAS, FCM/APNs e serviço push
configurados. Consulte [a configuração nativa](instructor-planning-push.md).

A infraestrutura fixa a mesma revisão do mobile para o bootstrap dos componentes.
Sem alteração no contrato HTTP ou no schema do banco.
