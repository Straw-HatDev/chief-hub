# Export live NI-only API snapshots from running local STATUS server into data/feeds/ & data/cams/
# so the site runs directly on GitHub Pages with real up-to-date Northern Ireland data.

[Net.ServicePointManager]::SecurityProtocol = [Net.SecurityProtocolType]::Tls12
$ErrorActionPreference = 'Stop'

$rootDir = Split-Path -Parent $MyInvocation.MyCommand.Path
$feedsDir = Join-Path $rootDir 'data\feeds'
$camsDir = Join-Path $rootDir 'data\cams'
$baseUrl = 'http://127.0.0.1:8765'

if (-not (Test-Path $feedsDir)) { New-Item -ItemType Directory -Path $feedsDir -Force | Out-Null }
if (-not (Test-Path $camsDir))  { New-Item -ItemType Directory -Path $camsDir -Force | Out-Null }

# Remove obsolete cross-border/ROI JSON snapshots if present
foreach ($old in @('dcc_cameras.json', 'tii.json', 'footfall.json', 'waterlevels.json', 'met.json')) {
    $oldPath = Join-Path $feedsDir $old
    if (Test-Path $oldPath) { Remove-Item $oldPath -Force }
}

function Get-DistMiles {
    param([double]$Lat1, [double]$Lon1, [double]$Lat2, [double]$Lon2)
    $r = 3958.7613
    $dLat = ($Lat2 - $Lat1) * [Math]::PI / 180.0
    $dLon = ($Lon2 - $Lon1) * [Math]::PI / 180.0
    $a = [Math]::Sin($dLat / 2.0) * [Math]::Sin($dLat / 2.0) +
         [Math]::Cos($Lat1 * [Math]::PI / 180.0) * [Math]::Cos($Lat2 * [Math]::PI / 180.0) *
         [Math]::Sin($dLon / 2.0) * [Math]::Sin($dLon / 2.0)
    return $r * 2.0 * [Math]::Atan2([Math]::Sqrt($a), [Math]::Sqrt([Math]::Max(0.0, 1.0 - $a)))
}

$endpoints = @{
    'twni.json'       = '/api/twni/all'
    'bikes.json'      = '/api/bikes'
    'trains.json'     = '/api/trains'
    'aircraft.json'   = '/api/aircraft'
    'carparks.json'   = '/api/carparks'
    'weather.json'    = '/api/weather'
    'markets.json'    = '/api/markets'
    'fuel.json'       = '/api/fuel'
    'businesses.json' = '/api/businesses'
    'airquality.json' = '/api/airquality'
    'grid.json'       = '/api/grid'
    'rivers.json'     = '/api/rivers'
    'niweather.json'  = '/api/niweather'
    'cni.json'        = '/api/cni'
}

$utf8NoBom = New-Object System.Text.UTF8Encoding($false)
Write-Host "Exporting NI-only live feeds from $baseUrl ..." -ForegroundColor Cyan
foreach ($file in $endpoints.Keys) {
    $ep = $endpoints[$file]
    $outPath = Join-Path $feedsDir $file
    try {
        $wc = New-Object System.Net.WebClient
        $wc.Encoding = [Text.Encoding]::UTF8
        $raw = $wc.DownloadString("$baseUrl$ep")
        $parsed = $raw | ConvertFrom-Json
        if ($null -ne $parsed -and $parsed.ok -ne $false) {
            if ($file -eq 'cni.json' -and ($null -eq $parsed.items -or @($parsed.items).Count -lt 100) -and (Test-Path $outPath)) {
                Write-Host "  KEEP $file (preserving verified >=100 CNI dataset)" -ForegroundColor Yellow
            } else {
                [System.IO.File]::WriteAllText($outPath, $raw, $utf8NoBom)
                Write-Host ("  OK  {0,-18} ({1:N1} KB)" -f $file, ($raw.Length / 1024.0)) -ForegroundColor Green
            }
        } else {
            Write-Host "  SKIP $file (ok=false)" -ForegroundColor Yellow
        }
    } catch {
        Write-Host "  ERR  $file : $($_.Exception.Message)" -ForegroundColor Red
    }
}

$twniPath = Join-Path $feedsDir 'twni.json'
$cams = @()
if (Test-Path $twniPath) {
    $twni = (Get-Content $twniPath -Raw -Encoding UTF8) | ConvertFrom-Json
    $cams = @($twni.cameras)
}

$priorityIds = New-Object 'System.Collections.Generic.List[string]'
$seenIds = @{}

$targets = @(
    @{ lat = 54.4948; lon = -6.2089; take = 6 }, # Subway / Moira / Maghaberry
    @{ lat = 54.5162; lon = -6.0580; take = 6 }, # Lisburn / Sprucefield / Blaris
    @{ lat = 54.5973; lon = -5.9301; take = 8 }, # Belfast / Westlink / M2 / M3
    @{ lat = 54.3500; lon = -6.3000; take = 4 }  # A1 / Craigavon / Newry corridor
)

