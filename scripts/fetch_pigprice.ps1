# 돈가 수집 (Windows 기본 PowerShell용, 설치할 것 없음)
# 사용: powershell -ExecutionPolicy Bypass -File scripts\fetch_pigprice.ps1 [diag]
param([string]$Mode = '')
$ErrorActionPreference = 'Continue'
[Net.ServicePointManager]::SecurityProtocol = [Net.SecurityProtocolType]::Tls12
$Root = Split-Path -Parent $PSScriptRoot
$Out = Join-Path $Root 'data\pig-price.json'
$Raw = Join-Path $Root 'data\pig-raw-latest.xml'
$Base = 'http://data.ekape.or.kr/openapi-data/service/user/grade/auct/pigGrade'
$Key = $env:EKAPE_API_KEY
if (-not $Key) { Write-Host 'EKAPE_API_KEY 환경변수가 없습니다. setx EKAPE_API_KEY "인증키" 후 새 창에서 실행하세요.'; exit 1 }
if ($Key -notmatch '%') { $Key = [uri]::EscapeDataString($Key) }

function Get-Day($ymd) {
  $url = "${Base}?serviceKey=$Key&startYmd=$ymd&endYmd=$ymd&skinYn=Y"
  $r = Invoke-WebRequest -Uri $url -UseBasicParsing -TimeoutSec 20
  return $r.Content
}

if ($Mode -eq 'diag') {
  $y = (Get-Date).AddDays(-1).ToString('yyyyMMdd')
  try { $x = Get-Day $y; Write-Host '응답 받음(앞 1500자):'; Write-Host $x.Substring(0, [Math]::Min(1500, $x.Length)); $x | Set-Content -Encoding UTF8 $Raw }
  catch { Write-Host '실패:' $_.Exception.Message }
  exit 0
}

# 기존 자료 읽기
$days = @{}
if (Test-Path $Out) {
  $old = Get-Content $Out -Raw -Encoding UTF8 | ConvertFrom-Json
  foreach ($p in $old.days.PSObject.Properties) { $days[$p.Name] = $p.Value }
}
$fails = 0; $firstRaw = $true
for ($b = 1; $b -le 12; $b++) {
  $d = (Get-Date).AddDays(-$b); $ymd = $d.ToString('yyyyMMdd'); $iso = $d.ToString('yyyy-MM-dd')
  if ($days.ContainsKey($iso) -and $days[$iso].src -eq 'api') { continue }
  try { $txt = Get-Day $ymd; $fails = 0 }
  catch { Write-Host "! $iso 조회 실패: $($_.Exception.Message)"; $fails++; if ($fails -ge 2) { Write-Host '연속 실패 → 중단'; break }; continue }
  if ($firstRaw) { $txt | Set-Content -Encoding UTF8 $Raw; $firstRaw = $false }
  try { [xml]$xml = $txt } catch { Write-Host "$iso XML 해석 실패"; continue }
  $code = $xml.SelectSingleNode('//resultCode'); if ($code -and $code.InnerText -notin @('00','0')) { Write-Host "$iso API 오류 $($code.InnerText)"; continue }
  $items = $xml.SelectNodes('//item')
  if (-not $items -or $items.Count -eq 0) { Write-Host "$iso 자료 없음(휴장일 추정)"; continue }
  $hit = $null
  foreach ($it in $items) {
    $f = @{}; foreach ($c in $it.ChildNodes) { $f[$c.Name] = $c.InnerText }
    $nm = (($f['gradeName'] + $f['gradeNm']) -replace '\s','')
    if ($nm -notlike '*등외제외*') { continue }
    $pk = $f.Keys | Where-Object { $_ -match '^(?i)c_?1101e.*(amt|price)$' } | Select-Object -First 1
    $ck = $f.Keys | Where-Object { $_ -match '^(?i)c_?1101e.*cnt$' } | Select-Object -First 1
    if ($pk -and $ck) { $hit = @{ price = [double]($f[$pk] -replace ',',''); heads = [int][double]($f[$ck] -replace ',',''); raw = $f }; break }
  }
  if (-not $hit) { Write-Host "$iso !! 필드를 못 찾음. 등급:" (($items | ForEach-Object { $_.gradeName }) -join ','); continue }
  $days[$iso] = [pscustomobject]@{ price = $hit.price; heads = $hit.heads; src = 'api'; raw = $hit.raw }
  Write-Host "$iso $($hit.price) $($hit.heads)"
}
$sorted = [ordered]@{}; foreach ($k in ($days.Keys | Sort-Object)) { $sorted[$k] = $days[$k] }
$res = [ordered]@{ basis = '탕박 · 전국(제주제외) · 등외제외 (원/kg)'; updated = (Get-Date).ToString('yyyy-MM-ddTHH:mm:ss+09:00'); days = $sorted }
$res | ConvertTo-Json -Depth 6 | Set-Content -Encoding UTF8 $Out
