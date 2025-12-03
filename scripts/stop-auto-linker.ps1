# PowerShell script to stop Auto-Linker on Windows

if (Test-Path "logs\auto-linker.job.xml") {
    $job = Import-Clixml -Path "logs\auto-linker.job.xml"
    if ($job.State -eq "Running") {
        Write-Host "🛑 Stopping Auto-Linker..." -ForegroundColor Yellow
        Stop-Job -Job $job
        Remove-Job -Job $job
        Remove-Item "logs\auto-linker.job.xml" -ErrorAction SilentlyContinue
        Write-Host "✅ Auto-Linker stopped" -ForegroundColor Green
    } else {
        Write-Host "⚠️  Job not running (may have already stopped)" -ForegroundColor Yellow
        Remove-Item "logs\auto-linker.job.xml" -ErrorAction SilentlyContinue
    }
} else {
    Write-Host "⚠️  Job file not found. Auto-Linker may not be running." -ForegroundColor Yellow
}

