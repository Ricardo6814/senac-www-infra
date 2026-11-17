param([switch]$Update,[switch]$CheckOnly,[switch]$Https,[switch]$NoBrowser,
      [switch]$InstallDocker,[string]$DockerPath)
$ErrorActionPreference='Stop'
Set-Location (Split-Path $PSScriptRoot -Parent)
. (Join-Path $PSScriptRoot 'windows-docker.ps1')
function Invoke-Docker([string[]]$DockerArgs){ & $script:DockerExecutable @DockerArgs; if($LASTEXITCODE -ne 0){throw 'Docker falhou; nenhum volume foi removido. Confira a mensagem acima e execute diagnosticar-windows.cmd.'} }
function New-Secret {
 $bytes=New-Object byte[] 48; $rng=[Security.Cryptography.RandomNumberGenerator]::Create()
 try{$rng.GetBytes($bytes)}finally{$rng.Dispose()}
 return [Convert]::ToBase64String($bytes).Replace('+','-').Replace('/','_').TrimEnd('=')
}
$savedSettings=@{}
try {
 if($CheckOnly -and $InstallDocker){throw '-CheckOnly nao instala programas. Execute novamente apenas com -InstallDocker para instalar o Docker.'}
 $script:DockerExecutable=Resolve-SenacDocker $DockerPath
 if(-not $script:DockerExecutable -and $InstallDocker){
  if(-not(Install-SenacDockerDesktop)){exit 0}
  $script:DockerExecutable=Resolve-SenacDocker
 }
 if(-not $script:DockerExecutable){
  throw 'Docker nao encontrado no PATH, registro ou pastas conhecidas dos discos locais. Para instalar: powershell -NoProfile -ExecutionPolicy Bypass -File .\scripts\install.ps1 -InstallDocker . Se ja instalou em pasta personalizada, informe -DockerPath "F:\sua-pasta\resources\bin\docker.exe". Download oficial: https://www.docker.com/products/docker-desktop/ .'
 }
 Write-Host "Docker localizado: $script:DockerExecutable"
 $engineReady=Test-SenacDockerEngine $script:DockerExecutable
 if(-not $engineReady -and -not $CheckOnly){
  $desktop=Find-SenacDockerDesktop $script:DockerExecutable
  if($desktop){
   Write-Host 'Abrindo Docker Desktop e aguardando o motor iniciar (ate 2 minutos)...'
   Start-Process -FilePath $desktop
   for($attempt=0;$attempt -lt 60;$attempt++){
    Start-Sleep -Seconds 2
    if(Test-SenacDockerEngine $script:DockerExecutable){$engineReady=$true;break}
   }
  }
 }
 if(-not $engineReady){throw 'Motor Docker indisponivel. Abra Docker Desktop e aguarde Engine running. Se ele pedir WSL, execute wsl --install em PowerShell administrador e reinicie quando solicitado. Para erro 500, encerre e reabra Docker Desktop; wsl --shutdown interrompe outras sessoes WSL, portanto salve seus trabalhos antes de usar. Confira virtualizacao e WSL 2 na configuracao do Windows. Nao use Factory reset nem apague volumes.'}
 Invoke-Docker -DockerArgs @('compose','version')
 if($CheckOnly){Invoke-Docker -DockerArgs @('version');Invoke-Docker -DockerArgs @('context','ls');Invoke-Docker -DockerArgs @('system','df');if($env:DOCKER_API_VERSION){Write-Warning 'DOCKER_API_VERSION definido: confira a compatibilidade com o servidor.'};exit 0}
 $envPath=Join-Path (Get-Location) '.env'
 if($Update -and -not(Test-Path $envPath)){throw 'A atualizacao exige o .env original com a senha do banco. Recupere esse arquivo antes de continuar.'}
 $lines=New-Object System.Collections.Generic.List[string]
 $sourcePath=if(Test-Path $envPath){$envPath}else{Join-Path (Get-Location) '.env.example'}
 Get-Content $sourcePath | ForEach-Object {$lines.Add($_)}
 # Compose prioriza variaveis do processo sobre .env. Use a configuracao local validada.
 $settingKeys=@('COMPOSE_FILE','COMPOSE_PROJECT_NAME','COMPOSE_PROFILES','COMPOSE_ENV_FILES','HTTPS_PORT','TLS_DIR','APP_BIND_ADDRESS')
 Get-Content '.env.example' | ForEach-Object {if($_ -match '^([A-Za-z_][A-Za-z0-9_]*)='){$settingKeys+=$Matches[1]}}
 foreach($key in ($settingKeys | Select-Object -Unique)){
  $savedSettings[$key]=[Environment]::GetEnvironmentVariable($key,'Process')
  Remove-Item -LiteralPath ('Env:'+ $key) -ErrorAction SilentlyContinue
 }
 function Get-Setting([string]$Name){$line=$lines|Where-Object{$_ -match ('^'+[regex]::Escape($Name)+'=')}|Select-Object -Last 1;if($null -eq $line){return ''};return $line.Substring($Name.Length+1).Trim().Trim('"').Trim("'")}
 function Set-Setting([string]$Name,[string]$Value){$found=$false;for($i=0;$i -lt $lines.Count;$i++){if($lines[$i] -match ('^'+[regex]::Escape($Name)+'=')){$lines[$i]="$Name=$Value";$found=$true}};if(-not $found){$lines.Add("$Name=$Value")}}
 $dbPassword=Get-Setting 'POSTGRES_PASSWORD'
 if($Update -and -not $dbPassword){throw 'A atualizacao precisa da senha original do banco no .env.'}
 if($Update -and $dbPassword -eq 'troque_por_uma_senha_longa'){Write-Warning 'A senha modelo do banco foi preservada. Planeje a troca com a TI; o backup validara o acesso atual.'}
 if(-not $Update -and (-not $dbPassword -or $dbPassword -eq 'troque_por_uma_senha_longa')){
  if($Update){throw 'Configure a senha original do banco. Atualizacao nao troca senha de volume existente.'}
  $existing=& $script:DockerExecutable ps -a -q --filter 'label=com.docker.compose.project=senac-www'
  if($LASTEXITCODE -ne 0){throw 'Nao foi possivel conferir os containers existentes. Nenhuma senha foi trocada.'}
  $volumes=& $script:DockerExecutable volume ls -q --filter 'label=com.docker.compose.project=senac-www'
  if($LASTEXITCODE -ne 0){throw 'Nao foi possivel conferir os volumes existentes. Nenhuma senha foi trocada.'}
  if($existing -or $volumes){throw 'Instalacao existente detectada. Recupere o .env original; nenhuma senha foi trocada.'}
  $dbPassword=New-Secret;Set-Setting 'POSTGRES_PASSWORD' $dbPassword
  $dbUser=Get-Setting 'POSTGRES_USER';if(-not $dbUser){$dbUser='senac'}
  $dbName=Get-Setting 'POSTGRES_DB';if(-not $dbName){$dbName='senac_www'}
  Set-Setting 'DATABASE_URL' "postgresql://${dbUser}:${dbPassword}@localhost:5432/${dbName}?schema=public"
 }
 $jwt=Get-Setting 'JWT_SECRET';if(-not $jwt -or $jwt.Length -lt 32 -or $jwt -eq 'troque_por_um_segredo_aleatorio_com_64_caracteres'){Set-Setting 'JWT_SECRET' (New-Secret);if($Update){Write-Warning 'O segredo JWT ausente/modelo foi substituido. Usuarios precisarao entrar novamente; suas senhas foram preservadas.'}}
 foreach($key in @('SETUP_TOKEN','BACKUP_AGENT_TOKEN')){if((Get-Setting $key).Length -lt 32 -or (Get-Setting $key).Length -gt 256){Set-Setting $key (New-Secret)}}
 $origin=Get-Setting 'APP_ORIGIN'
 $originUri=$null
 if(-not [Uri]::TryCreate($origin,[UriKind]::Absolute,[ref]$originUri) -or $originUri.Scheme -notin @('http','https') -or $origin -ne $originUri.GetLeftPart([UriPartial]::Authority)){throw 'APP_ORIGIN deve ser uma origem http/https valida, sem caminho ou barra final.'}
 if($Https -and $originUri.Scheme -ne 'https'){throw 'Para -Https, configure APP_ORIGIN com https e o endereco do certificado.'}
 $useHttps=$Https -or $originUri.Scheme -eq 'https'
 if($useHttps){
  $tlsDir=Get-Setting 'TLS_DIR'
  if(-not $tlsDir -or -not(Test-Path (Join-Path $tlsDir 'certificate.pem')) -or -not(Test-Path (Join-Path $tlsDir 'key.pem'))){throw 'Configure TLS_DIR com certificate.pem e key.pem externos ao repositorio antes de habilitar HTTPS.'}
 }
 [IO.File]::WriteAllLines("$envPath.install.tmp",$lines,(New-Object System.Text.UTF8Encoding($false)))
 $composeArgs=@('compose','--project-name','senac-www','--env-file',$envPath,'-f','docker-compose.yml');if($useHttps){$composeArgs+=@('-f','docker-compose.https.yml')}
 if((Get-Setting 'PUSH_ENABLED') -eq 'true'){$composeArgs+=@('-f','docker-compose.push.yml')}
 try {
  $candidateArgs=$composeArgs.Clone();$candidateArgs[[Array]::IndexOf($candidateArgs,'--env-file')+1]="$envPath.install.tmp"
  Invoke-Docker -DockerArgs ($candidateArgs+@('config','--quiet'))
  if($Update){Write-Host 'Backup antes da atualizacao...';Invoke-Docker -DockerArgs ($composeArgs+@('exec','-T','backup','sh','/usr/local/bin/senac-backup'))}
  Move-Item -Force "$envPath.install.tmp" $envPath
 }finally{if(Test-Path "$envPath.install.tmp"){Remove-Item -Force -LiteralPath "$envPath.install.tmp"}}
 Invoke-Docker -DockerArgs ($composeArgs+@('up','-d','--build'))
 $healthy=$false
 for($attempt=0;$attempt -lt 120;$attempt++){
  $ok=$true
  foreach($service in @('postgres','api','frontend','backup')){
   $id=& $script:DockerExecutable @composeArgs ps -q $service
   if($LASTEXITCODE -ne 0){throw 'Falha ao consultar servicos. Consulte docker compose ps; volumes preservados.'}
   if(-not $id){$ok=$false;continue}
   $state=& $script:DockerExecutable inspect --format '{{if .State.Health}}{{.State.Health.Status}}{{else}}{{.State.Status}}{{end}}' $id
   if($LASTEXITCODE -ne 0){throw 'Falha ao consultar saude do container; volumes preservados.'}
   if($state -ne 'healthy'){$ok=$false}
  }
  if($ok){$healthy=$true;break};Start-Sleep -Seconds 2
 }
 if(-not $healthy){throw 'Servicos ainda nao saudaveis. Consulte docker compose ps e docker compose logs --tail=50. Volumes preservados.'}
 $origin=Get-Setting 'APP_ORIGIN';Write-Host "Instalacao disponivel em $origin"
 if(-not $Update){Write-Host 'Codigo local para /primeiro-acesso (nao compartilhar):';Write-Host (Get-Setting 'SETUP_TOKEN')}
 Write-Host 'Contas existentes preservadas. O assistente nao redefine senha de administrador.'
 if(-not $NoBrowser){if($Update){Start-Process "$origin/login"}else{Start-Process "$origin/primeiro-acesso"}}
}catch{Write-Error $_;exit 1}
finally{foreach($key in $savedSettings.Keys){if($null -eq $savedSettings[$key]){Remove-Item -LiteralPath ('Env:'+ $key) -ErrorAction SilentlyContinue}else{Set-Item -LiteralPath ('Env:'+ $key) -Value $savedSettings[$key]}}}