foreach ($t in $targets) {
    $nearest = $cams |
        Sort-Object { Get-DistMiles -Lat1 $t.lat -Lon1 $t.lon -Lat2 $_.lat -Lon2 $_.lon } |
        Select-Object -First $t.take
    foreach ($c in $nearest) {
        $cid = [string]$c.id
        if (-not $seenIds.ContainsKey($cid) -and $priorityIds.Count -lt 24) {
            $seenIds[$cid] = $true
            $priorityIds.Add($cid)
        }
    }
}

$savedIds = New-Object 'System.Collections.Generic.List[string]'
Write-Host "Downloading $($priorityIds.Count) priority live NI CCTV snapshots..." -ForegroundColor Cyan
foreach ($cid in $priorityIds) {
    $jpgPath = Join-Path $camsDir "$cid.jpg"
    try {
        $wc = New-Object System.Net.WebClient
        $bytes = $wc.DownloadData("$baseUrl/api/twni/image?id=$cid")
        if ($bytes -and $bytes.Length -gt 1000) {
            [System.IO.File]::WriteAllBytes($jpgPath, $bytes)
            $savedIds.Add($cid)
            Write-Host ("  CAM #{0,-4} ({1:N1} KB)" -f $cid, ($bytes.Length / 1024.0)) -ForegroundColor Green
        }
    } catch {
        Write-Host "  CAM #$cid ERR: $($_.Exception.Message)" -ForegroundColor Yellow
    }
}

$manifest = [PSCustomObject]@{
    ok        = $true
    fetchedAt = [DateTime]::UtcNow.ToString('yyyy-MM-ddTHH:mm:ssZ')
    basePath  = 'data/cams'
    ids       = @($savedIds.ToArray())
}
$manifestJson = $manifest | ConvertTo-Json -Depth 4 -Compress
[System.IO.File]::WriteAllText((Join-Path $feedsDir 'cams_manifest.json'), $manifestJson, $utf8NoBom)

# Build combined JS bundle so static/file:// mode also loads all feeds without CORS blocks
$bundleMap = [ordered]@{
    'twni'         = 'twni.json'
    'camsManifest' = 'cams_manifest.json'
    'bikes'        = 'bikes.json'
    'trains'       = 'trains.json'
    'aircraft'     = 'aircraft.json'
    'carparks'     = 'carparks.json'
    'weather'      = 'weather.json'
    'markets'      = 'markets.json'
    'fuel'         = 'fuel.json'
    'businesses'   = 'businesses.json'
    'rivers'       = 'rivers.json'
    'niweather'    = 'niweather.json'
    'airquality'   = 'airquality.json'
    'grid'         = 'grid.json'
    'cni'          = 'cni.json'
}
$bundleParts = New-Object 'System.Collections.Generic.List[string]'
foreach ($bk in $bundleMap.Keys) {
    $bp = Join-Path $feedsDir $bundleMap[$bk]
    if (Test-Path $bp) {
        $braw = [System.IO.File]::ReadAllText($bp, [Text.Encoding]::UTF8).Trim()
        if (-not [string]::IsNullOrWhiteSpace($braw)) {
            $bsafe = $braw.Replace('</', '<\/')
            $bundleParts.Add("`"$bk`":$bsafe")
        }
    }
}
$bundleBody = "{" + ($bundleParts -join ",") + "}"
$bundleOut = "window.STATUS_STATIC_FEEDS=$bundleBody;"
[System.IO.File]::WriteAllText((Join-Path $feedsDir 'feeds-bundle.js'), $bundleOut, $utf8NoBom)

$guardedBundle = "if(!window.STATUS_STATIC_FEEDS){window.STATUS_STATIC_FEEDS=$bundleBody;}"
[System.IO.File]::WriteAllText((Join-Path $rootDir 'feeds-bundle.js'), $guardedBundle, $utf8NoBom)

$hmPath = Join-Path $rootDir 'heatmaps-data.js'
if (Test-Path $hmPath) {
    $hmTxt = [System.IO.File]::ReadAllText($hmPath, [Text.Encoding]::UTF8)
    $startMarker = '// === EMBEDDED_STATIC_FEEDS_START ==='
    $endMarker = '// === EMBEDDED_STATIC_FEEDS_END ==='
    $idxStart = $hmTxt.IndexOf($startMarker)
    if ($idxStart -ge 0) {
        $hmTxt = $hmTxt.Substring(0, $idxStart).TrimEnd()
    } else {
        $hmTxt = $hmTxt.TrimEnd()
    }
    $embeddedBlock = "`r`n`r`n$startMarker`r`n$guardedBundle`r`n$endMarker`r`n"
    [System.IO.File]::WriteAllText($hmPath, $hmTxt + $embeddedBlock, $utf8NoBom)
}

Write-Host "NI export complete! Saved $($savedIds.Count) camera snapshots, $((Get-ChildItem $feedsDir -Filter '*.json').Count) JSON files, and feeds-bundle.js." -ForegroundColor Cyan
