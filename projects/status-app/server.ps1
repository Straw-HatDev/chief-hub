# STATUS - 100-Mile Live Regional Activity, Camera & Economic Intelligence Server
# Zero-dependency Windows PowerShell 5.1 HTTP server & live open-data aggregator

[Net.ServicePointManager]::SecurityProtocol = [Net.SecurityProtocolType]::Tls12

$ErrorActionPreference = 'Stop'

$script:RootDir = Split-Path -Parent $MyInvocation.MyCommand.Path
$script:DataDir = Join-Path $script:RootDir 'data'
$script:CheckinsFile = Join-Path $script:DataDir 'checkins.json'
$script:Port = 8765
$script:BaseUrl = "http://127.0.0.1:$($script:Port)/"

# Lisburn City Centre reference coordinates (Northern Ireland Only)
$script:CenterLat = 54.5162
$script:CenterLon = -6.0580
$script:MaxRadiusMiles = 100.0

$script:NiPolygon = @(
    @(54.04, -5.98), @(54.15, -5.88), @(54.32, -5.54), @(54.46, -5.42),
    @(54.67, -5.52), @(54.88, -5.78), @(55.23, -6.08), @(55.27, -6.54),
    @(55.25, -6.68), @(55.20, -6.97), @(55.04, -7.33), @(54.83, -7.49),
    @(54.71, -7.66), @(54.48, -8.19), @(54.28, -7.90), @(54.14, -7.58),
    @(54.22, -7.20), @(54.40, -6.97), @(54.21, -6.72), @(54.06, -6.62)
)

function Test-InNorthernIreland {
    param([double]$Lat, [double]$Lon)
    if ($Lat -lt 54.02 -or $Lat -gt 55.32 -or $Lon -lt -8.22 -or $Lon -gt -5.40) { return $false }
    $inside = $false
    $pts = $script:NiPolygon
    $j = $pts.Count - 1
    for ($i = 0; $i -lt $pts.Count; $i++) {
        $yi = [double]$pts[$i][0]; $xi = [double]$pts[$i][1]
        $yj = [double]$pts[$j][0]; $xj = [double]$pts[$j][1]
        if ((($yi -gt $Lat) -ne ($yj -gt $Lat)) -and ($Lon -lt (($xj - $xi) * ($Lat - $yi) / ($yj - $yi) + $xi))) {
            $inside = -not $inside
        }
        $j = $i
    }
    return $inside
}

# In-memory cache & TrafficWatchNI session
$script:Cache = @{}
$script:CameraImageCache = @{}
$script:TwniSession = $null
$script:TwniCsrf = $null
$script:TwniCsrfHeader = 'X-CSRF-TOKEN'
$script:TwniSessionTime = [DateTime]::MinValue

if (-not (Test-Path $script:DataDir)) {
    New-Item -ItemType Directory -Path $script:DataDir -Force | Out-Null
}
if (-not (Test-Path $script:CheckinsFile)) {
    '[]' | Set-Content -Path $script:CheckinsFile -Encoding UTF8
}

function New-List {
    $l = New-Object 'System.Collections.Generic.List[object]'
    return ,$l
}

function Get-DistanceMiles {
    param(
        [double]$Lat1,
        [double]$Lon1,
        [double]$Lat2,
        [double]$Lon2
    )
    $r = 3958.7613
    $dLat = ($Lat2 - $Lat1) * [Math]::PI / 180.0
    $dLon = ($Lon2 - $Lon1) * [Math]::PI / 180.0
    $a = [Math]::Sin($dLat / 2.0) * [Math]::Sin($dLat / 2.0) +
         [Math]::Cos($Lat1 * [Math]::PI / 180.0) * [Math]::Cos($Lat2 * [Math]::PI / 180.0) *
         [Math]::Sin($dLon / 2.0) * [Math]::Sin($dLon / 2.0)
    $c = 2.0 * [Math]::Atan2([Math]::Sqrt($a), [Math]::Sqrt([Math]::Max(0.0, 1.0 - $a)))
    return [Math]::Round($r * $c, 2)
}

function Get-UtcIsoNow {
    return [DateTime]::UtcNow.ToString('yyyy-MM-ddTHH:mm:ssZ')
}

function Get-UnixMs {
    return [long](([DateTime]::UtcNow - [DateTime]'1970-01-01T00:00:00Z').TotalMilliseconds)
}

function Read-StaticFeedFallback {
    param([string]$FileName)
    if ([string]::IsNullOrWhiteSpace($FileName)) { return $null }
    $path = Join-Path $script:RootDir "data\feeds\$FileName"
    if (-not (Test-Path $path -PathType Leaf)) { return $null }
    try {
        $raw = [System.IO.File]::ReadAllText($path, [Text.Encoding]::UTF8)
        if ([string]::IsNullOrWhiteSpace($raw)) { return $null }
        return ($raw | ConvertFrom-Json)
    } catch {
        return $null
    }
}

function Test-FeedPayloadEmpty {
    param(
        [object]$Val,
        [string]$FallbackFile
    )
    if ($null -eq $Val) { return $true }
    if ($Val.PSObject.Properties['ok'] -and $Val.ok -eq $false) { return $true }
    if ($FallbackFile -eq 'trains.json') { return $false }
    if ($Val.PSObject.Properties['items']) {
        $cnt = @($Val.items).Count
        if ($cnt -eq 0) { return $true }
    }
    if ($FallbackFile -eq 'twni.json') {
        $total = @($Val.cameras).Count + @($Val.roadworks).Count + @($Val.journeyTimes).Count + @($Val.messageSigns).Count + @($Val.weatherStations).Count
        if ($total -eq 0) { return $true }
    }
    return $false
}

function Get-CachedValue {
    param(
        [string]$Key,
        [int]$TtlSeconds,
        [scriptblock]$Fetcher,
        [string]$FallbackFile = $null
    )
    $now = [DateTime]::UtcNow
    if ($script:Cache.ContainsKey($Key)) {
        $entry = $script:Cache[$Key]
        if (($now - $entry.Timestamp).TotalSeconds -lt $TtlSeconds) {
            return $entry.Value
        }
    }
    try {
        $val = & $Fetcher
        if ($FallbackFile -and (Test-FeedPayloadEmpty -Val $val -FallbackFile $FallbackFile)) {
            if ($script:Cache.ContainsKey($Key)) {
                $stale = $script:Cache[$Key].Value
                $stale | Add-Member -NotePropertyName 'stale' -NotePropertyValue $true -Force
                return $stale
            }
            $fb = Read-StaticFeedFallback -FileName $FallbackFile
            if ($null -ne $fb) {
                $fb | Add-Member -NotePropertyName 'stale' -NotePropertyValue $true -Force
                $script:Cache[$Key] = @{
                    Timestamp = $now.AddSeconds(-[Math]::Max(0, $TtlSeconds - 60))
                    Value     = $fb
                }
                return $fb
            }
        }
        if ($null -ne $val -and $val.ok) {
            $script:Cache[$Key] = @{
                Timestamp = $now
                Value     = $val
            }
        }
        return $val
    } catch {
        if ($script:Cache.ContainsKey($Key)) {
            $stale = $script:Cache[$Key].Value
            $stale | Add-Member -NotePropertyName 'stale' -NotePropertyValue $true -Force
            $stale | Add-Member -NotePropertyName 'warning' -NotePropertyValue $_.Exception.Message -Force
            return $stale
        }
        if ($FallbackFile) {
            $fb = Read-StaticFeedFallback -FileName $FallbackFile
            if ($null -ne $fb) {
                $fb | Add-Member -NotePropertyName 'stale' -NotePropertyValue $true -Force
                $fb | Add-Member -NotePropertyName 'warning' -NotePropertyValue $_.Exception.Message -Force
                $script:Cache[$Key] = @{
                    Timestamp = $now.AddSeconds(-[Math]::Max(0, $TtlSeconds - 60))
                    Value     = $fb
                }
                return $fb
            }
        }
        throw
    }
}

function Invoke-WebText {
    param(
        [string]$Url,
        [int]$TimeoutSec = 15,
        [hashtable]$Headers = $null
    )
    $req = [System.Net.HttpWebRequest]::Create($Url)
    $req.Method = 'GET'
    $req.Timeout = $TimeoutSec * 1000
    $req.ReadWriteTimeout = $TimeoutSec * 1000
    $req.UserAgent = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) STATUS-Regional-Monitor/2.0'
    $req.Accept = 'application/json, application/geo+json, application/xml, text/xml, text/csv, text/plain, */*'
    if ($Headers) {
        foreach ($hk in $Headers.Keys) {
            if ($hk -eq 'Accept') { $req.Accept = $Headers[$hk] }
            elseif ($hk -eq 'User-Agent') { $req.UserAgent = $Headers[$hk] }
            else { $req.Headers[$hk] = $Headers[$hk] }
        }
    }
    $resp = $req.GetResponse()
    try {
        $stream = $resp.GetResponseStream()
        $reader = New-Object System.IO.StreamReader($stream, [Text.Encoding]::UTF8)
        return $reader.ReadToEnd()
    } finally {
        $resp.Close()
    }
}

function Invoke-WebJson {
    param(
        [string]$Url,
        [int]$TimeoutSec = 15,
        [hashtable]$Headers = $null
    )
    $txt = Invoke-WebText -Url $Url -TimeoutSec $TimeoutSec -Headers $Headers
    return ($txt | ConvertFrom-Json)
}

function Ensure-TwniSession {
    param([switch]$ForceRefresh)
    $ageMin = ([DateTime]::UtcNow - $script:TwniSessionTime).TotalMinutes
    if ($ForceRefresh -or $null -eq $script:TwniSession -or [string]::IsNullOrEmpty($script:TwniCsrf) -or $ageMin -gt 20) {
        $sess = New-Object Microsoft.PowerShell.Commands.WebRequestSession
        $page = Invoke-WebRequest -Uri 'https://www.trafficwatchni.com/twni/' -WebSession $sess -UseBasicParsing -TimeoutSec 15
        $csrf = [regex]::Match($page.Content, '<meta\s+name="_csrf"\s+content="([^"]+)"').Groups[1].Value
        $csrfHeader = [regex]::Match($page.Content, '<meta\s+name="_csrf_header"\s+content="([^"]+)"').Groups[1].Value
        if ([string]::IsNullOrEmpty($csrf)) {
            throw 'Unable to acquire TrafficWatchNI CSRF token'
        }
        if ([string]::IsNullOrEmpty($csrfHeader)) {
            $csrfHeader = 'X-CSRF-TOKEN'
        }
        $script:TwniSession = $sess
        $script:TwniCsrf = $csrf
        $script:TwniCsrfHeader = $csrfHeader
        $script:TwniSessionTime = [DateTime]::UtcNow
    }
}

