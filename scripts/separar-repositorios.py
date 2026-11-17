#!/usr/bin/env python3
"""Migra os seis módulos do SENAC WWW para repositórios GitHub privados.

Requisitos: Python 3.9+, Git com git-subtree, GitHub CLI (gh) autenticado.
O projeto monolítico de origem não é modificado.
"""
import argparse
import io
from pathlib import Path
import shutil
import subprocess
import tarfile
import tempfile

MODULES = ("api", "backend", "frontend", "database", "mobile")
DOCKER_PATHS = (
    ".dockerignore", ".env.example", ".gitignore", "README.md", "package.json",
    "package-lock.json", "tsconfig.json", "vitest.config.ts",
    "vitest.integration.config.ts", "docker-compose.yml",
    "docker-compose.https.yml", "docker-compose.push.yml", "docker", "docs",
    "scripts", "tests", "instalar-windows.cmd", "diagnosticar-windows.cmd",
    "atualizar-windows.cmd",
)


def run(*args, cwd=None, capture=False):
    result = subprocess.run(args, cwd=cwd, check=True,
                            stdout=subprocess.PIPE if capture else None,
                            text=capture)
    return result.stdout.strip() if capture else None


def gh_repo_exists(name):
    return subprocess.run(["gh", "repo", "view", name, "--json", "visibility"],
                          stdout=subprocess.DEVNULL,
                          stderr=subprocess.DEVNULL).returncode == 0


def has_main(name):
    return subprocess.run(["gh", "api", f"repos/{name}/branches/main"],
                          stdout=subprocess.DEVNULL,
                          stderr=subprocess.DEVNULL).returncode == 0


def prepare_docker(source, target, commit):
    target.mkdir()
    archive = subprocess.check_output(["git", "archive", "--format=tar", "HEAD", *DOCKER_PATHS],
                                      cwd=source)
    with tarfile.open(fileobj=io.BytesIO(archive), mode="r:") as bundle:
        for item in bundle.getmembers():
            p = Path(item.name)
            if p.is_absolute() or ".." in p.parts or not (item.isfile() or item.isdir()):
                raise RuntimeError(f"Entrada inesperada no arquivo Git: {item.name}")
        bundle.extractall(target)
    with (target / ".gitignore").open("a", encoding="utf-8") as f:
        f.write("\n# Módulos independentes clonados durante o bootstrap\n"
                "api/\nbackend/\nfrontend/\ndatabase/\nmobile/\n")
    with (target / ".dockerignore").open("a", encoding="utf-8") as f:
        f.write("\n# Não incluir histórico Git dos módulos nas imagens\n**/.git\n")
    readme = target / "README.md"
    old = readme.read_text(encoding="utf-8")
    readme.write_text(
        "# SENAC WWW — infraestrutura e integração multi-repositório\n\n"
        "Este repositório reúne Docker Compose, instaladores, testes e documentação. "
        "O código da API, backend, frontend, banco e mobile está em repositórios GitHub separados.\n\n"
        "**Antes de instalar ou atualizar**, clone os cinco módulos com "
        "`bash scripts/bootstrap-repositorios.sh` (Git Bash/Linux) ou "
        "`powershell -ExecutionPolicy Bypass -File scripts/bootstrap-repositorios.ps1` (Windows).\n\n"
        "Veja `docs/migracao-multirepos.md` para os detalhes.\n\n---\n\n"
        + old, encoding="utf-8")
    (target / "VERSAO_ORIGEM.txt").write_text(f"Origem: Ricardo6814/senac-www\nCommit: {commit}\n",
                                               encoding="utf-8")
    run("git", "init", "-b", "main", cwd=target)
    run("git", "add", "-A", cwd=target)
    run("git", "-c", "user.name=SENAC WWW Migration",
        "-c", "user.email=senac-migration@users.noreply.github.com",
        "commit", "-m", "chore: extrair infraestrutura e integração multi-repositório", cwd=target)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--owner", default="Ricardo6814", help="Usuário ou organização no GitHub")
    parser.add_argument("--source", default="Ricardo6814/senac-www", help="Repositório original")
    parser.add_argument("--source-ref", default="migration/seis-repositorios", help="Branch de origem contendo scripts de migração")
    parser.add_argument("--resume", action="store_true", help="Retomar execução parcial; não altera repositórios com main")
    args = parser.parse_args()
    for executable in ("git", "gh"):
        if not shutil.which(executable):
            parser.error(f"Comando obrigatório ausente: {executable}")
    run("gh", "auth", "status")
    run("gh", "auth", "setup-git")
    names = [f"{args.owner}/senac-www-{part}" for part in (*MODULES, "docker")]
    existing = [name for name in names if gh_repo_exists(name)]
    if existing and not args.resume:
        parser.error("Estes repositórios já existem: " + ", ".join(existing) + ". "
                     "Para uma execução interrompida, use --resume; nenhum existente será sobrescrito.")
    with tempfile.TemporaryDirectory(prefix="senac-separacao-") as temporary:
        temp = Path(temporary)
        source = temp / "origem"
        print("Clonando repositório original sem modificar sua cópia local...")
        run("gh", "repo", "clone", args.source, str(source), "--", "--branch", args.source_ref)
        commit = run("git", "rev-parse", "HEAD", cwd=source, capture=True)
        shas = {}
        for part in MODULES:
            print(f"Extraindo histórico de {part}...")
            shas[part] = run("git", "subtree", "split", "--prefix", part, "HEAD",
                             cwd=source, capture=True).splitlines()[-1]
        docker_dir = temp / "infraestrutura"
        prepare_docker(source, docker_dir, commit)
        print("Todos os seis pacotes foram preparados. Criando os repositórios privados...")
        for part in (*MODULES, "docker"):
            name = f"{args.owner}/senac-www-{part}"
            if gh_repo_exists(name):
                if not args.resume:
                    raise RuntimeError(f"Repositório já existente inesperado: {name}")
                visibility = run("gh", "repo", "view", name, "--json", "visibility",
                                 "--jq", ".visibility", capture=True)
                if visibility != "PRIVATE":
                    raise RuntimeError(f"Repositório existente não é privado: {name}")
                if has_main(name):
                    print(f"Já possui main: {name}. Não foi alterado; confira seu conteúdo.")
                    continue
            else:
                run("gh", "repo", "create", name, "--private", "--description",
                    f"SENAC WWW - módulo {part}")
            remote = f"https://github.com/{name}.git"
            if part == "docker":
                run("git", "remote", "add", "origin", remote, cwd=docker_dir)
                run("git", "push", "-u", "origin", "main", cwd=docker_dir)
            else:
                run("git", "push", remote, f"{shas[part]}:refs/heads/main", cwd=source)
            print(f"Criado: https://github.com/{name}")
    print("\nMigração finalizada. Clone o repositório senac-www-docker e execute seu bootstrap.")
    print("O repositório original permaneceu intacto. Não apague seu banco de dados/volumes.")


if __name__ == "__main__":
    main()
