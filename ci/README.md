# Revisões reproduzíveis para CI privada

Os arquivos em `sources/` são artefatos gerados por `git archive`, nas revisões exatas de `integration-manifest.json`. Não substituem nem recebem edição no lugar dos repositórios independentes. O bootstrap normal continua clonando os repositórios reais.

A CI pode testar esses snapshots no repositório privado de infraestrutura usando apenas seu `GITHUB_TOKEN` de leitura, sem exigir um PAT com acesso a outros repositórios. Nomes de arquivo, revisões e checksums são conferidos antes da extração; arquivos `.env` reais, credenciais, `.git`, links e caminhos externos são recusados. O tamanho total é pequeno e inclui somente arquivos versionados.

Depois de alterar um módulo: faça commit/push no repositório correspondente, atualize seu SHA no manifesto, execute `python3 scripts/snapshot-ci.py create --repos-dir /caminho/dos/clones` e revise o novo conjunto no PR da infraestrutura. `python3 scripts/snapshot-ci.py verify` apenas verifica integridade. Não edite os arquivos compactados manualmente.
