"""
STATUS — Automated GitHub Actions Feed Refresher (Northern Ireland Only)
Refreshes static JSON feeds in data/feeds/ and priority camera snapshots in data/cams/
strictly within Northern Ireland.
"""

from __future__ import annotations

import datetime as dt
import http.cookiejar
import json
import math
import re
import time
import urllib.parse
import urllib.request
import xml.etree.ElementTree as ET
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
FEEDS_DIR = ROOT / "data" / "feeds"
CAMS_DIR = ROOT / "data" / "cams"
FEEDS_DIR.mkdir(parents=True, exist_ok=True)
CAMS_DIR.mkdir(parents=True, exist_ok=True)

CENTER_LAT = 54.5162
CENTER_LON = -6.0580
UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) STATUS-GitHub-Updater/2.1"

NI_POLYGON = [
    (54.04, -5.98), (54.15, -5.88), (54.32, -5.54), (54.46, -5.42),
    (54.67, -5.52), (54.88, -5.78), (55.23, -6.08), (55.27, -6.54),
    (55.25, -6.68), (55.20, -6.97), (55.04, -7.33), (54.83, -7.49),
    (54.71, -7.66), (54.48, -8.19), (54.28, -7.90), (54.14, -7.58),
    (54.22, -7.20), (54.40, -6.97), (54.21, -6.72), (54.06, -6.62),
]


def in_northern_ireland(lat: float, lon: float) -> bool:
    if lat < 54.02 or lat > 55.32 or lon < -8.22 or lon > -5.40:
        return False
    inside = False
    j = len(NI_POLYGON) - 1
    for i, (yi, xi) in enumerate(NI_POLYGON):
        yj, xj = NI_POLYGON[j]
        if ((yi > lat) != (yj > lat)) and (lon < ((xj - xi) * (lat - yi) / (yj - yi) + xi)):
            inside = not inside
        j = i
    return inside


