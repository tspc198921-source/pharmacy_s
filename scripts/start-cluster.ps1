# Bring the whole pharmacy stack back after a PC restart.
# Usage (normal PowerShell):  .\scripts\start-cluster.ps1
# Requires Docker Desktop to be running. Opens an elevated window for `minikube tunnel` (UAC prompt).

$ErrorActionPreference = 'Stop'
$env:Path = [Environment]::GetEnvironmentVariable('Path','Machine') + ';' + [Environment]::GetEnvironmentVariable('Path','User')

Write-Host 'Waiting for Docker Desktop...' -ForegroundColor Cyan
for ($i = 0; $i -lt 60; $i++) { docker info *> $null; if ($LASTEXITCODE -eq 0) { break }; Start-Sleep 5 }
if ($LASTEXITCODE -ne 0) { throw 'Docker Desktop is not running - start it and retry.' }

Write-Host 'Starting minikube...' -ForegroundColor Cyan
minikube start

Write-Host 'Waiting for Supabase, Jenkins and the apps...' -ForegroundColor Cyan
foreach ($ns in 'supabase', 'jenkins', 'pharmacy') {
  kubectl -n $ns wait --for=condition=Ready pods --all --timeout=600s
}

Write-Host 'Starting minikube tunnel (admin window, keep it open)...' -ForegroundColor Cyan
Start-Process (Get-Command minikube).Source -Verb RunAs -ArgumentList 'tunnel'

Write-Host "`nReady:" -ForegroundColor Green
Write-Host '  Shop     http://shop.local'
Write-Host '  Admin    http://admin.local'
Write-Host '  Jenkins  http://jenkins.local'
Write-Host '  Supabase http://supabase.local'
