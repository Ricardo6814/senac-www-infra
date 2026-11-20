param([string]$Owner = 'Ricardo6814')
$ErrorActionPreference = 'Stop'
$Root = Split-Path -Parent $PSScriptRoot
if (-not (Get-Command gh -ErrorAction SilentlyContinue)) { throw 'Instale GitHub CLI e rode gh auth login.' }
if (-not (Get-Command git -ErrorAction SilentlyContinue)) { throw 'Instale Git.' }
$modules = @(
    @{ Folder='api'; Repo='senac-www-api' },
    @{ Folder='backend'; Repo='senac-www-back' },
    @{ Folder='frontend'; Repo='senac-www-front' },
    @{ Folder='database'; Repo='senac-www-database' },
    @{ Folder='mobile'; Repo='senac-www-mobile' }
)
foreach ($module in $modules) {
    $path = Join-Path $Root $module.Folder
    if (Test-Path $path) {
        if (-not (Test-Path (Join-Path $path '.git') -PathType Container)) {
            throw "$path existe mas nao e um clone Git independente."
        }
        Write-Host "Mantendo $($module.Folder) existente; nenhuma alteracao sobrescrita."
    } else {
        & gh repo clone "$Owner/$($module.Repo)" "$path"
        if ($LASTEXITCODE -ne 0) { throw "Falha ao clonar $($module.Repo)" }
        $manifestPath = Join-Path $Root 'integration-manifest.json'
        if (Test-Path $manifestPath) {
            $manifest = Get-Content -Raw $manifestPath | ConvertFrom-Json
            $revision = $manifest.modules.($module.Folder).revision
            & git -C $path fetch origin $revision
            if ($LASTEXITCODE -ne 0) { throw 'Falha ao obter a revisão integrada.' }
            & git -C $path checkout --detach $revision
            if ($LASTEXITCODE -ne 0) { throw 'Falha ao selecionar a revisão integrada.' }
        }
    }
}
foreach ($required in @('api/package.json','backend/package.json','frontend/package.json','database/prisma/schema.prisma','mobile/package.json','docker/api.Dockerfile')) {
    if (-not (Test-Path (Join-Path $Root $required) -PathType Leaf)) {
        throw "Arquivo obrigatorio ausente: $required"
    }
}
Write-Host 'Componentes preparados. Configure .env e execute instalar-windows.cmd.'
