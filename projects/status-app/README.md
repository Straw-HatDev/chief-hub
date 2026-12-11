# STATUS — Northern Ireland Live Regional Activity, Camera & Retail Intelligence

A free, interactive live operations & intelligence dashboard scoped strictly to **Northern Ireland**, with quick-zoom tabs for **NI Overview**, **Maghaberry**, **Lisburn**, **Belfast**, and **Subway (`SPAR / 1 Glenavy Road, Moira`)**, plus 5 live intelligence modules.

---

## How to Host on GitHub Pages (Free Live Website)

1. Create a new **public** repository on [GitHub](https://github.com/new) (e.g., `status-app`).
2. Push this folder via Git CLI (or unzip `STATUS-github-ready.zip` and upload all files including `.github/` and `.nojekyll`):
   ```bash
   git init
   git add .
   git commit -m "Initial STATUS NI deployment"
   git branch -M main
   git remote add origin https://github.com/<your-username>/<your-repo>.git
   git push -u origin main
   ```
3. Go to **Settings → Pages → Build and deployment → Source** → select **Deploy from a branch** → **`main`** → **`/ (root)`** → **Save**.
4. Open **Actions → Update STATUS Live Regional Feeds → Enable workflow** so GitHub refreshes non-CORS feeds every **15 minutes** for free.
5. Open your live site at `https://<your-username>.github.io/<your-repo>/`.

---

## Northern Ireland Data Sources Connected

- **TrafficWatchNI (DfI Roads):** 145 NI CCTV cameras, roadworks, incidents, journey times, VMS signs & road weather stations.
- **Belfast Bikes GBFS:** Live minute-by-minute dock & bike utilization across Belfast.
- **OpenDataNI (6 NI Council Car Park Registries):** Lisburn & Castlereagh, Greater Belfast Park & Rides, Causeway Coast & Glens, Ards & North Down, Antrim & Newtownabbey, and Mid Ulster.
- **NI Fuel & Shops:** Live Asda/Tesco/Esso forecourt pricing in NI + UK FSA local shop & business registry around Moira, Maghaberry, Lisburn, and Belfast.
- **NI Airspace & Rail:** OpenSky ADS-B aircraft and cross-border rail filtered strictly to Northern Ireland.
- **Live Environmental & Grid Feeds:** Open-Meteo NI town weather, 14-day NI NO₂/PM2.5 baselines, 8 NI river discharge gauges (`Lagan`, `Foyle`, `Erne`, `Bann`, `Newry`, `Blackwater`), RainViewer 10-min radar, NASA GIBS daily satellite, and UK National Grid live generation mix.
- **Company Performance:** 12 public retailers, forecourts, and airlines operating in Northern Ireland compared against 1M/3M/1Y & 12-month averages.
