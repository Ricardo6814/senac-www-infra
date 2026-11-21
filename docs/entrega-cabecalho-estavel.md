# Publicação integrada do cabeçalho

## Causa da atualização incompleta

O cabeçalho com pesquisa horizontal, menus flutuantes de perfil e notificações e ícones de tema/notificações/perfil havia sido enviado ao frontend em `dev`. A instalação estável continuava usando a revisão anterior fixada no manifesto da infraestrutura. O instalador aplica revisões exatas: atualizar somente um clone não altera a revisão selecionada nem recompila os containers em execução.

## Correção da entrega

O manifesto e o snapshot de CI do frontend passam a selecionar o cabeçalho completo. O teste do cabeçalho é incluído na CI integrada e a suíte de cadastro usa o novo combobox no lugar da antiga modal de pesquisa. Frontend, infraestrutura e documentação são publicados em conjunto por PRs, preservando históricos.

Busca e notificações já têm endpoints reais na API. Backend/API, banco e mobile não exigiram mudanças de código para esta entrega. A integração testa esses componentes com o frontend atualizado, sem commits vazios ou migrations para resolver uma seleção de versão da interface.

A entrega inclui pesquisa por clique e Ctrl/Cmd+K, navegação por setas/Enter/Escape, resultados da API e navegação autorizada, limpeza, notificações com leitura persistida, perfil real e logout, tema e painéis que fecham entre si. A consulta “Meu perfil” apresenta os dados existentes da sessão; edição de conta não é oferecida sem serviço implementado. Configurações regionais aparecem apenas para administradores.

## Atualizar no Kali/Linux

No clone da infraestrutura da instalação atual, com árvore Git limpa:

```bash
git pull --ff-only origin main
bash scripts/bootstrap-repositorios.sh
python3 scripts/aplicar-manifesto.py --apply
bash scripts/install.sh --update --no-browser
```

Execute cada comando separadamente e pare se houver erro. O instalador exige backup e faz rebuild. Se o Docker rootful exigir permissão, use `sudo` somente no comando do instalador. Preserve `.env`, senha efetiva do PostgreSQL, nome do projeto Compose e volumes. Não execute `down -v`.

Após o sucesso, confirme `docker compose ps`, recarregue com Ctrl+Shift+R e confira a pesquisa horizontal e os ícones tema, notificações e perfil. Os menus aparecem abaixo dos componentes; sair fica dentro do perfil. Se o resultado continuar antigo, envie a saída de `git rev-parse HEAD`, `git -C frontend rev-parse HEAD` e `docker compose ps` — não envie o `.env`.

## Verificação

O frontend foi validado com TypeScript, build, 230 testes unitários, 14 cenários específicos do cabeçalho e 51 cenários de cadastro/regressão. A CI desta publicação executa novamente as fontes exatas do manifesto, os testes de integração com PostgreSQL, migrations, testes operacionais e os serviços Docker com backup/restauração e persistência.

Os cenários específicos incluem usuários reais de teste nos três perfis, busca via API, notificação fictícia com leitura persistida, logout e proteção da rota, teclado, preferência de tema e larguras entre 320 e 1440 px. Lint não está configurado; não é declarado como executado. Nenhum dado operacional foi usado ou alterado. A publicação no GitHub não atualiza automaticamente outra máquina.
