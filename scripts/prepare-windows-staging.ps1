$ErrorActionPreference = 'Stop'
$sourceRoot = (Resolve-Path -LiteralPath (Join-Path $PSScriptRoot '..')).Path
$stageRoot = Join-Path ([IO.Path]::GetTempPath()) ('trends-stage-' + [Guid]::NewGuid().ToString('N'))
New-Item -ItemType Directory -Path $stageRoot | Out-Null

# Copy the current working tree, including uncommitted source. Ignore dependency stores and database files.
$sourceFiles = git -C $sourceRoot -c core.quotepath=false ls-files --cached --others --exclude-standard
if ($LASTEXITCODE) { throw 'Unable to list the working tree' }
foreach ($name in $sourceFiles) {
    $sourceFile = Join-Path $sourceRoot $name
    if (-not (Test-Path -LiteralPath $sourceFile -PathType Leaf)) { continue }
    $destination = Join-Path $stageRoot $name
    [IO.Directory]::CreateDirectory([IO.Path]::GetDirectoryName($destination)) | Out-Null
    [IO.File]::Copy($sourceFile, $destination)
}
$settings = Join-Path $sourceRoot '.env'
if (-not (Test-Path -LiteralPath $settings)) { throw 'Create .env in the checkout first' }
if (-not (Select-String -LiteralPath $settings -Pattern '^APP_ENV=(local|staging)$' -Quiet)) {
    throw 'Only local or staging settings can be copied to the local build directory'
}
Copy-Item -LiteralPath $settings -Destination (Join-Path $stageRoot '.env')
$runtimeDir = [IO.Directory]::CreateDirectory((Join-Path $sourceRoot '.runtime')).FullName
[IO.File]::WriteAllText((Join-Path $runtimeDir 'staging-path.txt'), $stageRoot)
Write-Output $stageRoot