function Get-TwniAllData {
    return Get-CachedValue -Key 'twni_all' -TtlSeconds 90 -FallbackFile 'twni.json' -Fetcher {
        $attempt = 0
        $resp = $null
        while ($attempt -lt 2) {
            $attempt++
            try {
                Ensure-TwniSession -ForceRefresh:($attempt -gt 1)
                $headers = @{
                    $script:TwniCsrfHeader = $script:TwniCsrf
                    'X-Requested-With'     = 'XMLHttpRequest'
                }
                $resp = Invoke-RestMethod -Uri 'https://www.trafficwatchni.com/twni/map/mapData' `
                    -Method Post `
                    -WebSession $script:TwniSession `
                    -Headers $headers `
                    -Body @{ selectedTypes = 'CCTV_CAMERAS,INCIDENTS,ROAD_WORKS,EVENTS,JOURNEY_TIMES,CURRENT_SPEEDS,MESSAGE_SIGNS,WEATHER' } `
                    -TimeoutSec 20
                break
            } catch {
                if ($attempt -ge 2) { throw }
                $script:TwniSession = $null
            }
        }

        $md = $resp.mapData

        $cameras = New-List
        foreach ($c in @($md.CCTV_CAMERAS)) {
            if ($null -eq $c.latitude -or $null -eq $c.longitude) { continue }
            $lat = [double]$c.latitude
            $lon = [double]$c.longitude
            if (-not (Test-InNorthernIreland -Lat $lat -Lon $lon)) { continue }
            $dist = Get-DistanceMiles -Lat1 $script:CenterLat -Lon1 $script:CenterLon -Lat2 $lat -Lon2 $lon
            $cameras.Add([PSCustomObject]@{
                id            = [string]$c.id
                lat           = $lat
                lon           = $lon
                name          = [string]$c.summary
                distanceMiles = $dist
            })
        }

        $roadworks = New-List
        foreach ($r in @($md.ROAD_WORKS)) {
            if ($null -eq $r.latitude -or $null -eq $r.longitude) { continue }
            $lat = [double]$r.latitude
            $lon = [double]$r.longitude
            if (-not (Test-InNorthernIreland -Lat $lat -Lon $lon)) { continue }
            $dist = Get-DistanceMiles -Lat1 $script:CenterLat -Lon1 $script:CenterLon -Lat2 $lat -Lon2 $lon
            $det = $r.details
            $roadworks.Add([PSCustomObject]@{
                id               = [string]$r.id
                lat              = $lat
                lon              = $lon
                summary          = [string]$r.summary
                lastUpdated      = [string]$r.lastUpdated
                severity         = if ($det) { [string]$det.severity } else { 'Unknown' }
                delays           = if ($det) { [string]$det.delays } else { '' }
                location         = if ($det) { [string]$det.location } else { '' }
                locationSummary  = if ($det) { [string]$det.locationSummary } else { '' }
                start            = if ($det) { [string]$det.start } else { '' }
                end              = if ($det) { [string]$det.end } else { '' }
                workCarriedOutBy = if ($det) { [string]$det.workCarriedOutBy } else { '' }
                distanceMiles    = $dist
            })
        }

        $incidents = New-List
        foreach ($i in @($md.INCIDENTS)) {
            if ($null -eq $i.latitude -or $null -eq $i.longitude) { continue }
            $lat = [double]$i.latitude
            $lon = [double]$i.longitude
            if (-not (Test-InNorthernIreland -Lat $lat -Lon $lon)) { continue }
            $dist = Get-DistanceMiles -Lat1 $script:CenterLat -Lon1 $script:CenterLon -Lat2 $lat -Lon2 $lon
            $incidents.Add([PSCustomObject]@{
                id            = [string]$i.id
                lat           = $lat
                lon           = $lon
                summary       = [string]$i.summary
                lastUpdated   = [string]$i.lastUpdated
                details       = $i.details
                distanceMiles = $dist
            })
        }

        $events = New-List
        foreach ($e in @($md.EVENTS)) {
            if ($null -eq $e.latitude -or $null -eq $e.longitude) { continue }
            $lat = [double]$e.latitude
            $lon = [double]$e.longitude
            if (-not (Test-InNorthernIreland -Lat $lat -Lon $lon)) { continue }
            $dist = Get-DistanceMiles -Lat1 $script:CenterLat -Lon1 $script:CenterLon -Lat2 $lat -Lon2 $lon
            $events.Add([PSCustomObject]@{
                id            = [string]$e.id
                lat           = $lat
                lon           = $lon
                summary       = [string]$e.summary
                lastUpdated   = [string]$e.lastUpdated
                details       = $e.details
                distanceMiles = $dist
            })
        }

        $journeyTimes = New-List
        foreach ($j in @($md.JOURNEY_TIMES)) {
            if ($null -eq $j.latitude -or $null -eq $j.longitude) { continue }
            $lat = [double]$j.latitude
            $lon = [double]$j.longitude
            if (-not (Test-InNorthernIreland -Lat $lat -Lon $lon)) { continue }
            $dist = Get-DistanceMiles -Lat1 $script:CenterLat -Lon1 $script:CenterLon -Lat2 $lat -Lon2 $lon
            $det = $j.details
            $journeyTimes.Add([PSCustomObject]@{
                lat           = $lat
                lon           = $lon
                summary       = [string]$j.summary
                lastUpdated   = [string]$j.lastUpdated
                timeMins      = if ($det) { [string]$det.timeMins } else { '' }
                from          = if ($det) { [string]$det.from } else { '' }
                to            = if ($det) { [string]$det.to } else { '' }
                distanceMiles = $dist
            })
        }

        $currentSpeeds = New-List
        foreach ($s in @($md.CURRENT_SPEEDS)) {
            if ($null -eq $s.latitude -or $null -eq $s.longitude) { continue }
            $lat = [double]$s.latitude
            $lon = [double]$s.longitude
            if (-not (Test-InNorthernIreland -Lat $lat -Lon $lon)) { continue }
            $dist = Get-DistanceMiles -Lat1 $script:CenterLat -Lon1 $script:CenterLon -Lat2 $lat -Lon2 $lon
            $currentSpeeds.Add([PSCustomObject]@{
                lat           = $lat
                lon           = $lon
                summary       = [string]$s.summary
                lastUpdated   = [string]$s.lastUpdated
                details       = $s.details
                distanceMiles = $dist
            })
        }

        $activeSigns = New-List
        $totalSignsInRadius = 0
        foreach ($m in @($md.MESSAGE_SIGNS)) {
            if ($null -eq $m.latitude -or $null -eq $m.longitude) { continue }
            $lat = [double]$m.latitude
            $lon = [double]$m.longitude
            if (-not (Test-InNorthernIreland -Lat $lat -Lon $lon)) { continue }
            $dist = Get-DistanceMiles -Lat1 $script:CenterLat -Lon1 $script:CenterLon -Lat2 $lat -Lon2 $lon
            $totalSignsInRadius++
            $msgText = if ($m.details -and $m.details.message) { ([string]$m.details.message).Trim() } else { '' }
            $isActive = ($msgText -ne '' -and $msgText -ne 'Sign not set')
            if ($isActive -or $activeSigns.Count -lt 60) {
                $activeSigns.Add([PSCustomObject]@{
                    lat           = $lat
                    lon           = $lon
                    summary       = [string]$m.summary
                    message       = if ($msgText) { $msgText } else { 'Sign not set' }
                    isActive      = $isActive
                    lastUpdated   = [string]$m.lastUpdated
                    distanceMiles = $dist
                })
            }
        }

        $weatherStations = New-List
        foreach ($w in @($md.WEATHER)) {
            if ($null -eq $w.latitude -or $null -eq $w.longitude) { continue }
            $lat = [double]$w.latitude
            $lon = [double]$w.longitude
            if (-not (Test-InNorthernIreland -Lat $lat -Lon $lon)) { continue }
            $dist = Get-DistanceMiles -Lat1 $script:CenterLat -Lon1 $script:CenterLon -Lat2 $lat -Lon2 $lon
            $locName = if ($w.details -and $w.details.LocationDescription) { [string]$w.details.LocationDescription } else { "Road Weather Station $($w.id)" }
            $weatherStations.Add([PSCustomObject]@{
                id            = [string]$w.id
                lat           = $lat
                lon           = $lon
                name          = $locName
                distanceMiles = $dist
            })
        }

        return [PSCustomObject]@{
            ok                 = $true
            source             = 'TrafficWatchNI (DfI Roads)'
            fetchedAt          = Get-UtcIsoNow
            totalSignsInRadius = $totalSignsInRadius
            cameras            = @($cameras.ToArray())
            roadworks          = @($roadworks.ToArray())
            incidents          = @($incidents.ToArray())
            events             = @($events.ToArray())
            journeyTimes       = @($journeyTimes.ToArray())
            currentSpeeds      = @($currentSpeeds.ToArray())
            messageSigns       = @($activeSigns.ToArray())
            weatherStations    = @($weatherStations.ToArray())
        }
    }
}

function Get-TwniCameraImage {
    param([string]$CameraId)
    if ([string]::IsNullOrWhiteSpace($CameraId) -or $CameraId -notmatch '^[0-9]+$') {
        throw 'Invalid camera id'
    }

    $now = [DateTime]::UtcNow
    $baseImg = $null
    if ($script:CameraImageCache.ContainsKey($CameraId)) {
        $entry = $script:CameraImageCache[$CameraId]
        if (($now - $entry.Timestamp).TotalMinutes -lt 30) {
            $baseImg = $entry.Url
        }
    }

    if ([string]::IsNullOrEmpty($baseImg)) {
        Ensure-TwniSession
        $popupUrl = "https://www.trafficwatchni.com/twni/cameras/cctvMapPopup?id=$CameraId"
        $resp = Invoke-WebRequest -Uri $popupUrl -WebSession $script:TwniSession -UseBasicParsing -TimeoutSec 12
        $m = [regex]::Match($resp.Content, '(https://cctv\.trafficwatchni\.com/[^"''\?\s<>]+\.jpg)')
        if ($m.Success) {
            $baseImg = $m.Groups[1].Value
        } else {
            $staticUrl = "https://www.trafficwatchni.com/twni/cameras/static?id=$CameraId"
            $resp2 = Invoke-WebRequest -Uri $staticUrl -WebSession $script:TwniSession -UseBasicParsing -TimeoutSec 12
            $m2 = [regex]::Match($resp2.Content, '(https://cctv\.trafficwatchni\.com/[^"''\?\s<>]+\.jpg)')
            if ($m2.Success) {
                $baseImg = $m2.Groups[1].Value
            }
        }
        if ([string]::IsNullOrEmpty($baseImg)) {
            throw "No JPEG image URL found for camera $CameraId"
        }
        $script:CameraImageCache[$CameraId] = @{
            Timestamp = $now
            Url       = $baseImg
        }
    }

    $ms = Get-UnixMs
    return [PSCustomObject]@{
        ok          = $true
        id          = $CameraId
        baseUrl     = $baseImg
        upstreamUrl = "$($baseImg)?cache=$ms"
        imageUrl    = "/api/twni/image?id=$CameraId&t=$ms"
        livePageUrl = "https://www.trafficwatchni.com/twni/cameras/static?id=$CameraId"
        fetchedAt   = Get-UtcIsoNow
    }
}

function Get-TwniCameraJpegBytes {
    param([string]$CameraId)
    $meta = Get-TwniCameraImage -CameraId $CameraId
    $req = [System.Net.HttpWebRequest]::Create($meta.upstreamUrl)
    $req.Method = 'GET'
    $req.Timeout = 12000
    $req.Referer = 'https://www.trafficwatchni.com/'
    $req.UserAgent = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) STATUS-Regional-Monitor/2.0'
    $resp = $req.GetResponse()
    try {
        $stream = $resp.GetResponseStream()
        $ms = New-Object System.IO.MemoryStream
        $stream.CopyTo($ms)
        return $ms.ToArray()
    } finally {
        $resp.Close()
    }
}

function Get-DccCamerasData {
    return Get-CachedValue -Key 'dcc_cameras' -TtlSeconds 86400 -Fetcher {
        $gj = Invoke-WebJson -Url 'https://data.smartdublin.ie/dataset/776b91ac-9822-454b-b9d8-16ae393981b3/resource/0286a017-8b00-43bd-a092-8116a1874070/download/dcc_trafficcctv_30112022.geojson' -TimeoutSec 20
        $items = New-List
        foreach ($f in @($gj.features)) {
            $p = $f.properties
            $lat = 0.0; $lon = 0.0
            if ($f.geometry -and $f.geometry.coordinates -and $f.geometry.coordinates.Count -ge 2) {
                $lon = [double]$f.geometry.coordinates[0]
                $lat = [double]$f.geometry.coordinates[1]
            } elseif ($p -and $null -ne $p.Latitude -and $null -ne $p.Longitude) {
                $lat = [double]$p.Latitude
                $lon = [double]$p.Longitude
            } else { continue }
            $dist = Get-DistanceMiles -Lat1 $script:CenterLat -Lon1 $script:CenterLon -Lat2 $lat -Lon2 $lon
            if ($dist -le $script:MaxRadiusMiles) {
                $items.Add([PSCustomObject]@{
                    id            = "dcc_$($p.ID)"
                    road          = ([string]$p.Road_1).Trim()
                    lat           = $lat
                    lon           = $lon
                    distanceMiles = $dist
                    source        = 'Dublin City Council Traffic CCTV'
                })
            }
        }
        return [PSCustomObject]@{
            ok        = $true
            source    = 'Dublin City Council CCTV Infrastructure'
            fetchedAt = Get-UtcIsoNow
            count     = $items.Count
            items     = @($items.ToArray())
        }
    }
}

function Get-BikesData {
    return Get-CachedValue -Key 'bikes' -TtlSeconds 60 -FallbackFile 'bikes.json' -Fetcher {
        $items = New-List

        try {
            $info = Invoke-WebJson -Url 'https://beryl-gbfs-production.web.app/v2_2/Belfast/station_information.json' -TimeoutSec 12
            $status = Invoke-WebJson -Url 'https://beryl-gbfs-production.web.app/v2_2/Belfast/station_status.json' -TimeoutSec 12
            $statusMap = @{}
            foreach ($s in @($status.data.stations)) {
                $statusMap[[string]$s.station_id] = $s
            }
            foreach ($st in @($info.data.stations)) {
                $sid = [string]$st.station_id
                $s = $statusMap[$sid]
                $cap = if ($st.capacity) { [int]$st.capacity } else { 0 }
                $bikesAvail = if ($s -and $null -ne $s.num_bikes_available) { [int]$s.num_bikes_available } else { 0 }
                $docksAvail = if ($s -and $null -ne $s.num_docks_available) { [int]$s.num_docks_available } else { [Math]::Max(0, $cap - $bikesAvail) }
                if ($cap -eq 0) { $cap = $bikesAvail + $docksAvail }
                $actPct = if ($cap -gt 0) { [Math]::Round(($docksAvail / [double]$cap) * 100.0, 0) } else { 0 }
                $lat = [double]$st.lat
                $lon = [double]$st.lon
                $dist = Get-DistanceMiles -Lat1 $script:CenterLat -Lon1 $script:CenterLon -Lat2 $lat -Lon2 $lon
                $items.Add([PSCustomObject]@{
                    id             = "belfast_$sid"
                    network        = 'Belfast Bikes'
                    name           = [string]$st.name
                    lat            = $lat
                    lon            = $lon
                    capacity       = $cap
                    bikesAvailable = $bikesAvail
                    docksAvailable = $docksAvail
                    activityPct    = $actPct
                    isRenting      = if ($s) { [bool]$s.is_renting } else { $true }
                    distanceMiles  = $dist
                })
            }
        } catch {
            Write-Host "Belfast Bikes warning: $($_.Exception.Message)" -ForegroundColor Yellow
        }

        return [PSCustomObject]@{
            ok        = ($items.Count -gt 0)
            source    = 'Belfast Bikes GBFS (Northern Ireland)'
            fetchedAt = Get-UtcIsoNow
            count     = $items.Count
            items     = @($items.ToArray())
        }
    }
}

function Get-TrainsData {
    return Get-CachedValue -Key 'trains' -TtlSeconds 30 -FallbackFile 'trains.json' -Fetcher {
        $xmlText = Invoke-WebText -Url 'https://api.irishrail.ie/realtime/realtime.asmx/getCurrentTrainsXML' -TimeoutSec 15
        [xml]$doc = $xmlText
        $items = New-List
        foreach ($t in @($doc.ArrayOfObjTrainPositions.objTrainPositions)) {
            if ([string]::IsNullOrWhiteSpace($t.TrainLatitude) -or [string]::IsNullOrWhiteSpace($t.TrainLongitude)) { continue }
            $lat = [double]$t.TrainLatitude
            $lon = [double]$t.TrainLongitude
            if ($lat -eq 0 -or $lon -eq 0) { continue }
            if (-not (Test-InNorthernIreland -Lat $lat -Lon $lon)) { continue }
            $dist = Get-DistanceMiles -Lat1 $script:CenterLat -Lon1 $script:CenterLon -Lat2 $lat -Lon2 $lon
            $items.Add([PSCustomObject]@{
                code          = [string]$t.TrainCode
                status        = [string]$t.TrainStatus
                lat           = $lat
                lon           = $lon
                direction     = [string]$t.Direction
                message       = ([string]$t.PublicMessage).Replace("`r`n", ' · ').Replace("`n", ' · ').Trim()
                date          = [string]$t.TrainDate
                distanceMiles = $dist
            })
        }
        return [PSCustomObject]@{
            ok        = $true
            source    = 'NI Cross-Border Rail Realtime XML'
            fetchedAt = Get-UtcIsoNow
            count     = $items.Count
            items     = @($items.ToArray())
        }
    }
}

