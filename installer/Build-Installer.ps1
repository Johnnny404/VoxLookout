param(
  [Parameter(Mandatory=$true)][string]$Compiler,
  [Parameter(Mandatory=$true)][string]$PayloadDir,
  [Parameter(Mandatory=$true)][string]$SetupOutput,
  [switch]$InstallerTest,
  [switch]$FullInstaller
)
$ErrorActionPreference = 'Stop'
$releaseVersion = (Get-Content (Join-Path $PSScriptRoot '../apps/desktop/src-tauri/tauri.conf.callpanel.json') -Raw | ConvertFrom-Json).version
$channel = Get-Content (Join-Path $PSScriptRoot '../release-channel.json') -Raw | ConvertFrom-Json
$updateFilename = [IO.Path]::GetFileNameWithoutExtension($channel.assetName)
if ($channel.assetName -cnotmatch '^[A-Za-z0-9_.-]+\.exe$') { throw 'Invalid public update filename' }
if ($releaseVersion -notmatch '^\d+\.\d+\.\d+$') { throw 'Release version must use major.minor.patch' }
foreach ($requiredFile in @('VoxLookout.exe','Anleitung.md','Bot-Einrichtung.md','LICENSE.txt','Quellcode.zip','MicrosoftEdgeWebview2Setup.exe','Installationshinweise.txt')) {
  if (-not (Test-Path -LiteralPath (Join-Path $PayloadDir $requiredFile))) { throw "Missing payload: $requiredFile" }
}
$binaryVersion = (Get-Item -LiteralPath (Join-Path $PayloadDir 'VoxLookout.exe')).VersionInfo.ProductVersion
if ($binaryVersion -cne $releaseVersion) { throw "Binary version $binaryVersion does not match release $releaseVersion" }
$compilerArgs = @('/Qp',('/DPayloadDir=' + (Resolve-Path -LiteralPath $PayloadDir).Path),('/DSetupOutput=' + [IO.Path]::GetFullPath($SetupOutput)),('/DAppVersion=' + $releaseVersion))
$compilerArgs += ('/DDisplayVersion=' + $channel.displayVersion)
$compilerArgs += ('/DUpdateFilename=' + $updateFilename)
$compilerArgs += ('/DSetupFilename=' + $updateFilename + '-Setup')
if ($InstallerTest) { $compilerArgs += '/DInstallerTest=1' }
if (-not $FullInstaller) { $compilerArgs += '/DUpdateOnly=1' }
$compilerArgs += (Join-Path $PSScriptRoot 'CallPanel.iss')
& $Compiler @compilerArgs
if ($LASTEXITCODE -ne 0) { throw "Installer compiler failed: $LASTEXITCODE" }
