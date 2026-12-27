param(
  [Parameter(Mandatory=$true)][string]$PackagePath,
  [Parameter(Mandatory=$true)][string]$PrivateKeyPath,
  [Parameter(Mandatory=$true)][string]$NotesPath,
  [string]$AssetName,
  [string]$GitHubCli = 'gh',
  [switch]$Publish
)
$ErrorActionPreference = 'Stop'
$repoRoot = Split-Path $PSScriptRoot
$channel = Get-Content (Join-Path $repoRoot 'release-channel.json') -Raw | ConvertFrom-Json
$version = (Get-Content (Join-Path $repoRoot 'apps/desktop/src-tauri/tauri.conf.callpanel.json') -Raw | ConvertFrom-Json).version
$PackagePath = (Resolve-Path -LiteralPath $PackagePath).Path
$PrivateKeyPath = (Resolve-Path -LiteralPath $PrivateKeyPath).Path
if ($PrivateKeyPath.StartsWith($repoRoot + '\',[StringComparison]::OrdinalIgnoreCase)) { throw 'Private signing key must stay outside the repository' }
if ([IO.File]::ReadAllText($PrivateKeyPath + '.pub').Trim() -cne $channel.publicKey.Trim()) { throw 'Signing key does not match the pinned public key' }
$fileVersion = (Get-Item -LiteralPath $PackagePath).VersionInfo
$packageVersion = '{0}.{1}.{2}' -f $fileVersion.FileMajorPart,$fileVersion.FileMinorPart,$fileVersion.FileBuildPart
if ($packageVersion -cne $version) { throw 'Update package version mismatch' }
if (-not $AssetName) { $AssetName = $channel.assetName }
if ($AssetName -cnotmatch '^[A-Za-z0-9_.-]{1,116}\.exe$') { throw 'Update filename must be a plain ASCII .exe filename' }
$notes = [IO.File]::ReadAllText((Resolve-Path -LiteralPath $NotesPath).Path)
if ($notes.Length -gt 32768) { throw 'Release notes are too long' }
$output = Join-Path (Split-Path $PackagePath) "release-$version"
New-Item -ItemType Directory -Path $output -Force | Out-Null
$assetPath = Join-Path $output $AssetName
Copy-Item -LiteralPath $PackagePath -Destination $assetPath
$cli = Join-Path $repoRoot 'node_modules/@tauri-apps/cli/tauri.js'
& node $cli signer sign --private-key-path $PrivateKeyPath --password= $assetPath *> $null
if ($LASTEXITCODE -ne 0) { throw 'Update signing failed' }
$manifest = [ordered]@{
  version = $version
  displayVersion = $channel.displayVersion
  releaseTag = $channel.releaseTag
  notes = $notes
  publishedAt = [DateTime]::UtcNow.ToString('yyyy-MM-ddTHH:mm:ssZ')
  url = "https://github.com/$($channel.repository)/releases/download/$($channel.releaseTag)/$AssetName"
  signature = [IO.File]::ReadAllText($assetPath + '.sig').Trim()
  size = (Get-Item -LiteralPath $assetPath).Length
}
$manifestPath = Join-Path $output 'latest.json'
[IO.File]::WriteAllText($manifestPath,($manifest | ConvertTo-Json),[Text.UTF8Encoding]::new($false))
& node $cli signer sign --private-key-path $PrivateKeyPath --password= $manifestPath *> $null
if ($LASTEXITCODE -ne 0) { throw 'Manifest signing failed' }
Write-Output "Signed release $version prepared in $output"
if (-not $Publish) { return }
$tag = $channel.releaseTag
& $GitHubCli release view $tag --repo $channel.repository *> $null
if ($LASTEXITCODE -eq 0) { throw 'Release already exists; do not overwrite published versions' }
& $GitHubCli release create $tag --repo $channel.repository --draft --prerelease=false --target main --title ("VoxLookout " + $channel.displayVersion) --notes-file $NotesPath
if ($LASTEXITCODE -ne 0) { throw 'Draft release creation failed' }
$assets = @($assetPath,($assetPath + '.sig'),$manifestPath,($manifestPath + '.sig'))
$setupPath = Join-Path (Split-Path $PackagePath) ([IO.Path]::GetFileNameWithoutExtension($AssetName) + '-Setup.exe')
if (Test-Path -LiteralPath $setupPath) { $assets += $setupPath }
& $GitHubCli release upload $tag @assets --repo $channel.repository
if ($LASTEXITCODE -ne 0) { throw 'Release upload failed; draft was left unpublished' }
& $GitHubCli release edit $tag --repo $channel.repository --draft=false --latest
if ($LASTEXITCODE -ne 0) { throw 'Release publication failed' }