function Get-AircraftData {
    return Get-CachedValue -Key 'aircraft' -TtlSeconds 15 -FallbackFile 'aircraft.json' -Fetcher {
        $items = New-List
        $feedSource = 'ADS-B Live Airspace (250nm around NI)'
        $adsbUrls = @(
            @{ name = 'adsb.lol Live (250nm)'; url = 'https://api.adsb.lol/v2/point/54.63/-6.65/250' },
            @{ name = 'adsb.fi Live (250nm)'; url = 'https://opendata.adsb.fi/api/v2/lat/54.63/lon/-6.65/dist/250' }
        )

        foreach ($src in $adsbUrls) {
            try {
                $res = Invoke-WebJson -Url $src.url -TimeoutSec 12
                $rawList = if ($null -ne $res.ac) { @($res.ac) } elseif ($null -ne $res.aircraft) { @($res.aircraft) } else { @() }
                if ($rawList.Count -gt 0) {
                    $feedSource = $src.name
                    foreach ($ac in $rawList) {
                        if ($null -eq $ac.lat -or $null -eq $ac.lon) { continue }
                        $acType = if ($ac.t) { ([string]$ac.t).Trim().ToUpperInvariant() } else { '' }
                        $cat = if ($ac.category) { ([string]$ac.category).Trim().ToUpperInvariant() } else { '' }
                        if ($acType -in @('TWR', 'GND', 'VEH') -or $cat -in @('C1', 'C2', 'C3')) { continue }
                        $altRaw = "$($ac.alt_baro)".Trim()
                        if ([string]::IsNullOrWhiteSpace($altRaw) -or $altRaw -eq 'ground') { continue }
                        $altParsed = 0.0
                        if (-not [double]::TryParse($altRaw, [System.Globalization.NumberStyles]::Any, [System.Globalization.CultureInfo]::InvariantCulture, [ref]$altParsed)) { continue }
                        if ($altParsed -le 0) { continue }

                        $lat = [double]$ac.lat
                        $lon = [double]$ac.lon
                        $reg = if ($ac.r) { ([string]$ac.r).Trim() } else { '' }
                        $hex = if ($ac.hex) { ([string]$ac.hex).Trim().ToUpperInvariant() } else { '' }
                        $flt = if ($ac.flight) { ([string]$ac.flight).Trim() } else { '' }
                        $callsign = if (-not [string]::IsNullOrWhiteSpace($flt)) { $flt } elseif (-not [string]::IsNullOrWhiteSpace($reg)) { $reg } else { $hex }
                        $gsVal = if ($null -ne $ac.gs) { [Math]::Round([double]$ac.gs, 0) } else { 0 }
                        $trkVal = if ($null -ne $ac.track) { [Math]::Round([double]$ac.track, 0) } else { 0 }
                        $vRate = if ($null -ne $ac.baro_rate) { [int]$ac.baro_rate } else { 0 }

                        $items.Add([PSCustomObject]@{
                            icao24        = $hex
                            callsign      = $callsign
                            registration  = $reg
                            aircraftType  = $acType
                            description   = if ($ac.desc) { [string]$ac.desc } else { '' }
                            originCountry = if (-not [string]::IsNullOrWhiteSpace($reg)) { $reg } else { 'ADS-B Live' }
                            lat           = $lat
                            lon           = $lon
                            altFeet       = [int][Math]::Round($altParsed, 0)
                            verticalFpm   = $vRate
                            onGround      = $false
                            speedKnots    = [int]$gsVal
                            heading       = [int]$trkVal
                            squawk        = if ($ac.squawk) { [string]$ac.squawk } else { '' }
                            distanceMiles = Get-DistanceMiles -Lat1 $script:CenterLat -Lon1 $script:CenterLon -Lat2 $lat -Lon2 $lon
                        })
                    }
                    if ($items.Count -gt 0) { break }
                }
            } catch {}
        }

        if ($items.Count -eq 0) {
            try {
                $osUrl = 'https://opensky-network.org/api/states/all?lamin=51.50&lomin=-11.00&lamax=57.50&lomax=-2.00'
                $data = Invoke-WebJson -Url $osUrl -TimeoutSec 15
                $feedSource = 'OpenSky Network ADS-B (250nm Fallback)'
                foreach ($s in @($data.states)) {
                    if ($null -eq $s -or $s.Count -lt 11) { continue }
                    if ($null -eq $s[5] -or $null -eq $s[6]) { continue }
                    if ([bool]$s[8]) { continue }
                    $lon = [double]$s[5]
                    $lat = [double]$s[6]
                    $altM = if ($null -ne $s[7]) { [double]$s[7] } else { 0.0 }
                    $altFt = [int][Math]::Round($altM * 3.28084, 0)
                    if ($altFt -le 0) { continue }
                    $velMs = if ($null -ne $s[9]) { [double]$s[9] } else { 0.0 }
                    $vMs = if ($s.Count -gt 11 -and $null -ne $s[11]) { [double]$s[11] } else { 0.0 }
                    $callsign = if ($s[1]) { ([string]$s[1]).Trim() } else { [string]$s[0] }
                    $items.Add([PSCustomObject]@{
                        icao24        = [string]$s[0]
                        callsign      = $callsign
                        registration  = ''
                        aircraftType  = ''
                        description   = ''
                        originCountry = [string]$s[2]
                        lat           = $lat
                        lon           = $lon
                        altFeet       = $altFt
                        verticalFpm   = [int][Math]::Round($vMs * 196.85, 0)
                        onGround      = $false
                        speedKnots    = [int][Math]::Round($velMs * 1.94384, 0)
                        heading       = if ($null -ne $s[10]) { [int][Math]::Round([double]$s[10], 0) } else { 0 }
                        squawk        = ''
                        distanceMiles = Get-DistanceMiles -Lat1 $script:CenterLat -Lon1 $script:CenterLon -Lat2 $lat -Lon2 $lon
                    })
                }
            } catch {}
        }

        return [PSCustomObject]@{
            ok        = $true
            source    = $feedSource
            fetchedAt = Get-UtcIsoNow
            count     = $items.Count
            items     = @($items.ToArray())
        }
    }
}

function Read-CheckinsList {
    try {
        if (-not (Test-Path $script:CheckinsFile)) { return @() }
        $raw = Get-Content -Path $script:CheckinsFile -Raw -Encoding UTF8
        if ([string]::IsNullOrWhiteSpace($raw)) { return @() }
        $parsed = $raw | ConvertFrom-Json
        if ($null -eq $parsed) { return @() }
        return @($parsed)
    } catch {
        return @()
    }
}

