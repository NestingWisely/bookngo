# PowerShell script to start Auto-Linker in background on Windows

Write-Host "🚀 Starting Auto-Linker in background..." -ForegroundColor Green
Write-Host "📝 Logs will be written to: logs\auto-linker.log" -ForegroundColor Cyan

# Create logs directory if it doesn't exist
if (-not (Test-Path "logs")) {
    New-Item -ItemType Directory -Path "logs" | Out-Null
}

# Start the process in background
$job = Start-Job -ScriptBlock {
    Set-Location $using:PWD
    npx tsx scripts/auto-link-orphaned-services.ts
} | Out-Null

# Save job info
$job | Export-Clixml -Path "logs\auto-linker.job.xml"

Write-Host "✅ Auto-Linker started" -ForegroundColor Green
Write-Host "📋 To stop: .\scripts\stop-auto-linker.ps1" -ForegroundColor Yellow
Write-Host "📋 To view logs: Get-Content logs\auto-linker.log -Wait" -ForegroundColor Yellow

