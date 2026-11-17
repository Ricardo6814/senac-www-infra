param([string]$Owner = 'Ricardo6814')
$ErrorActionPreference = 'Stop'
$Root = Split-Path -Parent $PSScriptRoot
if (-not (Get-Command gh -ErrorAction SilentlyContinue)) { throw 'Instale GitHub CLI e rode gh auth login.' }
if (-not (Get-Command git -ErrorAction SilentlyContinue)) { throw 'Instale Git.' }
foreach ($part in @('api','backend','frontend','database','mobile')) {
    $path = Join-Path $Root $part
    if (Test-Path $path) {
        if (-not (Test-Path (Join-Path $path '.git') -PathType Container)) {
            throw "$path existe mas não é um clone separado."
        }
        Write-Host "Mantendo $part existente; sem sobrescrever alterações."
    } else {
        & gh repo clone "$Owner/senac-www-$part" "$path"
        if ($LASTEXITCODE -ne 0) { throw "Falha ao clonar $part" }
    }
}
foreach ($required in @('api/package.json','backend/package.json','frontend/package.json','database/prisma/schema.prisma','mobile/package.json','docker/api.Dockerfile')) {
    if (-not (Test-Path (Join-Path $Root $required) -PathType Leaf)) {
        throw "Arquivo obrigatório ausente: $required"
    }
}
Write-Host 'Módulos prontos. Configure .env e execute instalar-windows.cmd.'