function Get-StaticCarparksBase {
    return Get-CachedValue -Key 'carparks_base' -TtlSeconds 3600 -FallbackFile 'carparks.json' -Fetcher {
        $items = New-List

        # 1. Official Lisburn & Castlereagh Car Parks CSV (OpenDataNI)
        try {
            $csvRaw = Invoke-WebText -Url 'https://admin.opendatani.gov.uk/dataset/e6967748-d541-4b4a-a761-678173d65841/resource/4bd2ec56-ebe3-4cd8-b4e0-00c63038fa2e/download/lisburn-car-park-dataset.csv' -TimeoutSec 8
            $cleanLines = New-List
            foreach ($line in ($csvRaw -split "`r?`n")) {
                $trimmed = $line.Trim()
                if ([string]::IsNullOrWhiteSpace($trimmed)) { continue }
                if ($trimmed.EndsWith(',')) { $trimmed = $trimmed.Substring(0, $trimmed.Length - 1) }
                $cleanLines.Add($trimmed)
            }
            $rows = ($cleanLines.ToArray() -join "`n") | ConvertFrom-Csv
            foreach ($r in @($rows)) {
                $lat = 0.0; $lon = 0.0
                if (-not [double]::TryParse([string]$r.Latitude, [ref]$lat)) { continue }
                if (-not [double]::TryParse([string]$r.Longitude, [ref]$lon)) { continue }
                $spaces = 0
                [void][int]::TryParse([string]$r.'Total Spaces', [ref]$spaces)
                $town = [string]$r.'Town/ City'
                $addr = [string]$r.Address
                $items.Add([PSCustomObject]@{
                    id            = "lccc_$($r.ID)"
                    name          = "$addr ($town)"
                    zone          = 'lisburn'
                    town          = $town
                    address       = $addr
                    lat           = $lat
                    lon           = $lon
                    totalSpaces   = $spaces
                    tariff        = [string]$r.'TARIFF PER HOUR'
                    openingHours  = [string]$r.'Opening Hours'
                    dataType      = 'official_static'
                    source        = 'OpenDataNI · Lisburn & Castlereagh Council'
                    distanceMiles = Get-DistanceMiles -Lat1 $script:CenterLat -Lon1 $script:CenterLon -Lat2 $lat -Lon2 $lon
                })
            }
        } catch {
            Write-Host "Lisburn car parks CSV warning: $($_.Exception.Message)" -ForegroundColor Yellow
        }

        # 2. Greater Belfast Park & Ride CSV (OpenDataNI)
        try {
            $prRaw = Invoke-WebText -Url 'https://admin.opendatani.gov.uk/dataset/19b3af85-fcbf-47c2-9ea8-8fee5edc7920/resource/e598b774-ce25-40ac-9b7f-72578028a09e/download/greater-belfast-area-park-and-ride-sites.csv' -TimeoutSec 8
            $prRows = $prRaw | ConvertFrom-Csv
            $prIdx = 0
            foreach ($r in @($prRows)) {
                $prIdx++
                $lat = 0.0; $lon = 0.0
                if (-not [double]::TryParse([string]$r.Latitude, [ref]$lat)) { continue }
                if (-not [double]::TryParse([string]$r.Longitude, [ref]$lon)) { continue }
                $spaces = 0
                [void][int]::TryParse([string]$r.'Number of spaces', [ref]$spaces)
                $name = [string]$r.'Park and Ride Site Name'
                $addr1 = [string]$r.'Address line 1'
                $postcode = [string]$r.Postcode
                $zone = if ($name -match 'Sprucefield|Lisburn|Moira') { 'lisburn' } else { 'belfast' }
                $items.Add([PSCustomObject]@{
                    id            = "pr_$prIdx"
                    name          = $name
                    zone          = $zone
                    town          = 'Greater Belfast'
                    address       = "$addr1, $postcode"
                    lat           = $lat
                    lon           = $lon
                    totalSpaces   = $spaces
                    tariff        = 'Park & Ride'
                    openingHours  = 'Daily'
                    dataType      = 'official_static'
                    source        = 'OpenDataNI · Greater Belfast Park & Ride'
                    distanceMiles = Get-DistanceMiles -Lat1 $script:CenterLat -Lon1 $script:CenterLon -Lat2 $lat -Lon2 $lon
                })
            }
        } catch {
            Write-Host "Park & Ride CSV warning: $($_.Exception.Message)" -ForegroundColor Yellow
        }

        # 3. Causeway Coast & Glens (CCGBC) Off-Street Car Parks GeoJSON
        try {
            $cc = Invoke-WebJson -Url 'https://services.arcgis.com/kNPftFdcdm7bfDuO/arcgis/rest/services/CCGBC_Off_Street_Car_Parking/FeatureServer/0/query?where=1%3D1&outFields=*&f=geojson' -TimeoutSec 8
            foreach ($f in @($cc.features)) {
                $p = $f.properties
                $lat = 0.0; $lon = 0.0
                if (-not [double]::TryParse([string]$p.Latitude, [ref]$lat)) { continue }
                if (-not [double]::TryParse([string]$p.Longitude, [ref]$lon)) { continue }
                $dist = Get-DistanceMiles -Lat1 $script:CenterLat -Lon1 $script:CenterLon -Lat2 $lat -Lon2 $lon
                if ($dist -gt $script:MaxRadiusMiles) { continue }
                $spaces = 0; [void][int]::TryParse([string]$p.Spaces, [ref]$spaces)
                $items.Add([PSCustomObject]@{
                    id            = "ccgbc_$($p.ObjectId)"
                    name          = "$($p.Name) ($($p.Location))"
                    zone          = 'regional'
                    town          = [string]$p.Location
                    address       = [string]$p.Location
                    lat           = $lat
                    lon           = $lon
                    totalSpaces   = $spaces
                    tariff        = if ($p.Type) { [string]$p.Type } else { 'Council Car Park' }
                    openingHours  = 'Daily'
                    dataType      = 'official_static'
                    source        = 'OpenDataNI · Causeway Coast & Glens'
                    distanceMiles = $dist
                })
            }
        } catch {
            Write-Host "CCGBC car parks warning: $($_.Exception.Message)" -ForegroundColor Yellow
        }

        # 4. Ards & North Down (ANDBC) Car Parks CSV
        try {
            $andRaw = Invoke-WebText -Url 'https://admin.opendatani.gov.uk/dataset/6afdefba-4264-49bd-9665-a3ec7d4a38ef/resource/88fd1593-a18f-41a2-853e-1ae1bd788285/download/car-park-information.csv' -TimeoutSec 8
            $andRows = $andRaw | ConvertFrom-Csv
            $andIdx = 0
            foreach ($r in @($andRows)) {
                $andIdx++
                $lat = 0.0; $lon = 0.0
                if (-not [double]::TryParse([string]$r.Latitude, [ref]$lat)) { continue }
                if (-not [double]::TryParse([string]$r.Longitude, [ref]$lon)) { continue }
                $dist = Get-DistanceMiles -Lat1 $script:CenterLat -Lon1 $script:CenterLon -Lat2 $lat -Lon2 $lon
                if ($dist -gt $script:MaxRadiusMiles) { continue }
                $spaces = 0; [void][int]::TryParse([string]$r.Spaces, [ref]$spaces)
                $items.Add([PSCustomObject]@{
                    id            = "andbc_$andIdx"
                    name          = "$($r.'Car Park Name / Location') ($($r.Town))"
                    zone          = 'regional'
                    town          = [string]$r.Town
                    address       = [string]$r.Town
                    lat           = $lat
                    lon           = $lon
                    totalSpaces   = $spaces
                    tariff        = [string]$r.'Parking charge'
                    openingHours  = 'Daily'
                    dataType      = 'official_static'
                    source        = 'OpenDataNI · Ards & North Down'
                    distanceMiles = $dist
                })
            }
        } catch {
            Write-Host "ANDBC car parks warning: $($_.Exception.Message)" -ForegroundColor Yellow
        }

        # 5. Antrim & Newtownabbey (ANBC) Car Parks CSV (strip "Lat " / "Lon ")
        try {
            $anRaw = Invoke-WebText -Url 'https://admin.opendatani.gov.uk/dataset/7bf20465-6858-4dbb-951f-6cfc8507f77c/resource/6b93fe65-bdad-4bc7-8c77-a9004bd79607/download/anbccarparking.csv' -TimeoutSec 8
            $anRows = $anRaw | ConvertFrom-Csv
            $anIdx = 0
            foreach ($r in @($anRows)) {
                $anIdx++
                $latStr = ([string]$r.Latitude) -replace '[^0-9\.\-]', ''
                $lonStr = ([string]$r.Longitude) -replace '[^0-9\.\-]', ''
                $lat = 0.0; $lon = 0.0
                if (-not [double]::TryParse($latStr, [ref]$lat)) { continue }
                if (-not [double]::TryParse($lonStr, [ref]$lon)) { continue }
                $dist = Get-DistanceMiles -Lat1 $script:CenterLat -Lon1 $script:CenterLon -Lat2 $lat -Lon2 $lon
                if ($dist -gt $script:MaxRadiusMiles) { continue }
                $spaces = 0; [void][int]::TryParse([string]$r.Spaces, [ref]$spaces)
                $items.Add([PSCustomObject]@{
                    id            = "anbc_$anIdx"
                    name          = "$($r.'Car Park Name / Location') ($($r.Town))"
                    zone          = 'regional'
                    town          = [string]$r.Town
                    address       = "$($r.Town) $($r.Postcode)"
                    lat           = $lat
                    lon           = $lon
                    totalSpaces   = $spaces
                    tariff        = [string]$r.'Parking charge'
                    openingHours  = 'Daily'
                    dataType      = 'official_static'
                    source        = 'OpenDataNI · Antrim & Newtownabbey'
                    distanceMiles = $dist
                })
            }
        } catch {
            Write-Host "ANBC car parks warning: $($_.Exception.Message)" -ForegroundColor Yellow
        }

        # 6. Mid Ulster Council Car Parks CSV
        try {
            $muRaw = Invoke-WebText -Url 'https://admin.opendatani.gov.uk/dataset/e70eba74-febe-45fd-a14e-844904d25fe4/resource/e3c3a532-c2d2-492c-91f8-61cdf553eea1/download/midulstercarparksopendata1.csv' -TimeoutSec 8
            $muRows = $muRaw | ConvertFrom-Csv
            $muIdx = 0
            foreach ($r in @($muRows)) {
                $muIdx++
                $lat = 0.0; $lon = 0.0
                if (-not [double]::TryParse([string]$r.Latitude, [ref]$lat)) { continue }
                if (-not [double]::TryParse([string]$r.Longitude, [ref]$lon)) { continue }
                $dist = Get-DistanceMiles -Lat1 $script:CenterLat -Lon1 $script:CenterLon -Lat2 $lat -Lon2 $lon
                if ($dist -gt $script:MaxRadiusMiles) { continue }
                $cs = 0; $fs = 0
                [void][int]::TryParse([string]$r.Charged_Spaces, [ref]$cs)
                [void][int]::TryParse([string]$r.Free_Space, [ref]$fs)
                $items.Add([PSCustomObject]@{
                    id            = "mu_$muIdx"
                    name          = "$($r.Name) ($($r.Location))"
                    zone          = 'regional'
                    town          = [string]$r.Location
                    address       = [string]$r.Location
                    lat           = $lat
                    lon           = $lon
                    totalSpaces   = ($cs + $fs)
                    tariff        = if ($cs -gt 0) { 'Paid / Mixed' } else { 'Free' }
                    openingHours  = [string]$r.Open_hrs
                    dataType      = 'official_static'
                    source        = 'OpenDataNI · Mid Ulster Council'
                    distanceMiles = $dist
                })
            }
        } catch {
            Write-Host "Mid Ulster car parks warning: $($_.Exception.Message)" -ForegroundColor Yellow
        }

        # 7. Verified Local Key Sites across Subway (1 Glenavy Rd Moira), Maghaberry, Lisburn & Belfast
        $curated = @(
            @{ id='subway_spar_moira'; name='SPAR / Subway / BP Forecourt (1 Glenavy Rd)'; zone='subway'; town='Moira'; address='1 Glenavy Road, Moira, BT67 0LT'; lat=54.4950; lon=-6.2093; totalSpaces=28; tariff='Customer Forecourt (Free)'; openingHours='24 Hours / Store Hours'; dataType='verified_poi'; source='Target Location · 1 Glenavy Rd, Moira' },
            @{ id='moira_station_pr'; name='Moira Train Station Park & Ride'; zone='subway'; town='Moira'; address='Station Road, Moira, BT67 0LT'; lat=54.4934; lon=-6.2153; totalSpaces=110; tariff='Free Rail P&R'; openingHours='24 Hours'; dataType='verified_poi'; source='Local Transport Hub' },
            @{ id='moira_demesne'; name='Moira Demesne Car Park'; zone='subway'; town='Moira'; address='Main Street, Moira'; lat=54.4849; lon=-6.2313; totalSpaces=75; tariff='Free'; openingHours='Dawn - Dusk'; dataType='verified_poi'; source='LCCC Local Amenity' },
            @{ id='moira_main_st'; name='Moira Main Street Car Park'; zone='subway'; town='Moira'; address='Backwood Road / Main St, Moira'; lat=54.4809; lon=-6.2212; totalSpaces=48; tariff='Free'; openingHours='24 Hours'; dataType='verified_poi'; source='Local Town Car Park' },
            @{ id='maghaberry_eurospar'; name='Maghaberry Village / Eurospar Forecourt'; zone='maghaberry'; town='Maghaberry'; address='23 Maghaberry Road, Maghaberry, BT67 0JF'; lat=54.5060; lon=-6.1858; totalSpaces=30; tariff='Customer Parking (Free)'; openingHours='07:00 - 22:00'; dataType='verified_poi'; source='Maghaberry Local Shop' },
            @{ id='maghaberry_community'; name='Maghaberry Community Centre Car Park'; zone='maghaberry'; town='Maghaberry'; address='Wellington Park Crescent, Maghaberry, BT67 0JF'; lat=54.5083; lon=-6.1826; totalSpaces=45; tariff='Free'; openingHours='Daily'; dataType='verified_poi'; source='Maghaberry Community Hub' },
            @{ id='maghaberry_school'; name='Maghaberry Primary School / Village Layby'; zone='maghaberry'; town='Maghaberry'; address='17A Maghaberry Road, Maghaberry, BT67 0JE'; lat=54.5030; lon=-6.1930; totalSpaces=40; tariff='School / Village Layby'; openingHours='School / Community Hours'; dataType='verified_poi'; source='Maghaberry Primary School' },
            @{ id='lisburn_sprucefield'; name='Sprucefield Retail Park'; zone='lisburn'; town='Lisburn'; address='Sprucefield, Hillsborough Rd, Lisburn'; lat=54.4963; lon=-6.0598; totalSpaces=2200; tariff='Free Retail Parking'; openingHours='Store Hours'; dataType='verified_poi'; source='Major Retail Hub' },
            @{ id='lisburn_bow_street'; name='Bow Street Mall Multi-Storey'; zone='lisburn'; town='Lisburn'; address='Bow Street, Lisburn, BT28 1AW'; lat=54.5117; lon=-6.0468; totalSpaces=1000; tariff='Paid Multi-Storey'; openingHours='Mon-Sun'; dataType='verified_poi'; source='Lisburn Shopping Centre' },
            @{ id='lisburn_leisureplex'; name='Lagan Valley LeisurePlex'; zone='lisburn'; town='Lisburn'; address='18 Lisburn Leisure Park, Lisburn'; lat=54.5067; lon=-6.0385; totalSpaces=400; tariff='Free'; openingHours='06:30 - 22:00'; dataType='verified_poi'; source='LCCC Leisure Facility' },
            @{ id='belfast_victoria_sq'; name='Victoria Square Multi-Storey'; zone='belfast'; town='Belfast'; address='1 Victoria Square, Belfast, BT1 4QG'; lat=54.5985; lon=-5.9254; totalSpaces=1000; tariff='Paid Multi-Storey'; openingHours='24 Hours'; dataType='verified_poi'; source='Belfast City Centre' },
            @{ id='belfast_castlecourt'; name='CastleCourt Shopping Centre Car Park'; zone='belfast'; town='Belfast'; address='Royal Avenue, Belfast, BT1 1DD'; lat=54.6015; lon=-5.9331; totalSpaces=1600; tariff='Paid Multi-Storey'; openingHours='07:00 - 23:00'; dataType='verified_poi'; source='Belfast City Centre' },
            @{ id='belfast_st_annes'; name='Q-Park St Annes Square'; zone='belfast'; town='Belfast'; address='Edward Street, Belfast, BT1 2LR'; lat=54.6025; lon=-5.9278; totalSpaces=1100; tariff='Paid Multi-Storey'; openingHours='24 Hours'; dataType='verified_poi'; source='Cathedral Quarter' },
            @{ id='belfast_grosvenor'; name='Value Car Parks Grosvenor Road'; zone='belfast'; town='Belfast'; address='Grosvenor Road, Belfast'; lat=54.5955; lon=-5.9390; totalSpaces=320; tariff='Paid Surface'; openingHours='24 Hours'; dataType='verified_poi'; source='Belfast City Centre' },
            @{ id='belfast_titanic'; name='Titanic Quarter Multi-Storey'; zone='belfast'; town='Belfast'; address='Queens Road, Belfast, BT3 9DT'; lat=54.6080; lon=-5.9096; totalSpaces=520; tariff='Paid'; openingHours='24 Hours'; dataType='verified_poi'; source='Titanic Quarter' }
        )

        foreach ($c in $curated) {
            $items.Add([PSCustomObject]@{
                id            = $c.id
                name          = $c.name
                zone          = $c.zone
                town          = $c.town
                address       = $c.address
                lat           = [double]$c.lat
                lon           = [double]$c.lon
                totalSpaces   = [int]$c.totalSpaces
                tariff        = $c.tariff
                openingHours  = $c.openingHours
                dataType      = $c.dataType
                source        = $c.source
                distanceMiles = Get-DistanceMiles -Lat1 $script:CenterLat -Lon1 $script:CenterLon -Lat2 $c.lat -Lon2 $c.lon
            })
        }

        return [PSCustomObject]@{
            ok        = ($items.Count -gt $curated.Count)
            source    = 'OpenDataNI (6 Council Registries) & Local POIs'
            fetchedAt = Get-UtcIsoNow
            count     = $items.Count
            items     = @($items.ToArray())
        }
    }
}

