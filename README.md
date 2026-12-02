# SENAC WWW — Infraestrutura e integração

Este repositório contém a configuração compartilhada (Docker Compose, Nginx, instaladores, scripts, documentação e testes) do projeto SENAC WWW. O código está dividido em seis repositórios privados:

| Módulo | Repositório | Pasta local |
| --- | --- | --- |
| API HTTP (Express) | [senac-www-api](https://github.com/Ricardo6814/senac-www-api) | `api/` |
| Regras de negócio | [senac-www-back](https://github.com/Ricardo6814/senac-www-back) | `backend/` |
| Interface web (React) | [senac-www-front](https://github.com/Ricardo6814/senac-www-front) | `frontend/` |
| Schema e migrations (Prisma/PostgreSQL) | [senac-www-database](https://github.com/Ricardo6814/senac-www-database) | `database/` |
| Mobile (Expo/React Native) | [senac-www-mobile](https://github.com/Ricardo6814/senac-www-mobile) | `mobile/` |
| Docker e integração | [senac-www-infra](https://github.com/Ricardo6814/senac-www-infra) | raiz |

## Clonagem no Windows

Instale Git e GitHub CLI e execute `gh auth login` para autorizar acesso aos repositórios privados.

```powershell
gh repo clone Ricardo6814/senac-www-infra
cd senac-www-infra
powershell -ExecutionPolicy Bypass -File .\scripts\bootstrap-repositorios.ps1
```

## Clonagem no Linux

```bash
gh repo clone Ricardo6814/senac-www-infra
cd senac-www-infra
bash scripts/bootstrap-repositorios.sh
```

Os scripts clonam automaticamente os cinco módulos no layout necessário para o Docker, sem sobrescrever pastas locais existentes.

## Iniciar

Antes de iniciar, confira `.env.example`, configure `.env` e use os instaladores:

- Windows: `./instalar-windows.cmd`
- Linux: `bash scripts/install.sh`

Para validar o Compose após configurar o ambiente:

```bash
docker compose config --quiet
```

O build atual **ainda é integrado**: API e backend compartilham dependências e módulos TypeScript; os repositórios são independentes para versionamento, mas não são serviços totalmente desacoplados. O Docker Compose e o `package-lock.json` deste repositório exigem o checkout conjunto.

O aplicativo mobile tem repositório independente e é clonado em `mobile/` para facilitar o desenvolvimento integrado. Ele usa Expo/React Native e seu próprio `package-lock.json`, mas não é um serviço do Docker Compose. Os arquivos binários de evidência continuam preservados no repositório original [senac-www](https://github.com/Ricardo6814/senac-www). Os documentos textuais e testes foram copiados para a infraestrutura.

**Atenção:** não execute `docker compose down -v` numa instalação com dados, não publique arquivos `.env` ou certificados e realize backup validado do PostgreSQL antes de migrar uma instalação em uso.

## Atualizar todos os clones

A correção de carga horária (padrão de 1 h, edição e exclusão de vínculos) está distribuída pelos módulos. **Atualize a infraestrutura e os cinco clones antes de reconstruir os serviços.** O bootstrap preserva clones existentes e não executa pull neles. Veja [comandos e compatibilidade](docs/atualizacao-modulos.md) e [uso da carga horária](docs/workload-edit.md).
## Teste completo de cadastros

O comando `npm run test:registration` verifica o primeiro acesso, contas, UCs/curso, instrutor, salas, turma, disponibilidade, aulas e carga horária pelos formulários reais, em banco temporário separado. Veja [o relatório de 32 cenários](docs/registration-validation.md) antes de executar.

## Reestruturação acadêmica

Consulte [funcionalidades, testes e pendências](docs/resultado-reestruturacao.md) e [operação e atualização das revisões integradas](docs/reestruturacao-academica.md).

O cadastro de curso agora permite cadastrar/vincular instrutores e várias turmas na mesma transação. As UCs habilitadas de instrutores são organizadas por curso. Consulte [o guia](docs/curso-instrutores-turmas.md). A instalação integrada original `senac-www` também recebe as melhorias, sem exigir migração de banco.

Para **cadastrar UCs e novos instrutores dentro da própria turma**, consulte
[o fluxo de Turmas e a atualização dos seis repositórios](docs/turma-ucs-instrutores.md).
Esta entrega usa os repositórios separados e não exige atualização do original.

### Operações do calendário

A sequência usa automaticamente a carga ainda não alocada da UC; a prévia calcula a distribuição e valida os recursos. Ao abrir uma aula de sequência, a coordenação pode escolher **Excluir sequência de aulas**, revisar a quantidade e digitar EXCLUIR. Essa operação cancela a programação inteira atomicamente, preserva o histórico e bloqueia sequências com aulas realizadas. Aulas avulsas ou antigas sem vínculo de sequência comprovado não são agrupadas por semelhança. Canceladas podem ser consultadas pelo filtro de situação.

As cores são atribuídas automaticamente por identificador do instrutor, com legenda na tela e no calendário mensal PDF. Não é necessário configurar cores manualmente.

### Cabeçalhos de segurança e relatório ZAP

O Nginx aplica CSP e proteção contra enquadramento, políticas de origem e permissões em HTTP e HTTPS, inclusive em erros. A API continua com suas validações e Helmet; o proxy evita cabeçalhos duplicados. HTML e API usam `Cache-Control: no-store`; recursos públicos versionados mantêm cache explícito. Robots é texto sem indexação e sitemap inexistente retorna 404, sem carregar a SPA.

O relatório recebido de 30/11/2026 examinou apenas cinco URLs por GET. Os dois alertas médios e quatro baixos se referem a cabeçalhos do frontend. “Modern Web Application” é informativo; cache de recursos públicos é intencional. Esses resultados não comprovam segurança de autenticação, permissões ou gravações. Após atualizar/recompilar o frontend, repetir o ZAP no endereço real, preferencialmente em homologação, com navegação autenticada autorizada. Nenhuma nova varredura foi executada na rede privada do usuário nesta entrega.

COOP/COEP dependem de contexto seguro para aplicação completa pelos navegadores; habilitar HTTPS com certificado confiável conforme `docs/https.md`. Não basta enviar esses cabeçalhos em HTTP por IP. A CSP permite estilos inline necessários ao calendário e PDF local via blob, mantendo scripts inline/eval e objetos bloqueados.

Validação reproduzível: `python3 tests/docker/security-headers.py` usa containers descartáveis, certificado fictício validado e 20 respostas HTTP/HTTPS; com `HEADER_TEST_BROWSER_COMMAND=node` também verifica estilos, scripts locais, PDF e bloqueio de script inline (requer Playwright, Chromium e PDFKit). Os testes Docker de integração verificam a política de cache e a ausência de CSP duplicada nas respostas reais da API.

### Tema e setas do calendário

Os botões de navegação usam setas SVG locais (`/icons/chevron-left.svg` e `chevron-right.svg`), sem a fonte embutida do calendário e sem relaxar a CSP. Os estados normal, selecionado, hover e desabilitado definem pares de fundo/texto legíveis. Calendário, comparação/histórico e avisos acadêmicos usam tokens de tema em vez de fundos claros fixos.

O teste de paleta cobre a alternância entre claro e escuro sem recarga, incluindo textos dos botões, dias e histórico; navegação mensal por clique/teclado; carregamento dos SVGs e ausência da fonte de ícones.
