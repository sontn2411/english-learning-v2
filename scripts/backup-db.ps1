param(
  [string]$TursoDbName = "",
  [string]$OutputDir = "backups"
)

if (-not (Test-Path $OutputDir)) {
  New-Item -ItemType Directory -Path $OutputDir | Out-Null
}

$timestamp = Get-Date -Format "yyyyMMdd-HHmmss"

if ($TursoDbName -ne "") {
  $outFile = Join-Path $OutputDir "turso-$TursoDbName-$timestamp.sql"
  Write-Host "Exporting Turso database '$TursoDbName' to $outFile..."
  turso db shell $TursoDbName ".dump" | Out-File -FilePath $outFile -Encoding utf8
  Write-Host "Backup completed: $outFile"
  exit 0
}

$localDb = "data/local.db"
if (Test-Path $localDb) {
  $outFile = Join-Path $OutputDir "local-$timestamp.db"
  Copy-Item -Path $localDb -Destination $outFile -Force
  Write-Host "Local database backed up to: $outFile"
  exit 0
}

Write-Host "No local data/local.db found and no -TursoDbName provided."
exit 1