function Get-CarparksData {
    $base = Get-StaticCarparksBase
    $checkins = @(Read-CheckinsList)
    $latestByLoc = @{}
    foreach ($ci in $checkins) {
        $lid = [string]$ci.locationId
        if (-not [string]::IsNullOrEmpty($lid) -and -not $latestByLoc.ContainsKey($lid)) {
            $latestByLoc[$lid] = $ci
        }
    }

    $merged = New-List
    foreach ($cp in @($base.items)) {
        $latest = if ($latestByLoc.ContainsKey($cp.id)) { $latestByLoc[$cp.id] } else { $null }
        $merged.Add([PSCustomObject]@{
            id            = $cp.id
            name          = $cp.name
            zone          = $cp.zone
            town          = $cp.town
            address       = $cp.address
            lat           = $cp.lat
            lon           = $cp.lon
            totalSpaces   = $cp.totalSpaces
            tariff        = $cp.tariff
            openingHours  = $cp.openingHours
            dataType      = $cp.dataType
            source        = $cp.source
            distanceMiles = $cp.distanceMiles
            latestCheckin = $latest
        })
    }

    return [PSCustomObject]@{
        ok        = $true
        source    = $base.source
        fetchedAt = Get-UtcIsoNow
        count     = $merged.Count
        items     = @($merged.ToArray())
    }
}

function Get-TiiCountersData {
    return Get-CachedValue -Key 'tii_counters' -TtlSeconds 3600 -Fetcher {
        $gj = Invoke-WebJson -Url 'https://data.tii.ie/Datasets/TrafficCounters/tmu-traffic-counters.geojson' -TimeoutSec 20
        $items = New-List
        foreach ($f in @($gj.features)) {
            $coords = $f.geometry.coordinates
            if (-not $coords -or $coords.Count -lt 2) { continue }
            $lon = [double]$coords[0]
            $lat = [double]$coords[1]
            $dist = Get-DistanceMiles -Lat1 $script:CenterLat -Lon1 $script:CenterLon -Lat2 $lat -Lon2 $lon
            if ($dist -le $script:MaxRadiusMiles) {
                $p = $f.properties
                $items.Add([PSCustomObject]@{
                    id            = [string]$p.field_2
                    name          = [string]$p.field_3
                    road          = [string]$p.field_1
                    authority     = [string]$p.field_4
                    lat           = $lat
                    lon           = $lon
                    distanceMiles = $dist
                })
            }
        }
        return [PSCustomObject]@{
            ok        = $true
            source    = 'Transport Infrastructure Ireland (TII TMU)'
            fetchedAt = Get-UtcIsoNow
            count     = $items.Count
            items     = @($items.ToArray())
        }
    }
}

function Get-WeatherData {
    return Get-CachedValue -Key 'weather' -TtlSeconds 300 -FallbackFile 'weather.json' -Fetcher {
        $zoneKeys = @('lisburn', 'maghaberry', 'belfast', 'subway')
        $zones = @{}
        try {
            $omUrl = 'https://api.open-meteo.com/v1/forecast?latitude=54.5162,54.5060,54.5973,54.4950&longitude=-6.0580,-6.1865,-5.9301,-6.2093&current=temperature_2m,wind_speed_10m,weather_code,cloud_cover'
            $om = @(Invoke-WebJson -Url $omUrl -TimeoutSec 12)
            for ($i = 0; $i -lt $zoneKeys.Count; $i++) {
                if ($i -lt $om.Count -and $om[$i].current) {
                    $c = $om[$i].current
                    $zones[$zoneKeys[$i]] = [PSCustomObject]@{
                        temperatureC = $c.temperature_2m
                        windKmh      = $c.wind_speed_10m
                        weatherCode  = $c.weather_code
                        cloudCover   = $c.cloud_cover
                        time         = $c.time
                    }
                }
            }
        } catch {
            Write-Host "Open-Meteo weather warning: $($_.Exception.Message)" -ForegroundColor Yellow
        }

        $rvHost = 'https://tilecache.rainviewer.com'
        $latestRadarPath = $null
        $latestRadarTime = $null
        $latestSatPath = $null
        $latestSatTime = $null
        try {
            $rv = Invoke-WebJson -Url 'https://api.rainviewer.com/public/weather-maps.json' -TimeoutSec 12
            if ($rv.host) { $rvHost = [string]$rv.host }
            if ($rv.radar -and $rv.radar.past -and $rv.radar.past.Count -gt 0) {
                $lastR = $rv.radar.past[$rv.radar.past.Count - 1]
                $latestRadarPath = [string]$lastR.path
                $latestRadarTime = $lastR.time
            }
            if ($rv.satellite -and $rv.satellite.infrared -and $rv.satellite.infrared.Count -gt 0) {
                $lastS = $rv.satellite.infrared[$rv.satellite.infrared.Count - 1]
                $latestSatPath = [string]$lastS.path
                $latestSatTime = $lastS.time
            }
        } catch {
            Write-Host "RainViewer warning: $($_.Exception.Message)" -ForegroundColor Yellow
        }

        return [PSCustomObject]@{
            ok         = $true
            source     = 'Open-Meteo & RainViewer Live Weather/Satellite'
            fetchedAt  = Get-UtcIsoNow
            zones      = $zones
            rainviewer = [PSCustomObject]@{
                host      = $rvHost
                radarPath = $latestRadarPath
                radarTime = $latestRadarTime
                satPath   = $latestSatPath
                satTime   = $latestSatTime
            }
        }
    }
}

# === NEW ANALYTICS & LIVE REGIONAL FEEDS ===

function Get-MarketsData {
    return Get-CachedValue -Key 'markets' -TtlSeconds 900 -FallbackFile 'markets.json' -Fetcher {
        $tickers = @(
            @{ symbol='TSCO.L'; name='Tesco'; sector='Supermarkets & Fuel'; localPresence='Lisburn (Bentrim Rd), Belfast, Craigavon, Banbridge'; lat=54.5142; lon=-6.0402 },
            @{ symbol='SBRY.L'; name="Sainsbury's"; sector='Supermarkets & Fuel'; localPresence='Sprucefield Lisburn, Belfast, Craigavon, Dungannon'; lat=54.4963; lon=-6.0598 },
            @{ symbol='MKS.L';  name='Marks & Spencer'; sector='Food & Retail'; localPresence='Sprucefield Lisburn, Donegall Pl Belfast, Foyleside Derry'; lat=54.4958; lon=-6.0604 },
            @{ symbol='NXT.L';  name='Next'; sector='Fashion & Home Retail'; localPresence='Sprucefield, Bow St Mall Lisburn, Victoria Sq Belfast'; lat=54.4960; lon=-6.0592 },
            @{ symbol='GRG.L';  name='Greggs'; sector='Food-to-Go & Forecourts'; localPresence='Lisburn, Belfast, NI Service Stations'; lat=54.5117; lon=-6.0468 },
            @{ symbol='BME.L';  name='B&M Retail'; sector='Discount Retail'; localPresence='Lisburn, Belfast, Lurgan, Portadown'; lat=54.5150; lon=-6.0450 },
            @{ symbol='JD.L';   name='JD Sports'; sector='Apparel Retail'; localPresence='Bow St Mall Lisburn, Victoria Sq Belfast, Derry'; lat=54.5985; lon=-5.9254 },
            @{ symbol='CURY.L'; name='Currys'; sector='Consumer Electronics'; localPresence='Sprucefield Lisburn, Boucher Rd Belfast, Newry'; lat=54.5765; lon=-5.9636 },
            @{ symbol='BP.L';   name='BP Forecourts'; sector='Fuel & Forecourt Convenience'; localPresence='1 Glenavy Rd Moira (SPAR/Subway/BP) & NI network'; lat=54.4948; lon=-6.2089 },
            @{ symbol='DNLM.L'; name='Dunelm'; sector='Homewares Retail'; localPresence='Boucher Road Belfast & regional parks'; lat=54.5742; lon=-5.9675 },
            @{ symbol='RYA.IR'; name='Ryanair'; sector='Regional Aviation'; localPresence='Belfast International Airport & Derry Airport'; lat=54.6575; lon=-6.2158 },
            @{ symbol='EZJ.L';  name='easyJet'; sector='Regional Aviation'; localPresence='Belfast International & Belfast City Airports'; lat=54.6575; lon=-6.2158 }
        )

        $items = New-List
        $overCount = 0; $underCount = 0; $parCount = 0
        $sum1y = 0.0; $sum12m = 0.0; $validSummaryCount = 0

        foreach ($tk in $tickers) {
            try {
                $url = "https://query1.finance.yahoo.com/v8/finance/chart/$($tk.symbol)?range=2y&interval=1mo"
                $data = Invoke-WebJson -Url $url -TimeoutSec 6
                $res = $data.chart.result[0]
                $meta = $res.meta
                $timestamps = @($res.timestamp)
                $closesRaw = @($res.indicators.quote[0].close)

                $pts = New-List
                for ($i = 0; $i -lt $closesRaw.Count; $i++) {
                    if ($null -ne $closesRaw[$i] -and $i -lt $timestamps.Count) {
                        $dt = [DateTimeOffset]::FromUnixTimeSeconds([long]$timestamps[$i]).UtcDateTime.ToString('yyyy-MM')
                        $pts.Add([PSCustomObject]@{
                            date  = $dt
                            close = [Math]::Round([double]$closesRaw[$i], 2)
                        })
                    }
                }
                if ($pts.Count -lt 3) { continue }

                $cur = [double]$meta.regularMarketPrice
                if ($cur -le 0) { $cur = $pts[$pts.Count - 1].close }

                $n = $pts.Count
                $p1m = $pts[[Math]::Max(0, $n - 2)].close
                $p3m = $pts[[Math]::Max(0, $n - 4)].close
                $p6m = $pts[[Math]::Max(0, $n - 7)].close
                $p1y = $pts[[Math]::Max(0, $n - 13)].close

                $sliceStart = [Math]::Max(0, $n - 12)
                $sumAvg = 0.0; $cntAvg = 0
                for ($j = $sliceStart; $j -lt $n; $j++) {
                    $sumAvg += $pts[$j].close
                    $cntAvg++
                }
                $avg12m = if ($cntAvg -gt 0) { $sumAvg / $cntAvg } else { $cur }

                $chg1m = if ($p1m -gt 0) { [Math]::Round((($cur - $p1m) / $p1m) * 100.0, 2) } else { 0 }
                $chg3m = if ($p3m -gt 0) { [Math]::Round((($cur - $p3m) / $p3m) * 100.0, 2) } else { 0 }
                $chg6m = if ($p6m -gt 0) { [Math]::Round((($cur - $p6m) / $p6m) * 100.0, 2) } else { 0 }
                $chg1y = if ($p1y -gt 0) { [Math]::Round((($cur - $p1y) / $p1y) * 100.0, 2) } else { 0 }
                $vs12m = if ($avg12m -gt 0) { [Math]::Round((($cur - $avg12m) / $avg12m) * 100.0, 2) } else { 0 }

                $status = 'ON PAR'
                if ($vs12m -ge 5.0) { $status = 'OVERPERFORMING'; $overCount++ }
                elseif ($vs12m -le -5.0) { $status = 'UNDERPERFORMING'; $underCount++ }
                else { $parCount++ }

                $sum1y += $chg1y
                $sum12m += $vs12m
                $validSummaryCount++

                $histStart = [Math]::Max(0, $n - 15)
                $hist = New-List
                for ($k = $histStart; $k -lt $n; $k++) { $hist.Add($pts[$k]) }

                $items.Add([PSCustomObject]@{
                    symbol            = $tk.symbol
                    name              = $tk.name
                    sector            = $tk.sector
                    localPresence     = $tk.localPresence
                    lat               = $tk.lat
                    lon               = $tk.lon
                    currency          = [string]$meta.currency
                    currentPrice      = [Math]::Round($cur, 2)
                    avg12m            = [Math]::Round($avg12m, 2)
                    change1mPct       = $chg1m
                    change3mPct       = $chg3m
                    change6mPct       = $chg6m
                    change1yPct       = $chg1y
                    vs12mAvgPct       = $vs12m
                    performanceStatus = $status
                    history           = @($hist.ToArray())
                })
            } catch {
                Write-Host "Markets warning ($($tk.symbol)): $($_.Exception.Message)" -ForegroundColor Yellow
            }
        }

        return [PSCustomObject]@{
            ok        = ($items.Count -gt 0)
            source    = 'Yahoo Finance 2Y Monthly Market Benchmarks (NI/ROI Companies)'
            fetchedAt = Get-UtcIsoNow
            count     = $items.Count
            summary   = [PSCustomObject]@{
                overperforming  = $overCount
                underperforming = $underCount
                onPar           = $parCount
                avg1yPct        = if ($validSummaryCount -gt 0) { [Math]::Round($sum1y / $validSummaryCount, 2) } else { 0 }
                avgVs12mPct     = if ($validSummaryCount -gt 0) { [Math]::Round($sum12m / $validSummaryCount, 2) } else { 0 }
            }
            items     = @($items.ToArray())
        }
    }
}

