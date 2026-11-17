param([string]$RepositoryRoot)
$ErrorActionPreference='Stop'
. (Join-Path $RepositoryRoot 'scripts/windows-docker.ps1')
$temporary=Join-Path ([IO.Path]::GetTempPath()) ('senac-docker-discovery-'+[Guid]::NewGuid().ToString('N'))
New-Item -ItemType Directory -Path $temporary | Out-Null
$results=New-Object System.Collections.Generic.List[string]
$oldOS=$env:OS
$oldProgramFiles=$env:ProgramFiles
try{
 $root=Join-Path $temporary 'Docker em outro disco'
 $bin=Join-Path $root 'resources/bin'
 New-Item -ItemType Directory -Path $bin -Force | Out-Null
 $executable=Join-Path $bin 'docker.exe'
 Set-Content -LiteralPath $executable -Value 'arquivo ficticio, nao executado'
 $desktop=Join-Path $root 'Docker Desktop.exe'
 Set-Content -LiteralPath $desktop -Value 'arquivo ficticio, nao executado'
 # Isola descoberta de instalacoes reais da maquina do teste.
 function Get-Command { param($Name,$CommandType,$ErrorAction) return $null }
 $script:SearchRoot=$root
 function Get-SenacDockerRoots { return @($script:SearchRoot) }
 if((Resolve-SenacDocker) -ne $executable){throw 'Falha na descoberta fora do PATH'}
 $results.Add('descoberta em pasta personalizada sem PATH')
 if((Find-SenacDockerDesktop $executable) -ne $desktop){throw 'Falha ao localizar Desktop ao lado do CLI'}
 $results.Add('Desktop localizado na instalacao correspondente ao CLI')
 if((Resolve-SenacDocker -ExplicitPath $executable) -ne $executable){throw 'Falha no caminho explicito'}
 $results.Add('caminho explicito preserva espacos')
 Remove-Item -LiteralPath $executable
 if($null -ne (Resolve-SenacDocker)){throw 'Deveria indicar Docker ausente'}
 $results.Add('Docker ausente retorna resultado vazio')
 $script:SearchRoot=Join-Path $temporary 'ausente'
 if($null -ne (Find-SenacDockerDesktop)){throw 'Deveria indicar Desktop ausente'}
 $results.Add('Desktop ausente nao inventa caminho')
 # Recarrega enumeracao real, substituindo apenas acesso ao registro.
 . (Join-Path $RepositoryRoot 'scripts/windows-docker.ps1')
 $env:OS='Windows_NT'
 $env:ProgramFiles=$temporary
 function Get-ItemProperty { param($LiteralPath,$ErrorAction) return [pscustomobject]@{InstallLocation=$root} }
 $roots=Get-SenacDockerRoots
 if($root -notin $roots){throw 'Nao consultou local do registro'}
 if((Join-Path $temporary 'Docker/Docker') -notin $roots){throw 'Nao consultou ProgramFiles'}
 $results.Add('registro e ProgramFiles fornecem locais para descoberta')
 # Nao instala nada: WinGet ausente deve fornecer instrucao acionavel.
 $failed=$false
 try{Install-SenacDockerDesktop}catch{$failed=$_.Exception.Message -like '*WinGet nao encontrado*'}
 if(-not $failed){throw 'WinGet ausente deveria orientar instalacao oficial'}
 $results.Add('WinGet ausente fornece instalacao alternativa')
 $wingetScript=Join-Path $temporary 'winget-ficticio.ps1'
 Set-Content -LiteralPath $wingetScript -Value '$global:SenacWingetArguments=@($args);$global:LASTEXITCODE=$global:SenacWingetExitCode'
 $script:WingetPath=$wingetScript
 function Get-Command { param($Name,$CommandType,$ErrorAction) return [pscustomobject]@{Source=$script:WingetPath} }
 $global:SenacWingetExitCode=0
 if(-not(Install-SenacDockerDesktop 6>$null)){throw 'Instalacao simulada nao concluiu'}
 if('Docker.DockerDesktop' -notin $global:SenacWingetArguments -or '--source' -notin $global:SenacWingetArguments -or 'winget' -notin $global:SenacWingetArguments){throw 'Pacote/fonte incorretos'}
 $results.Add('instalacao opcional usa pacote Docker.DockerDesktop da fonte winget')
 $global:SenacWingetExitCode=3010
 if(Install-SenacDockerDesktop 6>$null){throw 'Reinicio pendente nao pode iniciar o projeto'}
 $results.Add('pedido de reinicio encerra antes da configuracao do projeto')
 $global:SenacWingetExitCode=1
 $failed=$false
 try{Install-SenacDockerDesktop 6>$null}catch{$failed=$_.Exception.Message -like '*Nao foi possivel instalar*'}
 if(-not $failed){throw 'Falha de instalacao deveria interromper'}
 $results.Add('falha do WinGet interrompe com orientacao')
 [pscustomobject]@{passed=$results.Count;scenarios=@($results);engine='PowerShell, arquivos temporarios e descoberta simulada'} | ConvertTo-Json -Depth 4
}finally{
 $env:OS=$oldOS
 $env:ProgramFiles=$oldProgramFiles
 Remove-Item -LiteralPath $temporary -Recurse -Force
}
