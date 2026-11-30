# Pull the latest Lovable storefront from its GitHub repo into frontend/.
# Lovable (project "GreenLeaf Pharmacy") syncs to git@github.com:tspc198921-source/greenleaf-pharmacy.git
# Usage:  .\scripts\sync-frontend.ps1        then review `git diff`, commit, push -> Jenkins deploys.

$ErrorActionPreference = 'Stop'
$repo = 'git@github.com:tspc198921-source/greenleaf-pharmacy.git'
$root = Split-Path $PSScriptRoot -Parent
$dest = Join-Path $root 'frontend'
$tmp  = Join-Path ([IO.Path]::GetTempPath()) "greenleaf-sync-$([guid]::NewGuid())"

# Files we own in frontend/ - never overwritten by the sync.
$keep = @('Dockerfile', 'nginx.conf', '.dockerignore', 'package-lock.json')
# Lovable files we don't ship.
$skip = '^(bun\.lock|bunfig\.toml|AGENTS\.md|\.lovable/|nginx\.conf\.example)'

git clone -q --depth 1 $repo $tmp
try {
  $sha = git -C $tmp rev-parse --short HEAD
  $files = git -C $tmp ls-files | Where-Object { $_ -notmatch $skip -and $keep -notcontains $_ }
  foreach ($f in $files) {
    $target = Join-Path $dest $f
    New-Item -ItemType Directory -Force (Split-Path $target) | Out-Null
    Copy-Item (Join-Path $tmp $f) $target -Force
  }
  Push-Location $dest
  $ErrorActionPreference = 'Continue'            # npm writes warnings to stderr; judge by exit code
  npm install --no-audit --no-fund 2>&1 | Out-Null   # refresh package-lock.json for new deps
  if ($LASTEXITCODE -ne 0) { throw 'npm install failed' }
  npm run build 2>&1 | Out-Null
  if ($LASTEXITCODE -ne 0) { throw 'npm run build failed - run it in frontend/ to see errors' }
  $ErrorActionPreference = 'Stop'
  Pop-Location
  Write-Host "Synced $($files.Count) files from greenleaf-pharmacy@$sha; build OK. Review 'git status', then commit & push." -ForegroundColor Green
} finally {
  Remove-Item -Recurse -Force $tmp
}
