# Startet YouTube → MP3 mit einem Doppelklick (über "YouTube-MP3 starten.bat"):
# installiert fehlende Programme, baut die App, startet den Server und öffnet den Browser.
# Muss mit Windows PowerShell 5.1 laufen (auf jedem Windows vorhanden).
$ErrorActionPreference = 'Stop'
$Host.UI.RawUI.WindowTitle = 'YouTube → MP3'
Set-Location (Split-Path $PSScriptRoot -Parent)
$url = 'http://127.0.0.1:3000' # not "localhost": PS 5.1 tries IPv6 first and the server listens on IPv4 only

function Update-PathFromSystem {
  $env:Path = [Environment]::GetEnvironmentVariable('Path', 'Machine') + ';' + [Environment]::GetEnvironmentVariable('Path', 'User')
}

function Install-IfMissing($command, $wingetId) {
  if (Get-Command $command -ErrorAction SilentlyContinue) { return }
  Write-Host "Installiere $command … (nur beim ersten Mal, kann ein paar Minuten dauern)" -ForegroundColor Yellow
  winget install -e --id $wingetId --silent --accept-package-agreements --accept-source-agreements | Out-Host
  Update-PathFromSystem
  if (-not (Get-Command $command -ErrorAction SilentlyContinue)) { throw "$command konnte nicht installiert werden." }
}

function Test-AppRunning {
  try { Invoke-WebRequest $url -UseBasicParsing -TimeoutSec 2 | Out-Null; return $true } catch { return $false }
}

try {
  # Schon gestartet (z. B. doppelt geklickt)? Dann nur den Browser öffnen.
  if (Test-AppRunning) { Start-Process $url; exit }

  Update-PathFromSystem
  if (-not (Get-Command winget -ErrorAction SilentlyContinue)) {
    throw 'winget fehlt. Bitte "App-Installer" aus dem Microsoft Store installieren und nochmal starten.'
  }
  Install-IfMissing node 'OpenJS.NodeJS.LTS'
  Install-IfMissing yt-dlp 'yt-dlp.yt-dlp'
  Install-IfMissing ffmpeg 'Gyan.FFmpeg.Essentials'

  # YouTube ändert sich oft, ein altes yt-dlp ist der häufigste Grund für kaputte Downloads.
  Write-Host 'Suche Updates für yt-dlp …'
  winget upgrade -e --id yt-dlp.yt-dlp --silent --accept-package-agreements --accept-source-agreements | Out-Null

  if (-not (Test-Path node_modules)) {
    Write-Host 'Installiere Pakete … (nur beim ersten Mal)' -ForegroundColor Yellow
    npm install --no-audit --no-fund | Out-Host
    if ($LASTEXITCODE) { throw 'npm install ist fehlgeschlagen.' }
  }

  Write-Host 'Baue die App …'
  $env:NG_CLI_ANALYTICS = 'false'
  npm run build | Out-Null
  if ($LASTEXITCODE) { throw 'Die App konnte nicht gebaut werden.' }

  $server = Start-Process node -ArgumentList 'server/index.mjs' -NoNewWindow -PassThru
  while (-not (Test-AppRunning)) {
    if ($server.HasExited) { throw 'Der Server konnte nicht starten.' }
    Start-Sleep -Milliseconds 300
  }
  Start-Process $url

  Write-Host ''
  Write-Host "Läuft! Falls sich der Browser nicht öffnet: $url" -ForegroundColor Green
  Write-Host 'Dieses Fenster offen lassen. Zum Beenden einfach schließen.'
  $server.WaitForExit()
  Write-Host 'Der Server wurde beendet.' -ForegroundColor Red
} catch {
  Write-Host "Fehler: $($_.Exception.Message)" -ForegroundColor Red
}
Read-Host 'Enter drücken zum Schließen'
