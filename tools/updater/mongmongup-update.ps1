# 먼백업 확장앱 업데이트 (윈도) — 사이트에서 새 판을 받아 확장앱 폴더를 통째로 바꿉니다.
# 처음 한 번만 확장앱 폴더(manifest.json 이 든 폴더)를 고르게 하고 기억합니다.
$ErrorActionPreference = 'Stop'
[Console]::OutputEncoding = [Text.Encoding]::UTF8
$url  = 'https://sung-undarum.github.io/Mongmongup/dist/mongmongup-extension.zip'
$conf = Join-Path $env:USERPROFILE '.mongmongup-ext-folder'
function IsExt($d) { if (-not $d) { return $false }; $m = Join-Path $d 'manifest.json'; (Test-Path $m) -and ((Get-Content $m -Raw -Encoding UTF8) -match '"short_name":\s*"먼백업"') }
function Ver($d) { ([regex]::Match((Get-Content (Join-Path $d 'manifest.json') -Raw -Encoding UTF8), '"version":\s*"([^"]+)"')).Groups[1].Value }
try {
  $dir = ''
  if (Test-Path $conf) { $dir = (Get-Content $conf -Raw -Encoding UTF8).Trim() }
  if (-not (IsExt $dir)) {
    Add-Type -AssemblyName System.Windows.Forms
    $f = New-Object System.Windows.Forms.FolderBrowserDialog
    $f.Description = '크롬에 압축해제된 확장 프로그램으로 불러온 먼백업 폴더를 고르세요'
    if ($f.ShowDialog() -ne [System.Windows.Forms.DialogResult]::OK) { throw '폴더를 고르지 않았어요' }
    $dir = $f.SelectedPath
    if (-not (IsExt $dir)) { throw "먼백업 확장앱 폴더가 아니에요: $dir" }
    Set-Content -Path $conf -Value $dir -Encoding UTF8
  }
  $old = Ver $dir
  Write-Host "확장앱 폴더: $dir  (지금 v$old)"
  $tmp = Join-Path $env:TEMP ('mmup-' + [guid]::NewGuid())
  New-Item -ItemType Directory -Path $tmp | Out-Null
  Write-Host '새 판 받는 중…'
  [Net.ServicePointManager]::SecurityProtocol = [Net.SecurityProtocolType]::Tls12
  Invoke-WebRequest -UseBasicParsing -Uri ($url + '?t=' + [DateTimeOffset]::Now.ToUnixTimeSeconds()) -OutFile (Join-Path $tmp 'x.zip')
  Expand-Archive -Path (Join-Path $tmp 'x.zip') -DestinationPath (Join-Path $tmp 'x')
  $src = Join-Path $tmp 'x\mongmongup-extension'
  if (-not (IsExt $src)) { throw '받은 파일이 이상해요' }
  $new = Ver $src
  Get-ChildItem -LiteralPath $dir -Force | Remove-Item -Recurse -Force
  Copy-Item -Path (Join-Path $src '*') -Destination $dir -Recurse -Force
  Remove-Item -LiteralPath $tmp -Recurse -Force
  Write-Host ''
  Write-Host "✓ v$old → v$new 로 바꿨어요. 크롬이 1분 안에 스스로 다시 불러옵니다(안 되면 크롬 확장 프로그램 페이지에서 새로고침)."
} catch {
  Write-Host ''
  Write-Host ('✗ ' + $_.Exception.Message)
}
