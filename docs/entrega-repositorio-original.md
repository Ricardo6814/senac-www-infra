# Entrega das melhorias no repositório original

A publicação inicial foi feita nos repositórios separados. O repositório
`Ricardo6814/senac-www` permaneceu anteriormente sem essas melhorias; atualizar seu
clone não recebia a entrega. Esta alteração corrige essa lacuna com os mesmos fontes
integrados e testados, sem exigir migração de instalação ou mudança de volume.

Inclui calendário guiado, filtros UC/turno, validação de UCs equivalentes, horas e
minutos, modal Cargas em Horas, UC inline na turma, turnos e janelas configuráveis,
limite de aulas configurável e tema claro/escuro. As suítes de integração e Docker
executam os fontes deste próprio repositório, sem restaurar snapshots dos módulos.

Nenhuma migration nova é necessária. O schema, os relacionamentos e o armazenamento
em minutos são mantidos. Não há saneamento automático de dados existentes.

## Atualização no Kali/Linux

Na pasta onde já existe o `.env` e o Compose da instalação:

```sh
git status
git switch main
git pull --ff-only origin main
sudo bash scripts/install.sh --update --no-browser
sudo docker compose ps
```

O backup precisa estar funcionando. O instalador interrompe a atualização se o backup
falhar. Não copie `.env.example` sobre o `.env` atual, não remova volumes e não crie
outro projeto Compose para tentar recuperar os registros. O projeto continua
`senac-www` e mantém o mesmo volume PostgreSQL.

Os guias de separação descrevem a alternativa com múltiplos repositórios. Seus comandos
de bootstrap/manifesto não são necessários para atualizar esta instalação integrada.

## Novo fluxo de curso

Esta entrega também inclui [curso com instrutores e turmas](curso-instrutores-turmas.md)
e habilitações de instrutor organizadas por curso. O código é mantido nesta instalação
integrada e nos módulos separados, para que atualizar o repositório original receba as
mesmas funcionalidades.