function Get-FuelData {
    return Get-CachedValue -Key 'fuel' -TtlSeconds 900 -FallbackFile 'fuel.json' -Fetcher {
        $sources = @(
            @{ name='Asda';  url='https://storelocator.asda.com/fuel_prices_data.json' },
            @{ name='Tesco'; url='https://www.tesco.com/fuel_prices/fuel_prices_data.json' },
            @{ name='Esso';  url='https://fuelprices.esso.co.uk/latestdata.json' }
        )
        $items = New-List
        $sumE10 = 0.0; $cntE10 = 0; $minE10 = 9999.0; $maxE10 = 0.0; $cheapE10 = $null
        $sumB7 = 0.0;  $cntB7 = 0;  $minB7 = 9999.0;  $maxB7 = 0.0;  $cheapB7 = $null
        $brandStats = @{}

        foreach ($src in $sources) {
            try {
                $f = Invoke-WebJson -Url $src.url -TimeoutSec 12
                foreach ($st in @($f.stations)) {
                    if (-not $st.location) { continue }
                    $lat = 0.0; $lon = 0.0
                    if (-not [double]::TryParse([string]$st.location.latitude, [ref]$lat)) { continue }
                    if (-not [double]::TryParse([string]$st.location.longitude, [ref]$lon)) { continue }
                    if (-not (Test-InNorthernIreland -Lat $lat -Lon $lon)) { continue }
                    $dist = Get-DistanceMiles -Lat1 $script:CenterLat -Lon1 $script:CenterLon -Lat2 $lat -Lon2 $lon

                    $e10 = if ($st.prices -and $null -ne $st.prices.E10) { [Math]::Round([double]$st.prices.E10, 1) } else { $null }
                    $b7  = if ($st.prices -and $null -ne $st.prices.B7)  { [Math]::Round([double]$st.prices.B7, 1) }  else { $null }
                    $e5  = if ($st.prices -and $null -ne $st.prices.E5)  { [Math]::Round([double]$st.prices.E5, 1) }  else { $null }
                    $brand = if ($st.brand) { [string]$st.brand } else { $src.name }

                    $obj = [PSCustomObject]@{
                        id            = [string]$st.site_id
                        brand         = $brand
                        address       = [string]$st.address
                        postcode      = [string]$st.postcode
                        lat           = $lat
                        lon           = $lon
                        e10           = $e10
                        b7            = $b7
                        e5            = $e5
                        distanceMiles = $dist
                    }
                    $items.Add($obj)

                    if (-not $brandStats.ContainsKey($brand)) {
                        $brandStats[$brand] = @{ count=0; e10Sum=0.0; e10Cnt=0; b7Sum=0.0; b7Cnt=0 }
                    }
                    $brandStats[$brand].count++

                    if ($null -ne $e10 -and $e10 -gt 50) {
                        $sumE10 += $e10; $cntE10++
                        $brandStats[$brand].e10Sum += $e10; $brandStats[$brand].e10Cnt++
                        if ($e10 -lt $minE10) { $minE10 = $e10; $cheapE10 = $obj }
                        if ($e10 -gt $maxE10) { $maxE10 = $e10 }
                    }
                    if ($null -ne $b7 -and $b7 -gt 50) {
                        $sumB7 += $b7; $cntB7++
                        $brandStats[$brand].b7Sum += $b7; $brandStats[$brand].b7Cnt++
                        if ($b7 -lt $minB7) { $minB7 = $b7; $cheapB7 = $obj }
                        if ($b7 -gt $maxB7) { $maxB7 = $b7 }
                    }
                }
            } catch {
                Write-Host "Fuel warning ($($src.name)): $($_.Exception.Message)" -ForegroundColor Yellow
            }
        }

        $brandsList = New-List
        foreach ($bk in $brandStats.Keys) {
            $bs = $brandStats[$bk]
            $brandsList.Add([PSCustomObject]@{
                brand  = $bk
                count  = $bs.count
                avgE10 = if ($bs.e10Cnt -gt 0) { [Math]::Round($bs.e10Sum / $bs.e10Cnt, 1) } else { $null }
                avgB7  = if ($bs.b7Cnt -gt 0) { [Math]::Round($bs.b7Sum / $bs.b7Cnt, 1) } else { $null }
            })
        }

        return [PSCustomObject]@{
            ok        = ($items.Count -gt 0)
            source    = 'UK Road Fuel Open Data (Asda, Tesco, Esso)'
            fetchedAt = Get-UtcIsoNow
            count     = $items.Count
            summary   = [PSCustomObject]@{
                avgE10           = if ($cntE10 -gt 0) { [Math]::Round($sumE10 / $cntE10, 1) } else { $null }
                minE10           = if ($cntE10 -gt 0) { $minE10 } else { $null }
                maxE10           = if ($cntE10 -gt 0) { $maxE10 } else { $null }
                avgB7            = if ($cntB7 -gt 0)  { [Math]::Round($sumB7 / $cntB7, 1) }  else { $null }
                minB7            = if ($cntB7 -gt 0)  { $minB7 }  else { $null }
                maxB7            = if ($cntB7 -gt 0)  { $maxB7 }  else { $null }
                cheapestE10      = $cheapE10
                cheapestB7       = $cheapB7
                brandAverages    = @($brandsList.ToArray())
            }
            items     = @($items.ToArray())
        }
    }
}

function Get-BusinessesData {
    return Get-CachedValue -Key 'businesses' -TtlSeconds 3600 -FallbackFile 'businesses.json' -Fetcher {
        $queries = @(
            @{ lat=54.5060; lon=-6.1865; radius=2; zone='maghaberry' },
            @{ lat=54.4950; lon=-6.2093; radius=2; zone='subway' },
            @{ lat=54.5162; lon=-6.0580; radius=4; zone='lisburn' },
            @{ lat=54.5973; lon=-5.9301; radius=3; zone='belfast' }
        )
        $headers = @{ 'x-api-version'='2'; 'Accept'='application/json' }
        $seen = @{}
        $items = New-List
        $typeCounts = @{}

        foreach ($q in $queries) {
            try {
                $url = "https://api.ratings.food.gov.uk/Establishments?latitude=$($q.lat)&longitude=$($q.lon)&maxDistanceLimit=$($q.radius)&pageSize=250"
                $res = Invoke-WebJson -Url $url -TimeoutSec 15 -Headers $headers
                foreach ($est in @($res.establishments)) {
                    $id = [string]$est.FHRSID
                    if ($seen.ContainsKey($id)) { continue }
                    if (-not $est.geocode -or $null -eq $est.geocode.latitude -or $null -eq $est.geocode.longitude) { continue }
                    $lat = 0.0; $lon = 0.0
                    if (-not [double]::TryParse([string]$est.geocode.latitude, [ref]$lat)) { continue }
                    if (-not [double]::TryParse([string]$est.geocode.longitude, [ref]$lon)) { continue }
                    $seen[$id] = $true

                    $btype = [string]$est.BusinessType
                    if (-not $typeCounts.ContainsKey($btype)) { $typeCounts[$btype] = 0 }
                    $typeCounts[$btype]++

                    $addrParts = @($est.AddressLine1, $est.AddressLine2, $est.AddressLine3, $est.PostCode) | Where-Object { -not [string]::IsNullOrWhiteSpace($_) }
                    $items.Add([PSCustomObject]@{
                        id             = $id
                        name           = [string]$est.BusinessName
                        type           = $btype
                        zone           = $q.zone
                        address        = ($addrParts -join ', ')
                        postcode       = [string]$est.PostCode
                        rating         = [string]$est.RatingValue
                        ratingDate     = [string]$est.RatingDate
                        localAuthority = [string]$est.LocalAuthorityName
                        lat            = $lat
                        lon            = $lon
                        distanceMiles  = Get-DistanceMiles -Lat1 $script:CenterLat -Lon1 $script:CenterLon -Lat2 $lat -Lon2 $lon
                    })
                }
            } catch {
                Write-Host "FSA warning ($($q.zone)): $($_.Exception.Message)" -ForegroundColor Yellow
            }
        }

        $typeSummary = New-List
        foreach ($tk in $typeCounts.Keys) {
            $typeSummary.Add([PSCustomObject]@{ type = $tk; count = $typeCounts[$tk] })
        }

        return [PSCustomObject]@{
            ok          = ($items.Count -gt 0)
            source      = 'UK Food Standards Agency (FHRS Live Registry)'
            fetchedAt   = Get-UtcIsoNow
            count       = $items.Count
            typeSummary = @($typeSummary.ToArray() | Sort-Object -Property count -Descending)
            items       = @($items.ToArray())
        }
    }
}

function Get-RiversData {
    return Get-CachedValue -Key 'rivers' -TtlSeconds 900 -FallbackFile 'rivers.json' -Fetcher {
        $rivers = @(
            @{ id='lagan_lisburn';     name='River Lagan (Lisburn)';       lat=54.5162; lon=-6.0580 },
            @{ id='lagan_belfast';     name='River Lagan (Belfast)';       lat=54.5973; lon=-5.9301 },
            @{ id='foyle_derry';       name='River Foyle (Derry)';         lat=54.9966; lon=-7.3086 },
            @{ id='erne_enniskillen';  name='River Erne (Enniskillen)';    lat=54.3446; lon=-7.6317 },
            @{ id='bann_coleraine';    name='Lower Bann (Coleraine)';      lat=55.1326; lon=-6.6680 },
            @{ id='bann_portadown';    name='Upper Bann (Portadown)';      lat=54.4237; lon=-6.4472 },
            @{ id='newry_river';       name='Newry River (Newry)';         lat=54.1751; lon=-6.3402 },
            @{ id='blackwater_dung';   name='River Blackwater (Dungannon)';lat=54.4550; lon=-6.6900 }
        )
        $lats = ($rivers | ForEach-Object { $_.lat }) -join ','
        $lons = ($rivers | ForEach-Object { $_.lon }) -join ','
        $url = "https://flood-api.open-meteo.com/v1/flood?latitude=$lats&longitude=$lons&daily=river_discharge&past_days=14&forecast_days=1"
        $resp = @(Invoke-WebJson -Url $url -TimeoutSec 15)

        $items = New-List
        for ($i = 0; $i -lt $rivers.Count; $i++) {
            if ($i -ge $resp.Count -or -not $resp[$i].daily) { continue }
            $rv = $rivers[$i]
            $vals = @($resp[$i].daily.river_discharge | Where-Object { $null -ne $_ })
            if ($vals.Count -eq 0) { continue }
            $cur = [double]$vals[$vals.Count - 1]
            $sum = 0.0; foreach ($v in $vals) { $sum += [double]$v }
            $avg = $sum / $vals.Count
            $delta = if ($avg -gt 0) { [Math]::Round((($cur - $avg) / $avg) * 100.0, 1) } else { 0 }
            $status = if ($delta -ge 25.0) { 'ELEVATED' } elseif ($delta -le -25.0) { 'LOW' } else { 'NORMAL' }
            $items.Add([PSCustomObject]@{
                id            = $rv.id
                name          = $rv.name
                lat           = $rv.lat
                lon           = $rv.lon
                currentM3s    = [Math]::Round($cur, 2)
                avg14dM3s     = [Math]::Round($avg, 2)
                deltaPct      = $delta
                status        = $status
                distanceMiles = Get-DistanceMiles -Lat1 $script:CenterLat -Lon1 $script:CenterLon -Lat2 $rv.lat -Lon2 $rv.lon
                dailyTrend    = @($vals | ForEach-Object { [Math]::Round([double]$_, 2) })
            })
        }
        return [PSCustomObject]@{
            ok        = ($items.Count -gt 0)
            source    = 'Open-Meteo Flood API (Northern Ireland Rivers)'
            fetchedAt = Get-UtcIsoNow
            count     = $items.Count
            items     = @($items.ToArray())
        }
    }
}

function Get-NiWeatherData {
    return Get-CachedValue -Key 'niweather' -TtlSeconds 300 -FallbackFile 'niweather.json' -Fetcher {
        $towns = @(
            @{ id='maghaberry'; name='Maghaberry'; lat=54.5060; lon=-6.1865 },
            @{ id='subway';     name='Moira / Subway'; lat=54.4950; lon=-6.2093 },
            @{ id='lisburn';    name='Lisburn'; lat=54.5162; lon=-6.0580 },
            @{ id='belfast';    name='Belfast'; lat=54.5973; lon=-5.9301 },
            @{ id='derry';      name='Derry / Londonderry'; lat=54.9966; lon=-7.3086 },
            @{ id='newry';      name='Newry'; lat=54.1751; lon=-6.3402 },
            @{ id='enniskillen';name='Enniskillen'; lat=54.3446; lon=-7.6317 },
            @{ id='coleraine';  name='Coleraine / Portrush'; lat=55.1326; lon=-6.6680 }
        )
        $lats = ($towns | ForEach-Object { $_.lat }) -join ','
        $lons = ($towns | ForEach-Object { $_.lon }) -join ','
        $url = "https://api.open-meteo.com/v1/forecast?latitude=$lats&longitude=$lons&current=temperature_2m,relative_humidity_2m,precipitation,weather_code,cloud_cover,surface_pressure,wind_speed_10m,wind_direction_10m"
        $resp = @(Invoke-WebJson -Url $url -TimeoutSec 15)

        $items = New-List
        for ($i = 0; $i -lt $towns.Count; $i++) {
            if ($i -ge $resp.Count -or -not $resp[$i].current) { continue }
            $t = $towns[$i]
            $c = $resp[$i].current
            $items.Add([PSCustomObject]@{
                id            = $t.id
                name          = $t.name
                lat           = $t.lat
                lon           = $t.lon
                temperatureC  = $c.temperature_2m
                humidity      = $c.relative_humidity_2m
                precipitation = $c.precipitation
                weatherCode   = $c.weather_code
                cloudCover    = $c.cloud_cover
                pressureHpa   = [Math]::Round([double]$c.surface_pressure, 0)
                windKmh       = $c.wind_speed_10m
                windDirDeg    = $c.wind_direction_10m
                distanceMiles = Get-DistanceMiles -Lat1 $script:CenterLat -Lon1 $script:CenterLon -Lat2 $t.lat -Lon2 $t.lon
            })
        }
        return [PSCustomObject]@{
            ok        = ($items.Count -gt 0)
            source    = 'Open-Meteo Live Northern Ireland Stations'
            fetchedAt = Get-UtcIsoNow
            count     = $items.Count
            items     = @($items.ToArray())
        }
    }
}

