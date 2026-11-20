# Sessão incompleta no aplicativo

O acesso a `session.user.role` falhava quando um objeto de sessão sem `user` era aceito
pelo app. O cliente HTTP usa tipos TypeScript, que não validam o JSON em execução.
O contrato atual da API já retorna `{ token, user: { id, name, email, role }, expiresAt }`;
os perfis são `ADMIN`, `COORDINATOR` e `INSTRUCTOR`. Não foi alterado esse contrato.

A correção valida respostas de login e `/auth/me`, token e expiração antes de autenticar.
A restauração usa apenas endereço/token salvos para consultar a identidade atual no
servidor e grava uma sessão normalizada, descartando campos extras. Sessão incompleta,
corrompida, expirada ou incompatível retorna ao login com mensagem e limpeza local.
Falhas de rede preservam as credenciais salvas para reconexão, sem liberar conteúdo
privado. A renderização, as consultas e o push recebem somente uma sessão válida.
Ao encerrar, listas, seleção de instrutor, permissões visuais e estado de carregamento
são limpos. Não se atribui perfil padrão nem se mantém uma tela de carregamento infinita.

## Atualizar no celular

Na pasta do clone independente `senac-www-mobile`:

```sh
git switch main
git pull --ff-only origin main
npm ci
npx expo start --clear
```

Feche e reabra o projeto no Expo Go pelo novo QR Code. A API deve ser acessível pelo
celular na rede autorizada. O manifesto da infraestrutura também fixa esta correção
para quem utiliza o bootstrap dos seis repositórios. Sem mudança no schema ou migration.
