<#
.SYNOPSIS
    Importe ou répare les scripts SQL UniSmart en UTF-8 (utf8mb4) sous Windows.
.EXAMPLE
    .\database\import_utf8.ps1 -MysqlUser root -FixOnly
    .\database\import_utf8.ps1 -MysqlUser root -FreshInstall
#>
param(
    [string]$MysqlUser = "root",
    [string]$MysqlHost = "localhost",
    [int]$MysqlPort = 3306,
    [switch]$FreshInstall,
    [switch]$FixOnly
)

$ErrorActionPreference = "Stop"
[Console]::InputEncoding  = [System.Text.Encoding]::UTF8
[Console]::OutputEncoding = [System.Text.Encoding]::UTF8

$dbDir = Split-Path -Parent $MyInvocation.MyCommand.Path

if (-not $FreshInstall -and -not $FixOnly) {
    $FixOnly = $true
}

$files = @()
if ($FreshInstall) {
    $files += Join-Path $dbDir "01_schema.sql"
    $files += Join-Path $dbDir "02_seed_data.sql"
}
if ($FixOnly) {
    $files += Join-Path $dbDir "03_fix_utf8_encoding.sql"
}

foreach ($file in $files) {
    Write-Host "Exécution UTF-8 de $file ..." -ForegroundColor Cyan
    $content = Get-Content -Path $file -Raw -Encoding UTF8
    $content | mysql --default-character-set=utf8mb4 -h $MysqlHost -P $MysqlPort -u $MysqlUser -p
    if ($LASTEXITCODE -ne 0) {
        throw "Échec lors de l'exécution de $file (code $LASTEXITCODE)"
    }
}

Write-Host "Opération terminée avec succès en utf8mb4." -ForegroundColor Green