function Get-AirQualityData {
    return Get-CachedValue -Key 'airquality' -TtlSeconds 900 -FallbackFile 'airquality.json' -Fetcher {
        $hubs = @(
            @{ id='maghaberry';  name='Maghaberry'; lat=54.5060; lon=-6.1865 },
            @{ id='subway';      name='Subway / Moira'; lat=54.4950; lon=-6.2093 },
            @{ id='lisburn';     name='Lisburn'; lat=54.5162; lon=-6.0580 },
            @{ id='belfast';     name='Belfast'; lat=54.5973; lon=-5.9301 },
            @{ id='craigavon';   name='Craigavon / M1 West'; lat=54.4470; lon=-6.3870 },
            @{ id='newry';       name='Newry / A1 Corridor'; lat=54.1751; lon=-6.3402 },
            @{ id='derry';       name='Derry / Londonderry'; lat=54.9966; lon=-7.3086 },
            @{ id='enniskillen'; name='Enniskillen / West NI'; lat=54.3446; lon=-7.6317 }
        )
        $lats = ($hubs | ForEach-Object { $_.lat }) -join ','
        $lons = ($hubs | ForEach-Object { $_.lon }) -join ','
        $url = "https://air-quality-api.open-meteo.com/v1/air-quality?latitude=$lats&longitude=$lons&current=nitrogen_dioxide,pm2_5,pm10,european_aqi&hourly=nitrogen_dioxide,pm2_5&past_days=14&forecast_days=1"
        $resp = @(Invoke-WebJson -Url $url -TimeoutSec 15)

        $items = New-List
        for ($i = 0; $i -lt $hubs.Count; $i++) {
            if ($i -ge $resp.Count -or -not $resp[$i].current) { continue }
            $h = $hubs[$i]
            $cur = $resp[$i].current
            $hrTimes = @($resp[$i].hourly.time)
            $hrNo2 = @($resp[$i].hourly.nitrogen_dioxide)
            $hrPm25 = @($resp[$i].hourly.pm2_5)

            $sumNo2 = 0.0; $cntNo2 = 0
            $sumPm = 0.0; $cntPm = 0
            $dailyBuckets = @{}
            $dailyOrder = New-List

            for ($j = 0; $j -lt $hrNo2.Count; $j++) {
                if ($null -ne $hrNo2[$j]) {
                    $v = [double]$hrNo2[$j]
                    $sumNo2 += $v; $cntNo2++
                    if ($j -lt $hrTimes.Count) {
                        $day = ([string]$hrTimes[$j]).Substring(0, 10)
                        if (-not $dailyBuckets.ContainsKey($day)) {
                            $dailyBuckets[$day] = @{ sum=0.0; cnt=0 }
                            $dailyOrder.Add($day)
                        }
                        $dailyBuckets[$day].sum += $v
                        $dailyBuckets[$day].cnt++
                    }
                }
                if ($j -lt $hrPm25.Count -and $null -ne $hrPm25[$j]) {
                    $sumPm += [double]$hrPm25[$j]; $cntPm++
                }
            }

            $avgNo2 = if ($cntNo2 -gt 0) { $sumNo2 / $cntNo2 } else { 1.0 }
            $avgPm = if ($cntPm -gt 0) { $sumPm / $cntPm } else { 1.0 }
            $liveNo2 = [double]$cur.nitrogen_dioxide
            $livePm = [double]$cur.pm2_5
            $no2Delta = [Math]::Round((($liveNo2 - $avgNo2) / [Math]::Max(1.0, $avgNo2)) * 100.0, 1)
            $pmDelta  = [Math]::Round((($livePm - $avgPm) / [Math]::Max(1.0, $avgPm)) * 100.0, 1)

            $signal = 'NORMAL'
            if ($no2Delta -ge 20.0) { $signal = 'ELEVATED' }
            elseif ($no2Delta -le -20.0) { $signal = 'BELOW AVG' }

            $dailyTrend = New-List
            foreach ($d in $dailyOrder) {
                $b = $dailyBuckets[$d]
                $dailyTrend.Add([PSCustomObject]@{
                    day    = $d
                    avgNo2 = [Math]::Round($b.sum / [Math]::Max(1, $b.cnt), 1)
                })
            }

            $items.Add([PSCustomObject]@{
                id            = $h.id
                name          = $h.name
                lat           = $h.lat
                lon           = $h.lon
                liveNo2       = [Math]::Round($liveNo2, 1)
                avg14dNo2     = [Math]::Round($avgNo2, 1)
                no2DeltaPct   = $no2Delta
                livePm25      = [Math]::Round($livePm, 1)
                avg14dPm25    = [Math]::Round($avgPm, 1)
                pm25DeltaPct  = $pmDelta
                pm10          = [Math]::Round([double]$cur.pm10, 1)
                aqi           = [int]$cur.european_aqi
                signal        = $signal
                distanceMiles = Get-DistanceMiles -Lat1 $script:CenterLat -Lon1 $script:CenterLon -Lat2 $h.lat -Lon2 $h.lon
                dailyTrend    = @($dailyTrend.ToArray())
            })
        }

        return [PSCustomObject]@{
            ok        = ($items.Count -gt 0)
            source    = 'Open-Meteo Air Quality (NO2/PM2.5 vs 14-Day Baseline)'
            fetchedAt = Get-UtcIsoNow
            count     = $items.Count
            items     = @($items.ToArray())
        }
    }
}

function Get-GridData {
    return Get-CachedValue -Key 'grid' -TtlSeconds 600 -FallbackFile 'grid.json' -Fetcher {
        $gen = Invoke-WebJson -Url 'https://api.carbonintensity.org.uk/generation' -TimeoutSec 12
        $int = Invoke-WebJson -Url 'https://api.carbonintensity.org.uk/intensity' -TimeoutSec 12

        $mixList = New-List
        $renew = 0.0
        foreach ($g in @($gen.data.generationmix)) {
            $p = [Math]::Round([double]$g.perc, 1)
            $mixList.Add([PSCustomObject]@{ fuel = [string]$g.fuel; perc = $p })
            if ($g.fuel -in @('wind', 'solar', 'hydro', 'biomass')) { $renew += $p }
        }

        $intData = $int.data[0]
        $actual = if ($intData.intensity.actual) { [int]$intData.intensity.actual } else { [int]$intData.intensity.forecast }
        $forecast = [int]$intData.intensity.forecast
        $deltaPct = if ($forecast -gt 0) { [Math]::Round((($actual - $forecast) / [double]$forecast) * 100.0, 1) } else { 0 }

        return [PSCustomObject]@{
            ok                = $true
            source            = 'UK National Grid Carbon Intensity API'
            fetchedAt         = Get-UtcIsoNow
            from              = [string]$gen.data.from
            to                = [string]$gen.data.to
            intensityActual   = $actual
            intensityForecast = $forecast
            intensityIndex    = [string]$intData.intensity.index
            intensityDeltaPct = $deltaPct
            renewablePct      = [Math]::Round($renew, 1)
            generationMix     = @($mixList.ToArray() | Sort-Object -Property perc -Descending)
        }
    }
}

function Get-MetData {
    return Get-CachedValue -Key 'met' -TtlSeconds 900 -Fetcher {
        $stations = @(
            @{ slug='dublin';       name='Dublin Airport'; lat=53.4213; lon=-6.2701 },
            @{ slug='phoenix-park'; name='Phoenix Park (Dublin)'; lat=53.3638; lon=-6.3497 },
            @{ slug='ballyhaise';   name='Ballyhaise (Cavan)'; lat=54.0510; lon=-7.3100 },
            @{ slug='mullingar';    name='Mullingar'; lat=53.5370; lon=-7.3620 },
            @{ slug='casement';     name='Casement Aerodrome'; lat=53.3056; lon=-6.4389 },
            @{ slug='malin-head';   name='Malin Head'; lat=55.3719; lon=-7.3392 }
        )
        $items = New-List
        foreach ($st in $stations) {
            try {
                $obs = @(Invoke-WebJson -Url "https://prodapi.metweb.ie/observations/$($st.slug)/today" -TimeoutSec 10)
                if ($obs.Count -eq 0) { continue }
                $last = $obs[$obs.Count - 1]
                $items.Add([PSCustomObject]@{
                    slug          = $st.slug
                    name          = [string]$last.name
                    lat           = $st.lat
                    lon           = $st.lon
                    temperature   = [string]$last.temperature
                    windSpeed     = [string]$last.windSpeed
                    windDir       = [string]$last.cardinalWindDirection
                    humidity      = ([string]$last.humidity).Trim()
                    rainfall      = ([string]$last.rainfall).Trim()
                    pressure      = [string]$last.pressure
                    description   = [string]$last.weatherDescription
                    reportTime    = [string]$last.reportTime
                    date          = [string]$last.date
                    distanceMiles = Get-DistanceMiles -Lat1 $script:CenterLat -Lon1 $script:CenterLon -Lat2 $st.lat -Lon2 $st.lon
                })
            } catch {
                Write-Host "Met Eireann warning ($($st.slug)): $($_.Exception.Message)" -ForegroundColor Yellow
            }
        }
        return [PSCustomObject]@{
            ok        = ($items.Count -gt 0)
            source    = 'Met Eireann Hourly Observations'
            fetchedAt = Get-UtcIsoNow
            count     = $items.Count
            items     = @($items.ToArray())
        }
    }
}