def utc_now_iso() -> str:
    return dt.datetime.now(dt.timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")


def dist_miles(lat1: float, lon1: float, lat2: float, lon2: float) -> float:
    r = 3958.7613
    d_lat = math.radians(lat2 - lat1)
    d_lon = math.radians(lon2 - lon1)
    a = (
        math.sin(d_lat / 2.0) ** 2
        + math.cos(math.radians(lat1))
        * math.cos(math.radians(lat2))
        * math.sin(d_lon / 2.0) ** 2
    )
    c = 2.0 * math.atan2(math.sqrt(a), math.sqrt(max(0.0, 1.0 - a)))
    return round(r * c, 2)


def http_get_bytes(url: str, headers: dict[str, str] | None = None, timeout: int = 20) -> bytes:
    hdrs = {"User-Agent": UA}
    if headers:
        hdrs.update(headers)
    req = urllib.request.Request(url, headers=hdrs)
    with urllib.request.urlopen(req, timeout=timeout) as resp:
        return resp.read()


def http_get_text(url: str, headers: dict[str, str] | None = None, timeout: int = 20) -> str:
    return http_get_bytes(url, headers=headers, timeout=timeout).decode("utf-8", errors="replace")


def http_get_json(url: str, headers: dict[str, str] | None = None, timeout: int = 20):
    return json.loads(http_get_text(url, headers=headers, timeout=timeout))


def write_feed(filename: str, payload: dict) -> None:
    if not payload or payload.get("ok") is False:
        return
    out = FEEDS_DIR / filename
    out.write_text(json.dumps(payload, separators=(",", ":"), ensure_ascii=False), encoding="utf-8")
    print(f"  OK {filename} ({out.stat().st_size / 1024:.1f} KB)")


def safe_run(name: str, fn):
    try:
        fn()
    except Exception as exc:
        print(f"  WARN {name}: {exc}")


def refresh_twni_and_cams():
    cj = http.cookiejar.CookieJar()
    opener = urllib.request.build_opener(urllib.request.HTTPCookieProcessor(cj))
    opener.addheaders = [("User-Agent", UA)]

    with opener.open("https://www.trafficwatchni.com/twni/", timeout=20) as resp:
        html = resp.read().decode("utf-8", errors="replace")

    csrf_m = re.search(r'<meta\s+name="_csrf"\s+content="([^"]+)"', html)
    hdr_m = re.search(r'<meta\s+name="_csrf_header"\s+content="([^"]+)"', html)
    if not csrf_m:
        raise RuntimeError("No CSRF token from TrafficWatchNI")
    csrf = csrf_m.group(1)
    csrf_hdr = hdr_m.group(1) if hdr_m else "X-CSRF-TOKEN"

    body = urllib.parse.urlencode(
        {"selectedTypes": "CCTV_CAMERAS,INCIDENTS,ROAD_WORKS,EVENTS,JOURNEY_TIMES,CURRENT_SPEEDS,MESSAGE_SIGNS,WEATHER"}
    ).encode("utf-8")
    req = urllib.request.Request(
        "https://www.trafficwatchni.com/twni/map/mapData",
        data=body,
        headers={csrf_hdr: csrf, "X-Requested-With": "XMLHttpRequest", "Content-Type": "application/x-www-form-urlencoded"},
    )
    with opener.open(req, timeout=25) as resp:
        md = json.loads(resp.read().decode("utf-8")).get("mapData", {})

    cameras = []
    for c in md.get("CCTV_CAMERAS") or []:
        if c.get("latitude") is None or c.get("longitude") is None:
            continue
        lat, lon = float(c["latitude"]), float(c["longitude"])
        if in_northern_ireland(lat, lon):
            cameras.append({"id": str(c.get("id")), "lat": lat, "lon": lon, "name": c.get("summary", ""), "distanceMiles": dist_miles(CENTER_LAT, CENTER_LON, lat, lon)})

    roadworks = []
    for r in md.get("ROAD_WORKS") or []:
        if r.get("latitude") is None or r.get("longitude") is None:
            continue
        lat, lon = float(r["latitude"]), float(r["longitude"])
        if in_northern_ireland(lat, lon):
            det = r.get("details") or {}
            roadworks.append({
                "id": str(r.get("id")), "lat": lat, "lon": lon, "summary": r.get("summary", ""),
                "lastUpdated": r.get("lastUpdated", ""), "severity": det.get("severity", "Unknown"),
                "delays": det.get("delays", ""), "location": det.get("location", ""),
                "start": det.get("start", ""), "end": det.get("end", ""),
                "workCarriedOutBy": det.get("workCarriedOutBy", ""), "distanceMiles": dist_miles(CENTER_LAT, CENTER_LON, lat, lon),
            })

    incidents = [
        {"id": str(i.get("id")), "lat": float(i["latitude"]), "lon": float(i["longitude"]), "summary": i.get("summary", ""), "lastUpdated": i.get("lastUpdated", ""), "distanceMiles": dist_miles(CENTER_LAT, CENTER_LON, float(i["latitude"]), float(i["longitude"]))}
        for i in (md.get("INCIDENTS") or [])
        if i.get("latitude") is not None and i.get("longitude") is not None and in_northern_ireland(float(i["latitude"]), float(i["longitude"]))
    ]

    journeys = []
    for j in md.get("JOURNEY_TIMES") or []:
        if j.get("latitude") is None or j.get("longitude") is None:
            continue
        lat, lon = float(j["latitude"]), float(j["longitude"])
        if in_northern_ireland(lat, lon):
            det = j.get("details") or {}
            journeys.append({"lat": lat, "lon": lon, "summary": j.get("summary", ""), "lastUpdated": j.get("lastUpdated", ""), "timeMins": det.get("timeMins", ""), "from": det.get("from", ""), "to": det.get("to", ""), "distanceMiles": dist_miles(CENTER_LAT, CENTER_LON, lat, lon)})

    signs = []
    total_signs = 0
    for m in md.get("MESSAGE_SIGNS") or []:
        if m.get("latitude") is None or m.get("longitude") is None:
            continue
        lat, lon = float(m["latitude"]), float(m["longitude"])
        if in_northern_ireland(lat, lon):
            total_signs += 1
            msg = ((m.get("details") or {}).get("message") or "").strip()
            is_act = bool(msg and msg != "Sign not set")
            if is_act or len(signs) < 60:
                signs.append({"lat": lat, "lon": lon, "summary": m.get("summary", ""), "message": msg or "Sign not set", "isActive": is_act, "lastUpdated": m.get("lastUpdated", "")})

    wx_stations = [
        {"id": str(w.get("id")), "lat": float(w["latitude"]), "lon": float(w["longitude"]), "name": (w.get("details") or {}).get("LocationDescription", f"Station {w.get('id')}")}
        for w in (md.get("WEATHER") or [])
        if w.get("latitude") is not None and w.get("longitude") is not None and in_northern_ireland(float(w["latitude"]), float(w["longitude"]))
    ]

    write_feed("twni.json", {
        "ok": True, "source": "TrafficWatchNI (DfI Roads)", "fetchedAt": utc_now_iso(),
        "totalSignsInRadius": total_signs, "cameras": cameras, "roadworks": roadworks,
        "incidents": incidents, "events": [], "journeyTimes": journeys,
        "currentSpeeds": [], "messageSigns": signs, "weatherStations": wx_stations,
    })

    targets = [(54.4948, -6.2089, 6), (54.5162, -6.0580, 6), (54.5973, -5.9301, 8), (54.3500, -6.3000, 4)]
    chosen: list[str] = []
    seen = set()
    for tlat, tlon, take in targets:
        nearest = sorted(cameras, key=lambda c: dist_miles(tlat, tlon, c["lat"], c["lon"]))[:take]
        for c in nearest:
            if c["id"] not in seen and len(chosen) < 24:
                seen.add(c["id"])
                chosen.append(c["id"])

    saved_ids = []
    for cid in chosen:
        try:
            with opener.open(f"https://www.trafficwatchni.com/twni/cameras/cctvMapPopup?id={cid}", timeout=12) as resp:
                pop = resp.read().decode("utf-8", errors="replace")
            jm = re.search(r'(https://cctv\.trafficwatchni\.com/[^"\'\?\s<>]+\.jpg)', pop)
            if not jm:
                continue
            img_url = f"{jm.group(1)}?cache={int(time.time() * 1000)}"
            jpg_bytes = http_get_bytes(img_url, headers={"Referer": "https://www.trafficwatchni.com/"}, timeout=12)
            if len(jpg_bytes) > 1000:
                (CAMS_DIR / f"{cid}.jpg").write_bytes(jpg_bytes)
                saved_ids.append(cid)
        except Exception as exc:
            print(f"  WARN cam {cid}: {exc}")

    if saved_ids:
        write_feed("cams_manifest.json", {"ok": True, "fetchedAt": utc_now_iso(), "basePath": "data/cams", "ids": saved_ids})


def refresh_trains():
    xml_txt = http_get_text("https://api.irishrail.ie/realtime/realtime.asmx/getCurrentTrainsXML")
    root = ET.fromstring(xml_txt)
    ns = {"ir": "http://api.irishrail.ie/realtime/"}
    items = []
    for node in root.findall("ir:objTrainPositions", ns):
        lat_s = (node.findtext("ir:TrainLatitude", default="", namespaces=ns) or "").strip()
        lon_s = (node.findtext("ir:TrainLongitude", default="", namespaces=ns) or "").strip()
        if not lat_s or not lon_s:
            continue
        lat, lon = float(lat_s), float(lon_s)
        if lat == 0 or lon == 0 or not in_northern_ireland(lat, lon):
            continue
        items.append({
            "code": node.findtext("ir:TrainCode", default="", namespaces=ns),
            "status": node.findtext("ir:TrainStatus", default="", namespaces=ns),
            "lat": lat, "lon": lon,
            "direction": node.findtext("ir:Direction", default="", namespaces=ns),
            "message": (node.findtext("ir:PublicMessage", default="", namespaces=ns) or "").replace("\n", " · ").strip(),
            "date": node.findtext("ir:TrainDate", default="", namespaces=ns),
            "distanceMiles": dist_miles(CENTER_LAT, CENTER_LON, lat, lon),
        })
    write_feed("trains.json", {"ok": True, "source": "NI Cross-Border Rail Realtime XML", "fetchedAt": utc_now_iso(), "count": len(items), "items": items})


def refresh_aircraft():
    items = []
    feed_source = "ADS-B Live Airspace (250nm around NI)"
    sources = [
        ("adsb.lol Live (250nm)", "https://api.adsb.lol/v2/point/54.63/-6.65/250"),
        ("adsb.fi Live (250nm)", "https://opendata.adsb.fi/api/v2/lat/54.63/lon/-6.65/dist/250"),
    ]
    for name, url in sources:
        try:
            data = http_get_json(url, timeout=15)
            raw_list = data.get("ac") or data.get("aircraft") or []
            if raw_list:
                feed_source = name
                for ac in raw_list:
                    lat = ac.get("lat")
                    lon = ac.get("lon")
                    if lat is None or lon is None:
                        continue
                    ac_type = str(ac.get("t") or "").strip().upper()
                    cat = str(ac.get("category") or "").strip().upper()
                    if ac_type in ("TWR", "GND", "VEH") or cat in ("C1", "C2", "C3"):
                        continue
                    alt_raw = ac.get("alt_baro")
                    if alt_raw is None or str(alt_raw).strip().lower() == "ground":
                        continue
                    try:
                        alt_ft = round(float(alt_raw))
                    except (TypeError, ValueError):
                        continue
                    if alt_ft <= 0:
                        continue
                    reg = str(ac.get("r") or "").strip()
                    hx = str(ac.get("hex") or "").strip().upper()
                    flt = str(ac.get("flight") or "").strip()
                    callsign = flt or reg or hx
                    items.append({
                        "icao24": hx,
                        "callsign": callsign,
                        "registration": reg,
                        "aircraftType": ac_type,
                        "description": str(ac.get("desc") or ""),
                        "originCountry": reg or "ADS-B Live",
                        "lat": float(lat),
                        "lon": float(lon),
                        "altFeet": alt_ft,
                        "verticalFpm": int(ac.get("baro_rate") or 0),
                        "onGround": False,
                        "speedKnots": round(float(ac.get("gs") or 0)),
                        "heading": round(float(ac.get("track") or 0)),
                        "squawk": str(ac.get("squawk") or ""),
                        "distanceMiles": dist_miles(CENTER_LAT, CENTER_LON, float(lat), float(lon)),
                    })
                if items:
                    break
        except Exception as exc:
            print(f"  WARN aircraft source {name}: {exc}")

    if not items:
        try:
            data = http_get_json("https://opensky-network.org/api/states/all?lamin=51.50&lomin=-11.00&lamax=57.50&lomax=-2.00")
            feed_source = "OpenSky Network ADS-B (250nm Fallback)"
            for s in data.get("states") or []:
                if not s or len(s) < 11 or s[5] is None or s[6] is None or bool(s[8]):
                    continue
                lon, lat = float(s[5]), float(s[6])
                alt_ft = round(float(s[7] or 0) * 3.28084)
                if alt_ft <= 0:
                    continue
                items.append({
                    "icao24": s[0],
                    "callsign": (s[1] or s[0] or "").strip(),
                    "registration": "",
                    "aircraftType": "",
                    "description": "",
                    "originCountry": s[2] or "",
                    "lat": lat, "lon": lon,
                    "altFeet": alt_ft,
                    "verticalFpm": round(float(s[11] or 0) * 196.85) if len(s) > 11 and s[11] is not None else 0,
                    "onGround": False,
                    "speedKnots": round(float(s[9] or 0) * 1.94384),
                    "heading": round(float(s[10] or 0)),
                    "squawk": "",
                    "distanceMiles": dist_miles(CENTER_LAT, CENTER_LON, lat, lon),
                })
        except Exception as exc:
            print(f"  WARN aircraft OpenSky fallback: {exc}")

    write_feed("aircraft.json", {"ok": True, "source": feed_source, "fetchedAt": utc_now_iso(), "count": len(items), "items": items})


def refresh_bikes():
    items = []
    info = http_get_json("https://beryl-gbfs-production.web.app/v2_2/Belfast/station_information.json")
    status = http_get_json("https://beryl-gbfs-production.web.app/v2_2/Belfast/station_status.json")
    smap = {str(s["station_id"]): s for s in status.get("data", {}).get("stations", [])}
    for st in info.get("data", {}).get("stations", []):
        sid = str(st["station_id"])
        s = smap.get(sid, {})
        cap = int(st.get("capacity") or 0)
        ba = int(s.get("num_bikes_available") or 0)
        da = int(s.get("num_docks_available") if s.get("num_docks_available") is not None else max(0, cap - ba))
        if cap == 0:
            cap = ba + da
        lat, lon = float(st["lat"]), float(st["lon"])
        items.append({
            "id": f"belfast_{sid}", "network": "Belfast Bikes", "name": st.get("name", ""),
            "lat": lat, "lon": lon, "capacity": cap, "bikesAvailable": ba, "docksAvailable": da,
            "activityPct": round((da / cap) * 100) if cap > 0 else 0,
            "isRenting": bool(s.get("is_renting", True)), "distanceMiles": dist_miles(CENTER_LAT, CENTER_LON, lat, lon),
        })
    write_feed("bikes.json", {"ok": True, "source": "Belfast Bikes GBFS (Northern Ireland)", "fetchedAt": utc_now_iso(), "count": len(items), "items": items})


def refresh_fuel():
    sources = [
        ("Asda", "https://storelocator.asda.com/fuel_prices_data.json"),
        ("Tesco", "https://www.tesco.com/fuel_prices/fuel_prices_data.json"),
        ("Esso", "https://fuelprices.esso.co.uk/latestdata.json"),
    ]
    items = []
    e10_vals, b7_vals = [], []
    brand_stats: dict[str, dict] = {}
    for bname, url in sources:
        try:
            data = http_get_json(url)
            for st in data.get("stations") or []:
                loc = st.get("location") or {}
                if loc.get("latitude") is None or loc.get("longitude") is None:
                    continue
                lat, lon = float(loc["latitude"]), float(loc["longitude"])
                if not in_northern_ireland(lat, lon):
                    continue
                d = dist_miles(CENTER_LAT, CENTER_LON, lat, lon)
                pr = st.get("prices") or {}
                e10 = round(float(pr["E10"]), 1) if pr.get("E10") else None
                b7 = round(float(pr["B7"]), 1) if pr.get("B7") else None
                e5 = round(float(pr["E5"]), 1) if pr.get("E5") else None
                brand = st.get("brand") or bname
                items.append({
                    "id": str(st.get("site_id", "")), "brand": brand, "address": st.get("address", ""),
                    "postcode": st.get("postcode", ""), "lat": lat, "lon": lon, "e10": e10, "b7": b7, "e5": e5, "distanceMiles": d,
                })
                bs = brand_stats.setdefault(brand, {"count": 0, "e10": [], "b7": []})
                bs["count"] += 1
                if e10 and e10 > 50:
                    e10_vals.append(e10)
                    bs["e10"].append(e10)
                if b7 and b7 > 50:
                    b7_vals.append(b7)
                    bs["b7"].append(b7)
        except Exception as exc:
            print(f"  WARN fuel {bname}: {exc}")

    if items:
        write_feed("fuel.json", {
            "ok": True, "source": "UK Road Fuel Open Data (Northern Ireland)", "fetchedAt": utc_now_iso(), "count": len(items),
            "summary": {
                "avgE10": round(sum(e10_vals) / len(e10_vals), 1) if e10_vals else None,
                "minE10": min(e10_vals) if e10_vals else None,
                "maxE10": max(e10_vals) if e10_vals else None,
                "avgB7": round(sum(b7_vals) / len(b7_vals), 1) if b7_vals else None,
                "minB7": min(b7_vals) if b7_vals else None,
                "maxB7": max(b7_vals) if b7_vals else None,
                "brandAverages": [
                    {"brand": k, "count": v["count"], "avgE10": round(sum(v["e10"]) / len(v["e10"]), 1) if v["e10"] else None, "avgB7": round(sum(v["b7"]) / len(v["b7"]), 1) if v["b7"] else None}
                    for k, v in brand_stats.items()
                ],
            },
            "items": items,
        })


def refresh_markets():
    tickers = [
        ("TSCO.L", "Tesco", "Supermarkets & Fuel", "Lisburn (Bentrim Rd), Belfast, Craigavon, Banbridge", 54.5142, -6.0402),
        ("SBRY.L", "Sainsbury's", "Supermarkets & Fuel", "Sprucefield Lisburn, Belfast, Craigavon, Dungannon", 54.4963, -6.0598),
        ("MKS.L", "Marks & Spencer", "Food & Retail", "Sprucefield Lisburn, Donegall Pl Belfast, Foyleside Derry", 54.4958, -6.0604),
        ("NXT.L", "Next", "Fashion & Home Retail", "Sprucefield, Bow St Mall Lisburn, Victoria Sq Belfast", 54.4960, -6.0592),
        ("GRG.L", "Greggs", "Food-to-Go & Forecourts", "Lisburn, Belfast, NI Service Stations", 54.5117, -6.0468),
        ("BME.L", "B&M Retail", "Discount Retail", "Lisburn, Belfast, Lurgan, Portadown", 54.5150, -6.0450),
        ("JD.L", "JD Sports", "Apparel Retail", "Bow St Mall Lisburn, Victoria Sq Belfast, Derry", 54.5985, -5.9254),
        ("CURY.L", "Currys", "Consumer Electronics", "Sprucefield Lisburn, Boucher Rd Belfast, Newry", 54.5765, -5.9636),
        ("BP.L", "BP Forecourts", "Fuel & Forecourt Convenience", "1 Glenavy Rd Moira (SPAR/Subway/BP) & NI network", 54.4948, -6.2089),
        ("DNLM.L", "Dunelm", "Homewares Retail", "Boucher Road Belfast & regional parks", 54.5742, -5.9675),
        ("RYA.IR", "Ryanair", "Regional Aviation", "Belfast International Airport & Derry Airport", 54.6575, -6.2158),
        ("EZJ.L", "easyJet", "Regional Aviation", "Belfast International & Belfast City Airports", 54.6575, -6.2158),
    ]
    items = []
    over = under = par = 0
    s1y = s12m = 0.0
    for sym, name, sector, loc, lat, lon in tickers:
        try:
            d = http_get_json(f"https://query1.finance.yahoo.com/v8/finance/chart/{sym}?range=2y&interval=1mo")
            res = d["chart"]["result"][0]
            meta = res["meta"]
            ts = res.get("timestamp") or []
            closes = res["indicators"]["quote"][0]["close"]
            pts = [
                {"date": dt.datetime.fromtimestamp(t, dt.timezone.utc).strftime("%Y-%m"), "close": round(float(c), 2)}
                for t, c in zip(ts, closes) if c is not None
            ]
            if len(pts) < 3:
                continue
            cur = float(meta.get("regularMarketPrice") or pts[-1]["close"])
            n = len(pts)
            p1m = pts[max(0, n - 2)]["close"]
            p3m = pts[max(0, n - 4)]["close"]
            p6m = pts[max(0, n - 7)]["close"]
            p1y = pts[max(0, n - 13)]["close"]
            avg12 = sum(p["close"] for p in pts[max(0, n - 12):]) / min(12, n)
            c1m = round(((cur - p1m) / p1m) * 100, 2) if p1m else 0
            c3m = round(((cur - p3m) / p3m) * 100, 2) if p3m else 0
            c6m = round(((cur - p6m) / p6m) * 100, 2) if p6m else 0
            c1y = round(((cur - p1y) / p1y) * 100, 2) if p1y else 0
            vs12 = round(((cur - avg12) / avg12) * 100, 2) if avg12 else 0
            status = "OVERPERFORMING" if vs12 >= 5.0 else ("UNDERPERFORMING" if vs12 <= -5.0 else "ON PAR")
            if status == "OVERPERFORMING":
                over += 1
            elif status == "UNDERPERFORMING":
                under += 1
            else:
                par += 1
            s1y += c1y
            s12m += vs12
            items.append({
                "symbol": sym, "name": name, "sector": sector, "localPresence": loc, "lat": lat, "lon": lon,
                "currency": meta.get("currency", ""), "currentPrice": round(cur, 2), "avg12m": round(avg12, 2),
                "change1mPct": c1m, "change3mPct": c3m, "change6mPct": c6m, "change1yPct": c1y,
                "vs12mAvgPct": vs12, "performanceStatus": status, "history": pts[-15:],
            })
        except Exception as exc:
            print(f"  WARN market {sym}: {exc}")

    if items:
        write_feed("markets.json", {
            "ok": True, "source": "Yahoo Finance 2Y Monthly Benchmarks (NI Companies)", "fetchedAt": utc_now_iso(), "count": len(items),
            "summary": {
                "overperforming": over, "underperforming": under, "onPar": par,
                "avg1yPct": round(s1y / len(items), 2), "avgVs12mPct": round(s12m / len(items), 2),
            },
            "items": items,
        })


def refresh_businesses():
    queries = [
        (54.5060, -6.1865, 2, "maghaberry"),
        (54.4950, -6.2093, 2, "subway"),
        (54.5162, -6.0580, 4, "lisburn"),
        (54.5973, -5.9301, 3, "belfast"),
    ]
    seen = set()
    items = []
    type_counts: dict[str, int] = {}
    hdrs = {"x-api-version": "2", "Accept": "application/json"}
    for qlat, qlon, rad, zone in queries:
        res = http_get_json(f"https://api.ratings.food.gov.uk/Establishments?latitude={qlat}&longitude={qlon}&maxDistanceLimit={rad}&pageSize=250", headers=hdrs)
        for est in res.get("establishments") or []:
            fid = str(est.get("FHRSID"))
            if fid in seen:
                continue
            geo = est.get("geocode") or {}
            if not geo.get("latitude") or not geo.get("longitude"):
                continue
            lat, lon = float(geo["latitude"]), float(geo["longitude"])
            if not in_northern_ireland(lat, lon):
                continue
            seen.add(fid)
            bt = est.get("BusinessType", "")
            type_counts[bt] = type_counts.get(bt, 0) + 1
            addr = ", ".join([p for p in [est.get("AddressLine1"), est.get("AddressLine2"), est.get("AddressLine3"), est.get("PostCode")] if p])
            items.append({
                "id": fid, "name": est.get("BusinessName", ""), "type": bt, "zone": zone,
                "address": addr, "postcode": est.get("PostCode", ""), "rating": str(est.get("RatingValue", "")),
                "ratingDate": est.get("RatingDate", ""), "localAuthority": est.get("LocalAuthorityName", ""),
                "lat": lat, "lon": lon, "distanceMiles": dist_miles(CENTER_LAT, CENTER_LON, lat, lon),
            })
    if items:
        tsum = [{"type": k, "count": v} for k, v in sorted(type_counts.items(), key=lambda x: x[1], reverse=True)]
        write_feed("businesses.json", {"ok": True, "source": "UK FSA FHRS Registry (NI)", "fetchedAt": utc_now_iso(), "count": len(items), "typeSummary": tsum, "items": items})


def write_feeds_bundle():
    bundle_map = [
        ("twni", "twni.json"),
        ("camsManifest", "cams_manifest.json"),
        ("bikes", "bikes.json"),
        ("trains", "trains.json"),
        ("aircraft", "aircraft.json"),
        ("carparks", "carparks.json"),
        ("weather", "weather.json"),
        ("markets", "markets.json"),
        ("fuel", "fuel.json"),
        ("businesses", "businesses.json"),
        ("rivers", "rivers.json"),
        ("niweather", "niweather.json"),
        ("airquality", "airquality.json"),
        ("grid", "grid.json"),
        ("cni", "cni.json"),
    ]
    parts = []
    for key, fname in bundle_map:
        fpath = FEEDS_DIR / fname
        if fpath.is_file():
            raw = fpath.read_text(encoding="utf-8").strip()
            if raw:
                parts.append(f'"{key}":{raw.replace("</", "<\\/")}')
    body = "{" + ",".join(parts) + "}"
    out = FEEDS_DIR / "feeds-bundle.js"
    out.write_text(f"window.STATUS_STATIC_FEEDS={body};", encoding="utf-8")
    print(f"  OK feeds-bundle.js ({out.stat().st_size / 1024:.1f} KB)")

    guarded = f"if(!window.STATUS_STATIC_FEEDS){{window.STATUS_STATIC_FEEDS={body};}}"
    (ROOT / "feeds-bundle.js").write_text(guarded, encoding="utf-8")

    hm_path = ROOT / "heatmaps-data.js"
    if hm_path.is_file():
        hm_txt = hm_path.read_text(encoding="utf-8")
        start_marker = "// === EMBEDDED_STATIC_FEEDS_START ==="
        end_marker = "// === EMBEDDED_STATIC_FEEDS_END ==="
        idx = hm_txt.find(start_marker)
        base = (hm_txt[:idx] if idx >= 0 else hm_txt).rstrip()
        hm_path.write_text(f"{base}\n\n{start_marker}\n{guarded}\n{end_marker}\n", encoding="utf-8")


def main():
    print(f"STATUS NI Feed Refresh started @ {utc_now_iso()}")
    safe_run("TWNI+Cams", refresh_twni_and_cams)
    safe_run("Trains", refresh_trains)
    safe_run("Aircraft", refresh_aircraft)
    safe_run("Bikes", refresh_bikes)
    safe_run("Fuel", refresh_fuel)
    safe_run("Markets", refresh_markets)
    safe_run("Businesses", refresh_businesses)
    safe_run("FeedsBundle", write_feeds_bundle)
    print("Done.")


if __name__ == "__main__":
    main()