function Get-FootfallData {
    return Get-CachedValue -Key 'footfall' -TtlSeconds 43200 -Fetcher {
        $csvUrl = 'https://data.smartdublin.ie/dataset/cc421859-1f4f-43f6-b349-f4ca0e1c60fa/resource/5c2072eb-b0ab-4a04-82d7-6200e860019c/download/pedestrian-counts-1-jan-2-nov-2026.csv'
        $raw = Invoke-WebText -Url $csvUrl -TimeoutSec 25
        $lines = $raw -split "`r?`n"
        if ($lines.Count -lt 3) { throw 'Footfall CSV empty' }

        $headers = $lines[0].Split(',')
        # Select main total counter columns (exclude IN/OUT/Removed sub-columns)
        $colIdxList = New-List
        $colNames = @{}
        for ($c = 1; $c -lt $headers.Length; $c++) {
            $h = $headers[$c].Trim()
            if ([string]::IsNullOrWhiteSpace($h)) { continue }
            if ($h -match '(\sIN$|\sOUT$|Removed|old|Temporary)') { continue }
            $colIdxList.Add($c)
            $colNames[$c] = $h
        }

        $monthOrder = New-List
        $monthSeen = @{}
        $overallByMonth = @{}
        $streetByMonth = @{}
        foreach ($c in $colIdxList) { $streetByMonth[$c] = @{} }

        for ($r = 1; $r -lt $lines.Count; $r++) {
            $line = $lines[$r]
            if ([string]::IsNullOrWhiteSpace($line)) { continue }
            $parts = $line.Split(',')
            if ($parts.Length -lt 2) { continue }
            $tStr = $parts[0].Trim()
            # Format: dd/MM/yyyy HH:mm
            if ($tStr.Length -lt 10 -or $tStr[2] -ne '/' -or $tStr[5] -ne '/') { continue }
            $ym = $tStr.Substring(6, 4) + '-' + $tStr.Substring(3, 2)
            if (-not $monthSeen.ContainsKey($ym)) {
                $monthSeen[$ym] = $true
                $monthOrder.Add($ym)
                $overallByMonth[$ym] = [long]0
            }

            foreach ($c in $colIdxList) {
                if ($c -lt $parts.Length -and $parts[$c] -ne '') {
                    $v = 0
                    if ([int]::TryParse($parts[$c], [ref]$v) -and $v -gt 0) {
                        $overallByMonth[$ym] += $v
                        if (-not $streetByMonth[$c].ContainsKey($ym)) { $streetByMonth[$c][$ym] = [long]0 }
                        $streetByMonth[$c][$ym] += $v
                    }
                }
            }
        }

        $monthsArr = @($monthOrder.ToArray() | Sort-Object)
        # Filter out incomplete partial tail month if it has < 72% of previous month
        if ($monthsArr.Count -ge 3) {
            $lastM = $monthsArr[$monthsArr.Count - 1]
            $prevM = $monthsArr[$monthsArr.Count - 2]
            if ($overallByMonth[$prevM] -gt 0 -and ($overallByMonth[$lastM] / [double]$overallByMonth[$prevM]) -lt 0.72) {
                $monthsArr = $monthsArr[0..($monthsArr.Count - 2)]
            }
        }

        $overallMonthly = New-List
        $overallSum = 0.0
        foreach ($m in $monthsArr) {
            $tot = $overallByMonth[$m]
            $overallSum += $tot
            $overallMonthly.Add([PSCustomObject]@{ month = $m; total = $tot })
        }

        $streetsList = New-List
        $latestMonth = if ($monthsArr.Count -gt 0) { $monthsArr[$monthsArr.Count - 1] } else { '' }
        $prevMonth = if ($monthsArr.Count -gt 1) { $monthsArr[$monthsArr.Count - 2] } else { '' }

        foreach ($c in $colIdxList) {
            $mMap = $streetByMonth[$c]
            $totAll = [long]0
            $nonZeroMonths = 0
            foreach ($m in $monthsArr) {
                if ($mMap.ContainsKey($m) -and $mMap[$m] -gt 0) {
                    $totAll += $mMap[$m]
                    $nonZeroMonths++
                }
            }
            if ($totAll -le 10000 -or $nonZeroMonths -lt 2) { continue }
            $latestVal = if ($mMap.ContainsKey($latestMonth)) { [long]$mMap[$latestMonth] } else { [long]0 }
            $prevVal = if ($mMap.ContainsKey($prevMonth)) { [long]$mMap[$prevMonth] } else { [long]0 }
            $avgVal = $totAll / [double]$nonZeroMonths

            $momPct = if ($prevVal -gt 0) { [Math]::Round((($latestVal - $prevVal) / [double]$prevVal) * 100.0, 1) } else { 0 }
            $vsAvgPct = if ($avgVal -gt 0) { [Math]::Round((($latestVal - $avgVal) / $avgVal) * 100.0, 1) } else { 0 }
            $status = if ($vsAvgPct -ge 5.0) { 'OVERPERFORMING' } elseif ($vsAvgPct -le -5.0) { 'UNDERPERFORMING' } else { 'ON PAR' }

            $streetsList.Add([PSCustomObject]@{
                street       = $colNames[$c]
                totalYtd     = $totAll
                latestMonth  = $latestMonth
                latestTotal  = $latestVal
                prevTotal    = $prevVal
                momPct       = $momPct
                vsAvgPct     = $vsAvgPct
                status       = $status
            })
        }

        $topStreets = @($streetsList.ToArray() | Sort-Object -Property totalYtd -Descending | Select-Object -First 12)

        return [PSCustomObject]@{
            ok             = ($monthsArr.Count -gt 0)
            source         = 'Smart Dublin 2026 Retail Pedestrian Footfall (7,650+ hourly rows)'
            fetchedAt      = Get-UtcIsoNow
            latestMonth    = $latestMonth
            months         = @($monthsArr)
            overallMonthly = @($overallMonthly.ToArray())
            streets        = @($topStreets)
        }
    }
}

function Get-CniData {
    return Get-CachedValue -Key 'cni_all' -TtlSeconds 3600 -Fetcher {
        $cniPath = Join-Path $script:RootDir 'data\feeds\cni.json'
        $items = New-List
        $sectorCounts = @{}
        if (Test-Path $cniPath) {
            $raw = Get-Content -Path $cniPath -Raw -Encoding UTF8
            $parsed = $raw | ConvertFrom-Json
            foreach ($it in @($parsed.items)) {
                $lat = [double]$it.lat
                $lon = [double]$it.lon
                if (-not (Test-InNorthernIreland -Lat $lat -Lon $lon)) { continue }
                $sec = [string]$it.sector
                if (-not $sectorCounts.ContainsKey($sec)) { $sectorCounts[$sec] = 0 }
                $sectorCounts[$sec] = [int]$sectorCounts[$sec] + 1
                $items.Add([PSCustomObject]@{
                    id            = [string]$it.id
                    sector        = $sec
                    name          = [string]$it.name
                    subtype       = [string]$it.subtype
                    operator      = [string]$it.operator
                    town          = [string]$it.town
                    lat           = $lat
                    lon           = $lon
                    notes         = [string]$it.notes
                    distanceMiles = Get-DistanceMiles -Lat1 $script:CenterLat -Lon1 $script:CenterLon -Lat2 $lat -Lon2 $lon
                })
            }
        }
        return [PSCustomObject]@{
            ok           = ($items.Count -gt 0)
            source       = 'Northern Ireland Public CNI Open Directory (All 14 UK Sectors)'
            fetchedAt    = Get-UtcIsoNow
            sectorCount  = 14
            count        = $items.Count
            sectorCounts = $sectorCounts
            items        = @($items.ToArray())
        }
    }
}

function Send-Bytes {
    param(
        [System.Net.HttpListenerResponse]$Response,
        [byte[]]$Bytes,
        [string]$ContentType,
        [int]$StatusCode = 200
    )
    $Response.StatusCode = $StatusCode
    $Response.ContentType = $ContentType
    $Response.Headers['Access-Control-Allow-Origin'] = '*'
    $Response.Headers['Access-Control-Allow-Methods'] = 'GET, POST, OPTIONS'
    $Response.Headers['Access-Control-Allow-Headers'] = 'Content-Type'
    $Response.Headers['Cache-Control'] = 'no-store'
    $Response.ContentLength64 = $Bytes.Length
    try {
        $Response.OutputStream.Write($Bytes, 0, $Bytes.Length)
    } finally {
        $Response.OutputStream.Close()
    }
}

function Send-Json {
    param(
        [System.Net.HttpListenerResponse]$Response,
        [object]$Data,
        [int]$StatusCode = 200
    )
    $json = $Data | ConvertTo-Json -Depth 7 -Compress
    $bytes = [Text.Encoding]::UTF8.GetBytes($json)
    Send-Bytes -Response $Response -Bytes $bytes -ContentType 'application/json; charset=utf-8' -StatusCode $StatusCode
}

function Serve-StaticFile {
    param(
        [System.Net.HttpListenerResponse]$Response,
        [string]$RawPath
    )
    $rel = $RawPath.TrimStart('/')
    if ([string]::IsNullOrEmpty($rel)) { $rel = 'index.html' }
    $rel = $rel.Replace('/', '\')

    $fullPath = [System.IO.Path]::GetFullPath((Join-Path $script:RootDir $rel))
    $rootFull = [System.IO.Path]::GetFullPath($script:RootDir)
    if (-not $fullPath.StartsWith($rootFull, [StringComparison]::OrdinalIgnoreCase) -or -not (Test-Path $fullPath -PathType Leaf)) {
        $errBytes = [Text.Encoding]::UTF8.GetBytes('404 Not Found')
        Send-Bytes -Response $Response -Bytes $errBytes -ContentType 'text/plain; charset=utf-8' -StatusCode 404
        return
    }

    $ext = [System.IO.Path]::GetExtension($fullPath).ToLowerInvariant()
    $mime = switch ($ext) {
        '.html' { 'text/html; charset=utf-8' }
        '.css'  { 'text/css; charset=utf-8' }
        '.js'   { 'application/javascript; charset=utf-8' }
        '.json' { 'application/json; charset=utf-8' }
        '.svg'  { 'image/svg+xml' }
        '.png'  { 'image/png' }
        '.jpg'  { 'image/jpeg' }
        '.ico'  { 'image/x-icon' }
        default { 'application/octet-stream' }
    }
    $bytes = [System.IO.File]::ReadAllBytes($fullPath)
    Send-Bytes -Response $Response -Bytes $bytes -ContentType $mime -StatusCode 200
}

$listener = New-Object System.Net.HttpListener
$listener.Prefixes.Add($script:BaseUrl)
$listener.Start()

Write-Host "=====================================================" -ForegroundColor Cyan
Write-Host " STATUS Live Regional Monitor Server Running (v2)" -ForegroundColor Green
Write-Host " URL: $($script:BaseUrl)" -ForegroundColor White
Write-Host " Center: Lisburn, NI ($($script:CenterLat), $($script:CenterLon)) | Radius: 100 mi" -ForegroundColor Gray
Write-Host "=====================================================" -ForegroundColor Cyan

try {
    while ($listener.IsListening) {
        $ctx = $listener.GetContext()
        $req = $ctx.Request
        $res = $ctx.Response
        $path = $req.Url.AbsolutePath

        try {
            if ($req.HttpMethod -eq 'OPTIONS') {
                Send-Bytes -Response $res -Bytes ([byte[]]@()) -ContentType 'text/plain' -StatusCode 204
                continue
            }

            switch ($path) {
                '/api/health'      { Send-Json -Response $res -Data ([PSCustomObject]@{ ok = $true; server = 'STATUS-NI'; time = Get-UtcIsoNow }) }
                '/api/twni/all'    { Send-Json -Response $res -Data (Get-TwniAllData) }
                '/api/twni/camera' { Send-Json -Response $res -Data (Get-TwniCameraImage -CameraId $req.QueryString['id']) }
                '/api/twni/image'  { Send-Bytes -Response $res -Bytes (Get-TwniCameraJpegBytes -CameraId $req.QueryString['id']) -ContentType 'image/jpeg' }
                '/api/bikes'       { Send-Json -Response $res -Data (Get-BikesData) }
                '/api/trains'      { Send-Json -Response $res -Data (Get-TrainsData) }
                '/api/aircraft'    { Send-Json -Response $res -Data (Get-AircraftData) }
                '/api/carparks'    { Send-Json -Response $res -Data (Get-CarparksData) }
                '/api/weather'     { Send-Json -Response $res -Data (Get-WeatherData) }
                '/api/markets'     { Send-Json -Response $res -Data (Get-MarketsData) }
                '/api/fuel'        { Send-Json -Response $res -Data (Get-FuelData) }
                '/api/businesses'  { Send-Json -Response $res -Data (Get-BusinessesData) }
                '/api/airquality'  { Send-Json -Response $res -Data (Get-AirQualityData) }
                '/api/grid'        { Send-Json -Response $res -Data (Get-GridData) }
                '/api/rivers'      { Send-Json -Response $res -Data (Get-RiversData) }
                '/api/niweather'   { Send-Json -Response $res -Data (Get-NiWeatherData) }
                '/api/cni'         { Send-Json -Response $res -Data (Get-CniData) }
                '/api/checkins' {
                    if ($req.HttpMethod -eq 'POST') {
                        $reader = New-Object System.IO.StreamReader($req.InputStream, [Text.Encoding]::UTF8)
                        $body = $reader.ReadToEnd()
                        $payload = $body | ConvertFrom-Json

                        $validStatuses = @('Quiet', 'Moderate', 'Busy', 'Full')
                        $status = if ($validStatuses -contains $payload.status) { [string]$payload.status } else { 'Moderate' }
                        $carsVal = $null
                        if ($null -ne $payload.estimatedCars -and "$($payload.estimatedCars)" -ne '') {
                            $parsedCars = 0
                            if ([int]::TryParse("$($payload.estimatedCars)", [ref]$parsedCars) -and $parsedCars -ge 0 -and $parsedCars -le 5000) {
                                $carsVal = $parsedCars
                            }
                        }

                        $newEntry = [PSCustomObject]@{
                            id            = [Guid]::NewGuid().ToString('N').Substring(0, 10)
                            locationId    = [string]$payload.locationId
                            locationName  = [string]$payload.locationName
                            zone          = [string]$payload.zone
                            status        = $status
                            estimatedCars = $carsVal
                            note          = if ($payload.note) { ([string]$payload.note).Substring(0, [Math]::Min(180, ([string]$payload.note).Length)) } else { '' }
                            timestamp     = Get-UtcIsoNow
                        }

                        $existing = @(Read-CheckinsList)
                        $updated = @($newEntry) + @($existing)
                        if ($updated.Count -gt 200) {
                            $updated = $updated[0..199]
                        }
                        $jsonOut = ConvertTo-Json -InputObject @($updated) -Depth 5
                        [System.IO.File]::WriteAllText($script:CheckinsFile, $jsonOut, [Text.Encoding]::UTF8)

                        Send-Json -Response $res -Data ([PSCustomObject]@{ ok = $true; item = $newEntry; count = $updated.Count })
                    } else {
                        $list = @(Read-CheckinsList)
                        Send-Json -Response $res -Data ([PSCustomObject]@{ ok = $true; source = 'Local Crowd Check-Ins'; fetchedAt = Get-UtcIsoNow; count = $list.Count; items = @($list) })
                    }
                }
                default {
                    if ($path.StartsWith('/api/')) {
                        Send-Json -Response $res -Data ([PSCustomObject]@{ ok = $false; error = "Unknown API endpoint: $path" }) -StatusCode 404
                    } else {
                        Serve-StaticFile -Response $res -RawPath $path
                    }
                }
            }
        } catch {
            Write-Host "[$path] ERROR: $($_.Exception.Message)" -ForegroundColor Red
            try {
                Send-Json -Response $res -Data ([PSCustomObject]@{ ok = $false; source = $path; fetchedAt = Get-UtcIsoNow; count = 0; items = @(); error = $_.Exception.Message }) -StatusCode 500
            } catch {}
        }
    }
} finally {
    $listener.Stop()
    $listener.Close()
}
