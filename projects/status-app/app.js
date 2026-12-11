// STATUS — Northern Ireland Live Activity, Camera & Retail Intelligence Frontend

const LISBURN_CENTER = [54.5162, -6.0580];
const NI_CENTER = [54.63, -6.65];
const NI_BORDER_POLYGON = [
  [54.04, -5.98], [54.15, -5.88], [54.32, -5.54], [54.46, -5.42],
  [54.67, -5.52], [54.88, -5.78], [55.23, -6.08], [55.27, -6.54],
  [55.25, -6.68], [55.20, -6.97], [55.04, -7.33], [54.83, -7.49],
  [54.71, -7.66], [54.48, -8.19], [54.28, -7.90], [54.14, -7.58],
  [54.22, -7.20], [54.40, -6.97], [54.21, -6.72], [54.06, -6.62]
];

const ZONES = {
  overview: {
    id: 'overview',
    title: 'Northern Ireland Overview',
    coordsLabel: 'All 6 Counties · Northern Ireland',
    center: NI_CENTER,
    zoom: 9,
    radiusFilterMiles: 70,
    weatherKey: 'lisburn'
  },
  subway: {
    id: 'subway',
    title: 'Subway (SPAR · 1 Glenavy Rd)',
    coordsLabel: '54.4950°N, 6.2093°W · Moira BT67 0LT',
    center: [54.4950, -6.2093],
    zoom: 17,
    radiusFilterMiles: 5,
    weatherKey: 'subway',
    highlightNotice: true
  }
};

const NI_PLACES = [
  { name: 'Maghaberry', sub: 'Village, Lisburn & Castlereagh', lat: 54.5060, lon: -6.1865, zoom: 15 },
  { name: 'SPAR / Subway / BP (1 Glenavy Rd)', sub: 'Moira, BT67 0LT', lat: 54.4950, lon: -6.2093, zoom: 17, zoneId: 'subway' },
  { name: 'Moira', sub: 'Village & Station, County Down / Antrim', lat: 54.4820, lon: -6.2240, zoom: 15 },
  { name: 'Lisburn', sub: 'City Centre, County Antrim / Down', lat: 54.5162, lon: -6.0580, zoom: 14 },
  { name: 'Belfast', sub: 'City Centre, Belfast', lat: 54.5973, lon: -5.9301, zoom: 13 },
  { name: 'Derry / Londonderry', sub: 'City Centre, County Londonderry', lat: 54.9966, lon: -7.3086, zoom: 13 },
  { name: 'Bangor', sub: 'North Down Coast', lat: 54.6536, lon: -5.6689, zoom: 14 },
  { name: 'Newry', sub: 'City Centre, Down / Armagh', lat: 54.1751, lon: -6.3402, zoom: 14 },
  { name: 'Craigavon', sub: 'Central Craigavon, Armagh', lat: 54.4470, lon: -6.3870, zoom: 14 },
  { name: 'Lurgan', sub: 'Town Centre, Armagh', lat: 54.4647, lon: -6.3326, zoom: 14 },
  { name: 'Portadown', sub: 'Town Centre, Armagh', lat: 54.4237, lon: -6.4472, zoom: 14 },
  { name: 'Antrim', sub: 'Town Centre, County Antrim', lat: 54.7186, lon: -6.2206, zoom: 14 },
  { name: 'Ballymena', sub: 'Town Centre, County Antrim', lat: 54.8636, lon: -6.2764, zoom: 14 },
  { name: 'Coleraine', sub: 'Town Centre, Causeway Coast', lat: 55.1326, lon: -6.6680, zoom: 14 },
  { name: 'Portrush', sub: 'North Coast, Antrim', lat: 55.2044, lon: -6.6525, zoom: 14 },
  { name: 'Carrickfergus', sub: 'Town Centre, County Antrim', lat: 54.7158, lon: -5.8058, zoom: 14 },
  { name: 'Newtownards', sub: 'Town Centre, County Down', lat: 54.5916, lon: -5.6914, zoom: 14 },
  { name: 'Newtownabbey', sub: 'Metro North, County Antrim', lat: 54.6752, lon: -5.9082, zoom: 14 },
  { name: 'Omagh', sub: 'Town Centre, County Tyrone', lat: 54.5997, lon: -7.3091, zoom: 14 },
  { name: 'Enniskillen', sub: 'Town Centre, County Fermanagh', lat: 54.3446, lon: -7.6317, zoom: 14 },
  { name: 'Armagh', sub: 'City Centre, County Armagh', lat: 54.3503, lon: -6.6528, zoom: 14 },
  { name: 'Banbridge', sub: 'Town Centre, County Down', lat: 54.3489, lon: -6.2704, zoom: 14 },
  { name: 'Larne', sub: 'Town & Port, County Antrim', lat: 54.8536, lon: -5.8235, zoom: 14 },
  { name: 'Dungannon', sub: 'Town Centre, County Tyrone', lat: 54.5034, lon: -6.7672, zoom: 14 },
  { name: 'Cookstown', sub: 'Town Centre, Mid Ulster', lat: 54.6435, lon: -6.7445, zoom: 14 },
  { name: 'Strabane', sub: 'Town Centre, County Tyrone', lat: 54.8237, lon: -7.4692, zoom: 14 },
  { name: 'Limavady', sub: 'Town Centre, County Londonderry', lat: 55.0510, lon: -6.9510, zoom: 14 },
  { name: 'Downpatrick', sub: 'Town Centre, County Down', lat: 54.3270, lon: -5.7145, zoom: 14 },
  { name: 'Newcastle', sub: 'Mourne Coast, County Down', lat: 54.2130, lon: -5.8895, zoom: 14 },
  { name: 'Holywood', sub: 'North Down Coast', lat: 54.6388, lon: -5.8390, zoom: 14 },
  { name: 'Hillsborough', sub: 'Royal Hillsborough, County Down', lat: 54.4622, lon: -6.0804, zoom: 15 },
  { name: 'Crumlin', sub: 'Village, County Antrim', lat: 54.6200, lon: -6.2125, zoom: 15 },
  { name: 'Glenavy', sub: 'Village, County Antrim', lat: 54.5880, lon: -6.2140, zoom: 15 },
  { name: 'Carryduff', sub: 'Town, County Down', lat: 54.5082, lon: -5.8895, zoom: 15 },
  { name: 'Magherafelt', sub: 'Town Centre, Mid Ulster', lat: 54.7565, lon: -6.6095, zoom: 14 },
  { name: 'Ballycastle', sub: 'North Coast, County Antrim', lat: 55.2045, lon: -6.2455, zoom: 14 }
];

const CNI_SECTORS = [
  { id: 'chemicals', label: 'Chemicals', color: '#a3e635', svg: '<path d="M9 3h6M10 3v5l-5 9a2 2 0 0 0 1.7 3h10.6A2 2 0 0 0 19 17l-5-9V3"/>' },
  { id: 'civil_nuclear', label: 'Civil Nuclear', color: '#facc15', svg: '<circle cx="12" cy="12" r="2.2"/><path d="M12 2a10 10 0 0 1 8.66 5l-4.33 2.5A5 5 0 0 0 12 7V2zM3.34 7A10 10 0 0 1 12 2v5a5 5 0 0 0-4.33 2.5L3.34 7zM12 22a10 10 0 0 1-8.66-5l4.33-2.5A5 5 0 0 0 12 17v5z"/>' },
  { id: 'communications', label: 'Communications', color: '#38bdf8', svg: '<path d="M12 12v9M8 21h8M12 8a1 1 0 1 0 0-2 1 1 0 0 0 0 2zM6.5 11.5a6.5 6.5 0 0 1 11 0M3.5 8.5a10.5 10.5 0 0 1 17 0"/>' },
  { id: 'data_centres', label: 'Data Centres', color: '#818cf8', svg: '<rect x="3" y="4" width="18" height="6" rx="1.5"/><rect x="3" y="14" width="18" height="6" rx="1.5"/><circle cx="7" cy="7" r="1"/><circle cx="7" cy="17" r="1"/>' },
  { id: 'defence', label: 'Defence', color: '#94a3b8', svg: '<path d="M12 2l8 4v6c0 5.2-3.4 9.6-8 11-4.6-1.4-8-5.8-8-11V6l8-4z"/>' },
  { id: 'emergency_services', label: 'Emergency Services', color: '#ef4444', svg: '<path d="M12 3v18M3 12h18"/>' },
  { id: 'energy', label: 'Energy', color: '#f59e0b', svg: '<path d="M13 2L4 14h7l-1 8 10-12h-7V2z"/>' },
  { id: 'finance', label: 'Finance', color: '#10b981', svg: '<path d="M3 10h18M5 10v8M9 10v8M15 10v8M19 10v8M2 20h20M12 3l10 5H2l10-5z"/>' },
  { id: 'food', label: 'Food', color: '#fb923c', svg: '<path d="M4 11h16a8 8 0 0 1-16 0zM9 11V5a3 3 0 0 1 6 0v6"/>' },
  { id: 'government', label: 'Government', color: '#c084fc', svg: '<path d="M3 21h18M4 10h16M6 10v8M10 10v8M14 10v8M18 10v8M12 3l9 5H3l9-5z"/>' },
  { id: 'health', label: 'Health', color: '#f43f5e', svg: '<rect x="4" y="4" width="16" height="16" rx="3"/><path d="M12 8v8M8 12h8"/>' },
  { id: 'space', label: 'Space', color: '#e879f9', svg: '<path d="M4.5 16.5c-1.5 1.26-2 5-2 5s3.74-.5 5-2c.71-.84.7-2.13-.09-2.91a2.18 2.18 0 0 0-2.91-.09z"/><path d="M12 15l-3-3a22 22 0 0 1 2-3.95A12.88 12.88 0 0 1 22 2c0 2.72-.78 7.5-6 11a22.35 22.35 0 0 1-4 2z"/>' },
  { id: 'transport', label: 'Transport', color: '#2dd4bf', svg: '<path d="M4 15l2-6h12l2 6v4H4v-4z"/><circle cx="7.5" cy="19.5" r="1.5"/><circle cx="16.5" cy="19.5" r="1.5"/>' },
  { id: 'water', label: 'Water', color: '#0ea5e9', svg: '<path d="M12 2.69l5.66 5.66a8 8 0 1 1-11.31 0z"/>' }
];
const CNI_SECTOR_BY_ID = Object.fromEntries(CNI_SECTORS.map(s => [s.id, s]));

const state = {
  mode: null,
  activeZone: 'overview',
  activeView: 'map',
  basemap: 'satellite',
  countdown: 60,
  inspectedLocation: null,
  searchResults: [],
  searchHighlight: -1,
  searchDebounce: null,
  searchController: null,
  data: {
    twni: null,
    camsManifest: null,
    bikes: null,
    trains: null,
    aircraft: null,
    carparks: null,
    weather: null,
    markets: null,
    fuel: null,
    businesses: null,
    rivers: null,
    niweather: null,
    airquality: null,
    grid: null,
    cni: null
  },
  feedStatus: {},
  modalCamera: null,
  modalCamTimer: null,
  carparkMarkersById: {},
  bizFilterChain: 'all',
  bizSearch: '',
  fuelSearch: '',
  camCorridor: 'moira',
  camSnapshots: {},
  camDeltas: {},
  riverSearch: ''
};

// Initialize Map centered on Northern Ireland
const map = L.map('map', {
  center: NI_CENTER,
  zoom: 9,
  zoomControl: false,
  preferCanvas: true
});
L.control.zoom({ position: 'bottomleft' }).addTo(map);

// Basemaps
const esriImagery = L.tileLayer(
  'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
  { maxZoom: 19, attribution: 'Esri World Imagery' }
);
const esriLabels = L.tileLayer(
  'https://server.arcgisonline.com/ArcGIS/rest/services/Reference/World_Boundaries_and_Places/MapServer/tile/{z}/{y}/{x}',
  { maxZoom: 19, pane: 'overlayPane', opacity: 0.9 }
);
const esriDarkBase = L.tileLayer(
  'https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Dark_Gray_Base/MapServer/tile/{z}/{y}/{x}',
  { maxNativeZoom: 16, maxZoom: 19, attribution: 'Esri Dark Gray Canvas' }
);
const esriDarkRef = L.tileLayer(
  'https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Dark_Gray_Reference/MapServer/tile/{z}/{y}/{x}',
  { maxNativeZoom: 16, maxZoom: 19, pane: 'overlayPane', opacity: 0.95 }
);
const osmStreet = L.tileLayer(
  'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',
  { maxZoom: 19, attribution: '&copy; OpenStreetMap contributors' }
);

esriImagery.addTo(map);
esriLabels.addTo(map);

// Northern Ireland Boundary & Lisburn Origin
L.polygon(NI_BORDER_POLYGON, {
  color: '#38bdf8',
  weight: 2,
  dashArray: '6 5',
  fillColor: '#38bdf8',
  fillOpacity: 0.04,
  interactive: false
}).addTo(map);

L.circleMarker(LISBURN_CENTER, {
  radius: 6,
  color: '#ffffff',
  weight: 2,
  fillColor: '#38bdf8',
  fillOpacity: 1
}).bindTooltip('Lisburn (Home Reference)').addTo(map);

// Dedicated Subway Target Pulse Ring
const subwayPin = L.marker([54.4950, -6.2093], {
  icon: L.divIcon({
    className: '',
    html: '<div class="subway-target-pin" title="SPAR / Subway · 1 Glenavy Rd, Moira"></div>',
    iconSize: [24, 24],
    iconAnchor: [12, 12]
  }),
  zIndexOffset: 900
}).bindTooltip('SPAR / Subway · 1 Glenavy Rd, Moira', {
  direction: 'top',
  offset: [0, -14],
  className: 'status-tooltip'
}).addTo(map);

function makeCluster(cls, size = 34) {
  return L.markerClusterGroup({
    maxClusterRadius: 44,
    iconCreateFunction: (cluster) => L.divIcon({
      html: `<div class="cluster-badge ${cls}" style="width:${size}px;height:${size}px;">${cluster.getChildCount()}</div>`,
      className: '',
      iconSize: [size, size]
    })
  });
}

// Overlay Layer Groups
const layers = {
  heatmap: null,
  specialHeatmaps: { homes: null, phones: null, wealth: null, business: null },
  cameras: makeCluster('cluster-cam', 34),
  carparks: makeCluster('cluster-park', 32),
  fuel: L.layerGroup(),
  airquality: L.layerGroup(),
  rivers: L.layerGroup(),
  businesses: makeCluster('cluster-biz', 32),
  bikes: makeCluster('cluster-bike', 30),
  trains: L.layerGroup(),
  aircraft: L.layerGroup(),
  roadworks: L.layerGroup(),
  journeys: L.layerGroup(),
  weatherSigns: L.layerGroup(),
  searchTarget: L.layerGroup().addTo(map),
  cniSectors: {},
  radar: null,
  satIr: null,
  gibs: null
};

// Default visible layers (all ON by default)
layers.cameras.addTo(map);
layers.carparks.addTo(map);
layers.fuel.addTo(map);
layers.businesses.addTo(map);
layers.airquality.addTo(map);
layers.rivers.addTo(map);
layers.bikes.addTo(map);
layers.trains.addTo(map);
layers.aircraft.addTo(map);
layers.roadworks.addTo(map);
layers.journeys.addTo(map);
layers.weatherSigns.addTo(map);
CNI_SECTORS.forEach(sec => {
  const grp = L.layerGroup().addTo(map);
  layers.cniSectors[sec.id] = grp;
});

// Helpers
function setText(id, val) {
  const el = document.getElementById(id);
  if (el) el.textContent = val;
}

function escapeHtml(str) {
  if (str === null || str === undefined) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function isInNorthernIreland(lat, lon) {
  if (isNaN(lat) || isNaN(lon)) return false;
  if (lat < 54.02 || lat > 55.32 || lon < -8.20 || lon > -5.40) return false;
  let inside = false;
  for (let i = 0, j = NI_BORDER_POLYGON.length - 1; i < NI_BORDER_POLYGON.length; j = i++) {
    const xi = NI_BORDER_POLYGON[i][0], yi = NI_BORDER_POLYGON[i][1];
    const xj = NI_BORDER_POLYGON[j][0], yj = NI_BORDER_POLYGON[j][1];
    const intersect = ((yi > lon) !== (yj > lon)) && (lat < (xj - xi) * (lon - yi) / ((yj - yi) || 1e-9) + xi);
    if (intersect) inside = !inside;
  }
  if (inside) return true;
  return NI_BORDER_POLYGON.some(([pLat, pLon]) => Math.hypot(lat - pLat, lon - pLon) <= 0.08);
}

function distMiles(lat1, lon1, lat2, lon2) {
  const R = 3958.7613;
  const dLat = (lat2 - lat1) * Math.PI / 180;
  const dLon = (lon2 - lon1) * Math.PI / 180;
  const a = Math.sin(dLat / 2) ** 2 +
    Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
    Math.sin(dLon / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(Math.max(0, 1 - a)));
}

function isLayerChecked(name) {
  const cb = document.querySelector(`input[data-layer="${name}"]`);
  return cb ? cb.checked : false;
}

function ensureLayerVisible(name) {
  if (name && name.startsWith('cni:')) {
    const secId = name.slice(4);
    const cb = document.querySelector(`input[data-cni-sector="${secId}"]`);
    if (cb && !cb.checked) cb.checked = true;
    const grp = layers.cniSectors[secId];
    if (grp && !map.hasLayer(grp)) map.addLayer(grp);
    return;
  }
  const cb = document.querySelector(`input[data-layer="${name}"]`);
  if (cb && !cb.checked) {
    cb.checked = true;
  }
  const layer = layers[name];
  if (layer && !map.hasLayer(layer)) {
    map.addLayer(layer);
  }
}

window.locateOnMap = function(lat, lon, zoom = 16, layerName = null) {
  switchView('map');
  if (layerName) ensureLayerVisible(layerName);
  map.flyTo([Number(lat), Number(lon)], zoom, { duration: 0.85 });
};

function setBasemap(mode) {
  state.basemap = mode;
  document.querySelectorAll('.base-btn').forEach(b => {
    b.classList.toggle('active', b.dataset.basemap === mode);
  });

  [esriImagery, esriLabels, esriDarkBase, esriDarkRef, osmStreet].forEach(l => {
    if (map.hasLayer(l)) map.removeLayer(l);
  });

  if (mode === 'satellite') {
    esriImagery.addTo(map);
    esriLabels.addTo(map);
  } else if (mode === 'dark') {
    esriDarkBase.addTo(map);
    esriDarkRef.addTo(map);
  } else {
    osmStreet.addTo(map);
  }
}

function weatherDescription(code) {
  const c = Number(code);
  if (c === 0) return 'Clear Sky';
  if (c <= 3) return 'Partly Cloudy / Overcast';
  if (c === 45 || c === 48) return 'Fog';
  if (c >= 51 && c <= 67) return 'Rain / Drizzle';
  if (c >= 71 && c <= 77) return 'Snow / Sleet';
  if (c >= 80 && c <= 82) return 'Rain Showers';
  if (c >= 95) return 'Thunderstorm';
  return 'Variable Conditions';
}

function formatTimeAgo(iso) {
  if (!iso) return '';
  const diffSec = Math.max(0, Math.round((Date.now() - new Date(iso).getTime()) / 1000));
  if (diffSec < 60) return `${diffSec}s ago`;
  const diffMin = Math.round(diffSec / 60);
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.round(diffMin / 60);
  return `${diffHr}h ago`;
}

function formatDelta(val, suffix = '%') {
  if (val === null || val === undefined || isNaN(val)) return '—';
  const n = Number(val);
  const sign = n > 0 ? '+' : '';
  return `${sign}${n.toFixed(1)}${suffix}`;
}

function deltaClass(val) {
  const n = Number(val);
  if (n > 1.5) return 'delta-pos';
  if (n < -1.5) return 'delta-neg';
  return 'delta-flat';
}

function buildSparklineSvg(values, strokeColor = '#38bdf8') {
  if (!values || values.length < 2) return '';
  const w = 220, h = 40, pad = 4;
  const min = Math.min(...values);
  const max = Math.max(...values);
  const span = Math.max(0.001, max - min);
  const pts = values.map((v, i) => {
    const x = pad + (i / (values.length - 1)) * (w - pad * 2);
    const y = h - pad - ((v - min) / span) * (h - pad * 2);
    return `${x.toFixed(1)},${y.toFixed(1)}`;
  }).join(' ');
  return `<svg class="sparkline-svg" viewBox="0 0 ${w} ${h}" preserveAspectRatio="none">
    <polyline fill="none" stroke="${strokeColor}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" points="${pts}" />
  </svg>`;
}

// Dual-Mode Detection & Direct Browser Fetchers (Local Server + GitHub Pages)
async function detectMode() {
  if (state.mode) return state.mode;
  const params = new URLSearchParams(window.location.search);
  if (params.get('mode') === 'static') {
    state.mode = 'static';
    return state.mode;
  }
  const host = window.location.hostname;
  if (host === '127.0.0.1' || host === 'localhost') {
    try {
      const ctrl = new AbortController();
      const timer = setTimeout(() => ctrl.abort(), 1500);
      const res = await fetch('/api/health', { cache: 'no-store', signal: ctrl.signal });
      clearTimeout(timer);
      if (res.ok) {
        state.mode = 'server';
        return state.mode;
      }
    } catch {}
  }
  state.mode = 'static';
  return state.mode;
}

function getLocalCheckins() {
  try {
    const raw = localStorage.getItem('status_checkins_v1');
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function saveLocalCheckin(entry) {
  const list = [entry, ...getLocalCheckins()].slice(0, 200);
  try {
    localStorage.setItem('status_checkins_v1', JSON.stringify(list));
  } catch {}
  return list;
}

function mergeLocalCheckinsIntoCarparks(cpData) {
  if (!cpData || !Array.isArray(cpData.items)) return cpData;
  const checkins = getLocalCheckins();
  if (!checkins.length) return cpData;
  const latestByLoc = {};
  checkins.forEach(ci => {
    if (ci.locationId && !latestByLoc[ci.locationId]) {
      latestByLoc[ci.locationId] = ci;
    }
  });
  cpData.items = cpData.items.map(cp => ({
    ...cp,
    latestCheckin: latestByLoc[cp.id] || cp.latestCheckin || null
  }));
  return cpData;
}

const STATIC_FEED_KEYS = [
  ['twni', 'TWNI'],
  ['camsManifest', 'CAMS'],
  ['bikes', 'BIKES'],
  ['trains', 'RAIL'],
  ['aircraft', 'ADSB'],
  ['carparks', 'PARKS'],
  ['weather', 'WX'],
  ['markets', 'MKTS'],
  ['fuel', 'FUEL'],
  ['businesses', 'FSA'],
  ['rivers', 'RIV'],
  ['niweather', 'NIWX'],
  ['airquality', 'AQ'],
  ['grid', 'GRID'],
  ['cni', 'CNI']
];

function hasFeedPayload(dataKey, data) {
  if (!data || data.ok === false) return false;
  if (dataKey === 'twni') {
    const total = (data.cameras?.length || 0) +
      (data.roadworks?.length || 0) +
      (data.journeyTimes?.length || 0) +
      (data.messageSigns?.length || 0) +
      (data.weatherStations?.length || 0);
    return total > 0;
  }
  if (['carparks', 'fuel', 'businesses', 'cni', 'bikes', 'airquality', 'rivers', 'niweather', 'markets', 'aircraft'].includes(dataKey)) {
    return Array.isArray(data.items) && data.items.length > 0;
  }
  return true;
}

function applyFeedData(dataKey, statusKey, incoming) {
  if (!incoming || incoming.ok === false) return false;
  const hasPayload = hasFeedPayload(dataKey, incoming);
  if (!hasPayload && state.data[dataKey] && hasFeedPayload(dataKey, state.data[dataKey])) {
    return false;
  }
  state.data[dataKey] = dataKey === 'carparks'
    ? mergeLocalCheckinsIntoCarparks({ ...incoming })
    : incoming;
  state.feedStatus[statusKey] = true;
  return true;
}

function seedFromStaticBundle() {
  const bundle = window.STATUS_STATIC_FEEDS;
  if (!bundle || typeof bundle !== 'object') return false;
  let seededAny = false;
  STATIC_FEED_KEYS.forEach(([dataKey, statusKey]) => {
    if (!state.data[dataKey] && bundle[dataKey]) {
      const entry = bundle[dataKey];
      state.data[dataKey] = dataKey === 'carparks'
        ? mergeLocalCheckinsIntoCarparks({ ...entry })
        : entry;
      state.feedStatus[statusKey] = entry.ok !== false;
      seededAny = true;
    }
  });
  if (seededAny) {
    try {
      renderMapLayers();
      renderFeedStatus();
      renderKpis();
    } catch (err) {
      console.error('Static seed render failed', err);
    }
  }
  return seededAny;
}

async function fetchJsonSafe(url, key, fallbackBundleKey = null) {
  const fallback = fallbackBundleKey ? window.STATUS_STATIC_FEEDS?.[fallbackBundleKey] : null;
  if (window.location.protocol === 'file:' && url.startsWith('./')) {
    if (fallback) {
      state.feedStatus[key] = fallback.ok !== false;
      return fallback;
    }
    state.feedStatus[key] = false;
    return null;
  }
  try {
    const res = await fetch(url, { cache: 'no-store' });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const json = await res.json();
    state.feedStatus[key] = json && json.ok !== false;
    return json;
  } catch {
    if (fallback) {
      state.feedStatus[key] = fallback.ok !== false;
      return fallback;
    }
    state.feedStatus[key] = false;
    return null;
  }
}

async function fetchWeatherDirect() {
  try {
    const zoneKeys = ['lisburn', 'maghaberry', 'belfast', 'subway'];
    const zones = {};
    const omUrl = 'https://api.open-meteo.com/v1/forecast?latitude=54.5162,54.5060,54.5973,54.4950&longitude=-6.0580,-6.1865,-5.9301,-6.2093&current=temperature_2m,wind_speed_10m,weather_code,cloud_cover';
    const [omRes, rvRes] = await Promise.allSettled([
      fetch(omUrl, { cache: 'no-store' }).then(r => r.json()),
      fetch('https://api.rainviewer.com/public/weather-maps.json', { cache: 'no-store' }).then(r => r.json())
    ]);
    if (omRes.status === 'fulfilled' && Array.isArray(omRes.value)) {
      zoneKeys.forEach((k, i) => {
        const cur = omRes.value[i]?.current;
        if (cur) {
          zones[k] = {
            temperatureC: cur.temperature_2m,
            windKmh: cur.wind_speed_10m,
            weatherCode: cur.weather_code,
            cloudCover: cur.cloud_cover,
            time: cur.time
          };
        }
      });
    }
    const rv = rvRes.status === 'fulfilled' ? rvRes.value : {};
    const pastR = rv?.radar?.past || [];
    const pastS = rv?.satellite?.infrared || [];
    const out = {
      ok: true,
      source: 'Open-Meteo & RainViewer (Live Browser)',
      fetchedAt: new Date().toISOString(),
      zones,
      rainviewer: {
        host: rv?.host || 'https://tilecache.rainviewer.com',
        radarPath: pastR.length ? pastR[pastR.length - 1].path : null,
        radarTime: pastR.length ? pastR[pastR.length - 1].time : null,
        satPath: pastS.length ? pastS[pastS.length - 1].path : null,
        satTime: pastS.length ? pastS[pastS.length - 1].time : null
      }
    };
    state.feedStatus.WX = true;
    return out;
  } catch {
    return fetchJsonSafe('./data/feeds/weather.json', 'WX', 'weather');
  }
}

async function fetchAirQualityDirect() {
  try {
    const hubs = [
      { id: 'maghaberry', name: 'Maghaberry', lat: 54.5060, lon: -6.1865 },
      { id: 'subway', name: 'Subway / Moira', lat: 54.4950, lon: -6.2093 },
      { id: 'lisburn', name: 'Lisburn', lat: 54.5162, lon: -6.0580 },
      { id: 'belfast', name: 'Belfast', lat: 54.5973, lon: -5.9301 },
      { id: 'craigavon', name: 'Craigavon / M1 West', lat: 54.4470, lon: -6.3870 },
      { id: 'newry', name: 'Newry / A1 Corridor', lat: 54.1751, lon: -6.3402 },
      { id: 'derry', name: 'Derry / Londonderry', lat: 54.9966, lon: -7.3086 },
      { id: 'enniskillen', name: 'Enniskillen / West NI', lat: 54.3446, lon: -7.6317 }
    ];
    const lats = hubs.map(h => h.lat).join(',');
    const lons = hubs.map(h => h.lon).join(',');
    const url = `https://air-quality-api.open-meteo.com/v1/air-quality?latitude=${lats}&longitude=${lons}&current=nitrogen_dioxide,pm2_5,pm10,european_aqi&hourly=nitrogen_dioxide,pm2_5&past_days=14&forecast_days=1`;
    const res = await fetch(url, { cache: 'no-store' });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const arr = await res.json();
    const items = [];
    hubs.forEach((h, i) => {
      const entry = arr[i];
      if (!entry?.current) return;
      const cur = entry.current;
      const hrTimes = entry.hourly?.time || [];
      const hrNo2 = entry.hourly?.nitrogen_dioxide || [];
      const hrPm = entry.hourly?.pm2_5 || [];
      let sumNo2 = 0, cntNo2 = 0, sumPm = 0, cntPm = 0;
      const buckets = {};
      const dayOrder = [];
      hrNo2.forEach((v, j) => {
        if (v !== null && v !== undefined) {
          sumNo2 += v; cntNo2++;
          const d = (hrTimes[j] || '').slice(0, 10);
          if (d) {
            if (!buckets[d]) { buckets[d] = { sum: 0, cnt: 0 }; dayOrder.push(d); }
            buckets[d].sum += v; buckets[d].cnt++;
          }
        }
        if (hrPm[j] !== null && hrPm[j] !== undefined) { sumPm += hrPm[j]; cntPm++; }
      });
      const avgNo2 = cntNo2 ? sumNo2 / cntNo2 : 1;
      const avgPm = cntPm ? sumPm / cntPm : 1;
      const liveNo2 = Number(cur.nitrogen_dioxide || 0);
      const livePm = Number(cur.pm2_5 || 0);
      const no2DeltaPct = Math.round(((liveNo2 - avgNo2) / Math.max(1, avgNo2)) * 1000) / 10;
      const pm25DeltaPct = Math.round(((livePm - avgPm) / Math.max(1, avgPm)) * 1000) / 10;
      const signal = no2DeltaPct >= 20 ? 'ELEVATED' : (no2DeltaPct <= -20 ? 'BELOW AVG' : 'NORMAL');
      items.push({
        ...h,
        liveNo2: Math.round(liveNo2 * 10) / 10,
        avg14dNo2: Math.round(avgNo2 * 10) / 10,
        no2DeltaPct,
        livePm25: Math.round(livePm * 10) / 10,
        avg14dPm25: Math.round(avgPm * 10) / 10,
        pm25DeltaPct,
        pm10: Math.round(Number(cur.pm10 || 0) * 10) / 10,
        aqi: Number(cur.european_aqi || 0),
        signal,
        distanceMiles: Math.round(distMiles(LISBURN_CENTER[0], LISBURN_CENTER[1], h.lat, h.lon) * 100) / 100,
        dailyTrend: dayOrder.map(d => ({ day: d, avgNo2: Math.round((buckets[d].sum / Math.max(1, buckets[d].cnt)) * 10) / 10 }))
      });
    });
    state.feedStatus.AQ = items.length > 0;
    return { ok: items.length > 0, source: 'Open-Meteo Air Quality (Live Browser)', fetchedAt: new Date().toISOString(), count: items.length, items };
  } catch {
    return fetchJsonSafe('./data/feeds/airquality.json', 'AQ', 'airquality');
  }
}

async function fetchGridDirect() {
  try {
    const [gen, intRes] = await Promise.all([
      fetch('https://api.carbonintensity.org.uk/generation', { cache: 'no-store' }).then(r => r.json()),
      fetch('https://api.carbonintensity.org.uk/intensity', { cache: 'no-store' }).then(r => r.json())
    ]);
    let renew = 0;
    const mix = (gen?.data?.generationmix || []).map(g => {
      const p = Math.round(Number(g.perc) * 10) / 10;
      if (['wind', 'solar', 'hydro', 'biomass'].includes(g.fuel)) renew += p;
      return { fuel: g.fuel, perc: p };
    }).sort((a, b) => b.perc - a.perc);
    const idata = intRes?.data?.[0];
    const forecast = Number(idata?.intensity?.forecast || 0);
    const actual = Number(idata?.intensity?.actual || forecast);
    const deltaPct = forecast > 0 ? Math.round(((actual - forecast) / forecast) * 1000) / 10 : 0;
    state.feedStatus.GRID = true;
    return {
      ok: true,
      source: 'UK National Grid (Live Browser)',
      fetchedAt: new Date().toISOString(),
      from: gen?.data?.from || '',
      to: gen?.data?.to || '',
      intensityActual: actual,
      intensityForecast: forecast,
      intensityIndex: idata?.intensity?.index || 'moderate',
      intensityDeltaPct: deltaPct,
      renewablePct: Math.round(renew * 10) / 10,
      generationMix: mix
    };
  } catch {
    return fetchJsonSafe('./data/feeds/grid.json', 'GRID', 'grid');
  }
}

async function fetchBelfastBikesDirect() {
  try {
    const [info, status] = await Promise.all([
      fetch('https://beryl-gbfs-production.web.app/v2_2/Belfast/station_information.json', { cache: 'no-store' }).then(r => r.json()),
      fetch('https://beryl-gbfs-production.web.app/v2_2/Belfast/station_status.json', { cache: 'no-store' }).then(r => r.json())
    ]);
    const stMap = {};
    (status?.data?.stations || []).forEach(s => { stMap[String(s.station_id)] = s; });
    const liveBelfast = (info?.data?.stations || []).map(st => {
      const s = stMap[String(st.station_id)];
      let cap = Number(st.capacity || 0);
      const bikesAvail = Number(s?.num_bikes_available ?? 0);
      const docksAvail = Number(s?.num_docks_available ?? Math.max(0, cap - bikesAvail));
      if (!cap) cap = bikesAvail + docksAvail;
      return {
        id: `belfast_${st.station_id}`,
        network: 'Belfast Bikes',
        name: st.name,
        lat: Number(st.lat),
        lon: Number(st.lon),
        capacity: cap,
        bikesAvailable: bikesAvail,
        docksAvailable: docksAvail,
        activityPct: cap > 0 ? Math.round((docksAvail / cap) * 100) : 0,
        isRenting: s ? Boolean(s.is_renting) : true,
        distanceMiles: Math.round(distMiles(LISBURN_CENTER[0], LISBURN_CENTER[1], Number(st.lat), Number(st.lon)) * 100) / 100
      };
    });
    state.feedStatus.BIKES = liveBelfast.length > 0;
    return { ok: liveBelfast.length > 0, source: 'Belfast Bikes GBFS (Live)', fetchedAt: new Date().toISOString(), count: liveBelfast.length, items: liveBelfast };
  } catch {
    return fetchJsonSafe('./data/feeds/bikes.json', 'BIKES', 'bikes');
  }
}

async function fetchRiversDirect() {
  try {
    const rivers = [
      { id: 'lagan_lisburn', name: 'River Lagan (Lisburn)', lat: 54.5162, lon: -6.0580 },
      { id: 'lagan_belfast', name: 'River Lagan (Belfast)', lat: 54.5973, lon: -5.9301 },
      { id: 'foyle_derry', name: 'River Foyle (Derry)', lat: 54.9966, lon: -7.3086 },
      { id: 'erne_enniskillen', name: 'River Erne (Enniskillen)', lat: 54.3446, lon: -7.6317 },
      { id: 'bann_coleraine', name: 'Lower Bann (Coleraine)', lat: 55.1326, lon: -6.6680 },
      { id: 'bann_portadown', name: 'Upper Bann (Portadown)', lat: 54.4237, lon: -6.4472 },
      { id: 'newry_river', name: 'Newry River (Newry)', lat: 54.1751, lon: -6.3402 },
      { id: 'blackwater_dung', name: 'River Blackwater (Dungannon)', lat: 54.4550, lon: -6.6900 }
    ];
    const lats = rivers.map(r => r.lat).join(',');
    const lons = rivers.map(r => r.lon).join(',');
    const url = `https://flood-api.open-meteo.com/v1/flood?latitude=${lats}&longitude=${lons}&daily=river_discharge&past_days=14&forecast_days=1`;
    const arr = await fetch(url, { cache: 'no-store' }).then(r => r.json());
    const items = [];
    rivers.forEach((rv, i) => {
      const vals = (arr[i]?.daily?.river_discharge || []).filter(v => v !== null && v !== undefined);
      if (!vals.length) return;
      const cur = Number(vals[vals.length - 1]);
      const avg = vals.reduce((a, b) => a + Number(b), 0) / vals.length;
      const deltaPct = avg > 0 ? Math.round(((cur - avg) / avg) * 1000) / 10 : 0;
      const status = deltaPct >= 25 ? 'ELEVATED' : (deltaPct <= -25 ? 'LOW' : 'NORMAL');
      items.push({
        ...rv,
        currentM3s: Math.round(cur * 100) / 100,
        avg14dM3s: Math.round(avg * 100) / 100,
        deltaPct,
        status,
        distanceMiles: Math.round(distMiles(LISBURN_CENTER[0], LISBURN_CENTER[1], rv.lat, rv.lon) * 100) / 100,
        dailyTrend: vals.map(v => Math.round(Number(v) * 100) / 100)
      });
    });
    state.feedStatus.RIV = items.length > 0;
    return { ok: items.length > 0, source: 'Open-Meteo Flood API (NI Rivers Live)', fetchedAt: new Date().toISOString(), count: items.length, items };
  } catch {
    return fetchJsonSafe('./data/feeds/rivers.json', 'RIV', 'rivers');
  }
}

async function fetchNiWeatherDirect() {
  try {
    const towns = [
      { id: 'maghaberry', name: 'Maghaberry', lat: 54.5060, lon: -6.1865 },
      { id: 'subway', name: 'Moira / Subway', lat: 54.4950, lon: -6.2093 },
      { id: 'lisburn', name: 'Lisburn', lat: 54.5162, lon: -6.0580 },
      { id: 'belfast', name: 'Belfast', lat: 54.5973, lon: -5.9301 },
      { id: 'derry', name: 'Derry / Londonderry', lat: 54.9966, lon: -7.3086 },
      { id: 'newry', name: 'Newry', lat: 54.1751, lon: -6.3402 },
      { id: 'enniskillen', name: 'Enniskillen', lat: 54.3446, lon: -7.6317 },
      { id: 'coleraine', name: 'Coleraine / Portrush', lat: 55.1326, lon: -6.6680 }
    ];
    const lats = towns.map(t => t.lat).join(',');
    const lons = towns.map(t => t.lon).join(',');
    const url = `https://api.open-meteo.com/v1/forecast?latitude=${lats}&longitude=${lons}&current=temperature_2m,relative_humidity_2m,precipitation,weather_code,cloud_cover,surface_pressure,wind_speed_10m,wind_direction_10m`;
    const arr = await fetch(url, { cache: 'no-store' }).then(r => r.json());
    const items = [];
    towns.forEach((t, i) => {
      const c = arr[i]?.current;
      if (!c) return;
      items.push({
        ...t,
        temperatureC: c.temperature_2m,
        humidity: c.relative_humidity_2m,
        precipitation: c.precipitation,
        weatherCode: c.weather_code,
        cloudCover: c.cloud_cover,
        pressureHpa: Math.round(Number(c.surface_pressure)),
        windKmh: c.wind_speed_10m,
        windDirDeg: c.wind_direction_10m,
        distanceMiles: Math.round(distMiles(LISBURN_CENTER[0], LISBURN_CENTER[1], t.lat, t.lon) * 100) / 100
      });
    });
    state.feedStatus.NIWX = items.length > 0;
    return { ok: items.length > 0, source: 'Open-Meteo NI Towns (Live)', fetchedAt: new Date().toISOString(), count: items.length, items };
  } catch {
    return fetchJsonSafe('./data/feeds/niweather.json', 'NIWX', 'niweather');
  }
}

async function fetchAircraftDirect() {
  try {
    const url = 'https://opensky-network.org/api/states/all?lamin=51.50&lomin=-11.00&lamax=57.50&lomax=-2.00';
    const res = await fetch(url, { cache: 'no-store' });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();
    const items = [];
    (data?.states || []).forEach(s => {
      if (!s || s.length < 11 || s[5] === null || s[6] === null || Boolean(s[8])) return;
      const lon = Number(s[5]);
      const lat = Number(s[6]);
      const altFt = Math.round(Number(s[7] || 0) * 3.28084);
      if (altFt <= 0) return;
      const callsign = String(s[1] || s[0] || '').trim();
      items.push({
        icao24: String(s[0] || ''),
        callsign,
        registration: '',
        aircraftType: '',
        description: '',
        originCountry: String(s[2] || 'ADS-B Live'),
        lat,
        lon,
        altFeet: altFt,
        verticalFpm: s.length > 11 && s[11] !== null ? Math.round(Number(s[11]) * 196.85) : 0,
        onGround: false,
        speedKnots: Math.round(Number(s[9] || 0) * 1.94384),
        heading: Math.round(Number(s[10] || 0)),
        squawk: '',
        distanceMiles: Math.round(distMiles(LISBURN_CENTER[0], LISBURN_CENTER[1], lat, lon) * 100) / 100
      });
    });
    if (items.length > 0) {
      state.feedStatus.ADSB = true;
      return { ok: true, source: 'OpenSky Network ADS-B (Live Browser)', fetchedAt: new Date().toISOString(), count: items.length, items };
    }
  } catch {}
  return fetchJsonSafe('./data/feeds/aircraft.json', 'ADSB', 'aircraft');
}

async function resolveCameraPreview(camId) {
  if (state.mode === 'server') {
    const res = await fetch(`/api/twni/camera?id=${encodeURIComponent(camId)}`, { cache: 'no-store' });
    return await res.json();
  }
  const ids = state.data.camsManifest?.ids || [];
  const livePageUrl = `https://www.trafficwatchni.com/twni/cameras/static?id=${encodeURIComponent(camId)}`;
  if (ids.includes(String(camId))) {
    return {
      ok: true,
      id: String(camId),
      imageUrl: `./data/cams/${encodeURIComponent(camId)}.jpg?t=${Date.now()}`,
      livePageUrl,
      cached: true
    };
  }
  return {
    ok: false,
    id: String(camId),
    livePageUrl,
    error: "Snapshot hosted on TrafficWatchNI — click 'Open on TrafficWatchNI' below to view live."
  };
}

async function refreshAllData(includeSlow = false) {
  if (!state.data.twni && !state.data.cni) {
    seedFromStaticBundle();
  }
  const mode = await detectMode();
  const tasks = [];
  let deferredMarkets = false;

  if (mode === 'server') {
    tasks.push(
      fetchJsonSafe('/api/cni', 'CNI', 'cni').then(d => applyFeedData('cni', 'CNI', d)),
      fetchJsonSafe('/api/twni/all', 'TWNI', 'twni').then(d => applyFeedData('twni', 'TWNI', d)),
      fetchJsonSafe('/api/carparks', 'PARKS', 'carparks').then(d => applyFeedData('carparks', 'PARKS', d)),
      fetchJsonSafe('/api/fuel', 'FUEL', 'fuel').then(d => applyFeedData('fuel', 'FUEL', d)),
      fetchJsonSafe('/api/businesses', 'FSA', 'businesses').then(d => applyFeedData('businesses', 'FSA', d)),
      fetchJsonSafe('/api/bikes', 'BIKES', 'bikes').then(d => applyFeedData('bikes', 'BIKES', d)),
      fetchJsonSafe('/api/aircraft', 'ADSB', 'aircraft').then(d => applyFeedData('aircraft', 'ADSB', d)),
      fetchJsonSafe('/api/airquality', 'AQ', 'airquality').then(d => applyFeedData('airquality', 'AQ', d)),
      fetchJsonSafe('/api/rivers', 'RIV', 'rivers').then(d => applyFeedData('rivers', 'RIV', d)),
      fetchJsonSafe('/api/weather', 'WX', 'weather').then(d => applyFeedData('weather', 'WX', d)),
      fetchJsonSafe('/api/niweather', 'NIWX', 'niweather').then(d => applyFeedData('niweather', 'NIWX', d)),
      fetchJsonSafe('/api/trains', 'RAIL', 'trains').then(d => applyFeedData('trains', 'RAIL', d)),
      fetchJsonSafe('/api/grid', 'GRID', 'grid').then(d => applyFeedData('grid', 'GRID', d))
    );
    if (includeSlow || !state.data.markets) {
      deferredMarkets = true;
    }
  } else {
    tasks.push(
      fetchWeatherDirect().then(d => applyFeedData('weather', 'WX', d)),
      fetchAirQualityDirect().then(d => applyFeedData('airquality', 'AQ', d)),
      fetchGridDirect().then(d => applyFeedData('grid', 'GRID', d)),
      fetchBelfastBikesDirect().then(d => applyFeedData('bikes', 'BIKES', d)),
      fetchRiversDirect().then(d => applyFeedData('rivers', 'RIV', d)),
      fetchNiWeatherDirect().then(d => applyFeedData('niweather', 'NIWX', d)),
      fetchAircraftDirect().then(d => applyFeedData('aircraft', 'ADSB', d))
    );
    if (window.location.protocol !== 'file:' && (includeSlow || !state.data.twni)) {
      tasks.push(
        fetchJsonSafe('./data/feeds/twni.json', 'TWNI', 'twni').then(d => applyFeedData('twni', 'TWNI', d)),
        fetchJsonSafe('./data/feeds/cams_manifest.json', 'CAMS', 'camsManifest').then(d => applyFeedData('camsManifest', 'CAMS', d)),
        fetchJsonSafe('./data/feeds/trains.json', 'RAIL', 'trains').then(d => applyFeedData('trains', 'RAIL', d)),
        fetchJsonSafe('./data/feeds/carparks.json', 'PARKS', 'carparks').then(d => applyFeedData('carparks', 'PARKS', d)),
        fetchJsonSafe('./data/feeds/markets.json', 'MKTS', 'markets').then(d => applyFeedData('markets', 'MKTS', d)),
        fetchJsonSafe('./data/feeds/fuel.json', 'FUEL', 'fuel').then(d => applyFeedData('fuel', 'FUEL', d)),
        fetchJsonSafe('./data/feeds/businesses.json', 'FSA', 'businesses').then(d => applyFeedData('businesses', 'FSA', d)),
        fetchJsonSafe('./data/feeds/cni.json', 'CNI', 'cni').then(d => applyFeedData('cni', 'CNI', d))
      );
    } else if (state.data.carparks) {
      state.data.carparks = mergeLocalCheckinsIntoCarparks({ ...state.data.carparks });
    }
  }

  // Draw markers progressively as each feed lands, and never let one slow/hung
  // feed hold every marker off the map.
  tasks.forEach(t => t.then(scheduleMapRender, scheduleMapRender));
  await Promise.allSettled(tasks.map(t => Promise.race([
    t,
    new Promise(resolve => setTimeout(resolve, 20000))
  ])));
  renderMapLayers();
  renderFeedStatus();
  renderKpis();
  renderLocationSheet();
  if (state.activeView !== 'map') {
    renderAnalyticsView(state.activeView);
  }
  const modeTag = state.mode === 'static' ? 'Static + Live' : 'Local Live Proxy';
  setText('lastSyncText', `${modeTag} · ${new Date().toLocaleTimeString()}`);

  if (deferredMarkets) {
    fetchJsonSafe('/api/markets', 'MKTS', 'markets').then(d => {
      if (applyFeedData('markets', 'MKTS', d)) {
        renderFeedStatus();
        renderKpis();
        if (state.activeView === 'markets') renderAnalyticsView('markets');
      }
    });
  }
}

let mapRenderTimer = null;
function scheduleMapRender() {
  if (mapRenderTimer) return;
  mapRenderTimer = setTimeout(() => {
    mapRenderTimer = null;
    try {
      renderMapLayers();
      renderKpis();
    } catch (err) {
      console.error('Map render failed', err);
    }
  }, 120);
}

function renderFeedStatus() {
  const bar = document.getElementById('feedStatusBar');
  if (!bar) return;
  bar.innerHTML = Object.entries(state.feedStatus)
    .map(([k, ok]) => `<span class="feed-chip ${ok ? '' : 'err'}">${escapeHtml(k)}:${ok ? 'OK' : 'ERR'}</span>`)
    .join('');
}

function renderKpis() {
  const twniCams = state.data.twni?.cameras?.length || 0;
  const roadworks = state.data.twni?.roadworks?.length || 0;
  const journeys = state.data.twni?.journeyTimes?.length || 0;
  const weatherSt = state.data.twni?.weatherStations?.length || 0;
  const signs = state.data.twni?.totalSignsInRadius || 0;
  const bikes = state.data.bikes?.items?.length || 0;
  const trains = state.data.trains?.items?.length || 0;
  const aircraft = state.data.aircraft?.items?.length || 0;
  const carparks = state.data.carparks?.items?.length || 0;
  const fuel = state.data.fuel?.items?.length || 0;
  const businesses = state.data.businesses?.items?.length || 0;
  const rivers = state.data.rivers?.items?.length || 0;
  const niwx = state.data.niweather?.items?.length || 0;
  const aq = state.data.airquality?.items?.length || 0;
  const mkts = state.data.markets?.items?.length || 0;
  const cniCount = state.data.cni?.items?.length || 0;

  const totalPoints = twniCams + roadworks + journeys + weatherSt + signs + bikes + trains + aircraft + carparks + fuel + businesses + rivers + niwx + aq + mkts + cniCount;

  setText('kpiTotalPoints', totalPoints.toLocaleString());
  setText('kpiCameras', `${twniCams}`);
  setText('kpiRetail', `${fuel} / ${businesses}`);
  setText('kpiCarparks', `${carparks}`);
  setText('kpiTransit', `${bikes + trains + aircraft}`);
  setText('kpiWater', `${rivers} / ${niwx + weatherSt}`);

  setText('pillTotalFeeds', `${totalPoints.toLocaleString()}`);
  setText('pillBusinesses', `${businesses}`);
  setText('pillCams', `${twniCams}`);
  setText('pillWater', `${rivers} Riv`);
}

function heroTilesHtml(tiles) {
  return `<div class="hero-metrics">${tiles.map(([k, v, col]) =>
    `<div class="hero-tile" style="--tile-col:${col};"><span class="tile-k">${escapeHtml(k)}</span><span class="tile-v">${escapeHtml(v)}</span></div>`
  ).join('')}</div>`;
}

function openMarkerSheet({ title, category = 'LIVE', accent = '#38bdf8', lat, lon, heroHtml = '', camId = null, carparkId = null, zoneId = null, zoom = null }) {
  closeMenuDropdown();
  if (state.activeView !== 'map') switchView('map');
  const nLat = Number(lat);
  const nLon = Number(lon);
  if (isNaN(nLat) || isNaN(nLon)) return;

  state.inspectedLocation = {
    title,
    category,
    accent,
    lat: nLat,
    lon: nLon,
    heroHtml,
    camId,
    carparkId,
    zoneId,
    radiusMiles: 4,
    liveWeather: null
  };
  renderLocationSheet();
  fetchLocationWeather(state.inspectedLocation);

  if (window.innerWidth <= 720) {
    const targetZoom = zoom !== null ? zoom : map.getZoom();
    const offsetPx = Math.round(map.getSize().y * 0.24);
    const pt = map.project([nLat, nLon], targetZoom);
    const shifted = map.unproject(pt.add([0, offsetPx]), targetZoom);
    if (zoom !== null) {
      map.flyTo(shifted, targetZoom, { duration: 0.6 });
    } else {
      map.panTo(shifted, { animate: true, duration: 0.45 });
    }
  } else if (zoom !== null) {
    map.flyTo([nLat, nLon], zoom, { duration: 0.65 });
  }
}

// Only plot items that carry a real, finite lat/lon (a single bad record used to throw
// "Invalid LatLng" inside Leaflet and abort rendering of every marker after it).
function hasCoords(o) {
  if (!o) return false;
  const lat = Number(o.lat);
  const lon = Number(o.lon);
  return Number.isFinite(lat) && Number.isFinite(lon) &&
    lat >= -90 && lat <= 90 && lon >= -180 && lon <= 180 &&
    !(lat === 0 && lon === 0);
}

function renderAircraftMarkers() {
  layers.aircraft.clearLayers();
  (state.data.aircraft?.items || []).forEach(ac => {
    if (ac.onGround || !hasCoords(ac)) return;
    const callsign = ac.callsign || ac.icao24 || 'FLIGHT';
    const altText = Number(ac.altFeet || 0).toLocaleString();
    const svg = `<div class="mk-pin mk-plane-white"><svg viewBox="0 0 24 24" width="34" height="34" style="transform:rotate(${ac.heading || 0}deg);">
      <path fill="#ffffff" stroke="#0f172a" stroke-width="1.1" stroke-linejoin="round" d="M12 1.8c.9 0 1.55.8 1.55 2v4.3l7.9 4.8v1.9l-7.9-2.4v5.1l2.3 1.8v1.5L12 19.7l-3.85 1.1v-1.5l2.3-1.8v-5.1L2.55 14.8v-1.9l7.9-4.8V3.8c0-1.2.65-2 1.55-2z"/>
    </svg></div>`;
    const m = L.marker([ac.lat, ac.lon], {
      icon: L.divIcon({ html: svg, className: '', iconSize: [36, 36], iconAnchor: [18, 18] }),
      zIndexOffset: 650
    });
    m.bindTooltip(`✈ ${escapeHtml(callsign)} · ${altText} ft`, {
      direction: 'top',
      offset: [0, -18],
      className: 'status-tooltip'
    });
    m.on('click', (e) => {
      L.DomEvent.stopPropagation(e);
      openMarkerSheet({
        title: `Flight ${callsign}`,
        category: 'FLIGHT',
        accent: '#38bdf8',
        lat: ac.lat,
        lon: ac.lon,
        heroHtml: heroTilesHtml([
          ['Altitude', `${altText} ft`, '#38bdf8'],
          ['Speed', `${ac.speedKnots} kt`, '#10b981'],
          ['Heading', `${ac.heading}°`, '#f59e0b'],
          ['Type', ac.aircraftType || ac.registration || ac.icao24, '#a78bfa']
        ])
      });
    });
    layers.aircraft.addLayer(m);
  });
}

function renderMapLayers() {
  const heatPoints = [];

  // 1. TrafficWatchNI layers
  layers.cameras.clearLayers();
  layers.roadworks.clearLayers();
  layers.journeys.clearLayers();
  layers.weatherSigns.clearLayers();

  const twni = state.data.twni;
  if (twni) {
    const camMarkers = [];
    (twni.cameras || []).forEach(cam => {
      if (!hasCoords(cam)) return;
      const m = L.marker([cam.lat, cam.lon], {
        icon: L.divIcon({
          className: '',
          html: `<div class="mk-pin mk-cam"><svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M23 7l-7 5 7 5V7z"/><rect x="1" y="5" width="15" height="14" rx="2"/></svg></div>`,
          iconSize: [26, 26],
          iconAnchor: [13, 13]
        })
      });
      m.bindTooltip(escapeHtml(cam.name), { direction: 'top', offset: [0, -14], className: 'status-tooltip' });
      m.on('click', (e) => {
        L.DomEvent.stopPropagation(e);
        openMarkerSheet({
          title: cam.name,
          category: 'LIVE CCTV',
          accent: '#38bdf8',
          lat: cam.lat,
          lon: cam.lon,
          camId: cam.id,
          heroHtml: `<div class="hero-cam-box js-open-cam" data-cam-id="${escapeHtml(cam.id)}" data-cam-name="${escapeHtml(cam.name)}" data-lat="${cam.lat}" data-lon="${cam.lon}"><img id="heroCamImg" alt="${escapeHtml(cam.name)}" /></div>`
        });
      });
      camMarkers.push(m);
      heatPoints.push([cam.lat, cam.lon, 0.25]);
    });
    if (camMarkers.length) layers.cameras.addLayers(camMarkers);

    (twni.roadworks || []).forEach(rw => {
      if (!hasCoords(rw)) return;
      const m = L.marker([rw.lat, rw.lon], {
        icon: L.divIcon({
          className: '',
          html: `<div class="mk-pin mk-work"><svg viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" stroke-width="2.4"><path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg></div>`,
          iconSize: [22, 22],
          iconAnchor: [11, 11]
        })
      });
      m.bindTooltip(escapeHtml(rw.summary), { direction: 'top', offset: [0, -12], className: 'status-tooltip' });
      m.on('click', (e) => {
        L.DomEvent.stopPropagation(e);
        openMarkerSheet({
          title: rw.summary,
          category: 'ROADWORKS',
          accent: '#f43f5e',
          lat: rw.lat,
          lon: rw.lon,
          heroHtml: heroTilesHtml([
            ['Severity', rw.severity || 'Active', '#f43f5e'],
            ['Delays', rw.delays || 'Minimal', '#f59e0b']
          ])
        });
      });
      layers.roadworks.addLayer(m);
      heatPoints.push([rw.lat, rw.lon, 0.55]);
    });

    (twni.incidents || []).forEach(inc => {
      if (!hasCoords(inc)) return;
      const m = L.marker([inc.lat, inc.lon], {
        icon: L.divIcon({
          className: '',
          html: `<div class="mk-pin mk-incident"><svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.6"><circle cx="12" cy="12" r="9"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg></div>`,
          iconSize: [28, 28],
          iconAnchor: [14, 14]
        }),
        zIndexOffset: 700
      });
      m.bindTooltip(escapeHtml(inc.summary), { direction: 'top', offset: [0, -15], className: 'status-tooltip' });
      m.on('click', (e) => {
        L.DomEvent.stopPropagation(e);
        openMarkerSheet({
          title: inc.summary,
          category: 'INCIDENT',
          accent: '#ef4444',
          lat: inc.lat,
          lon: inc.lon
        });
      });
      layers.roadworks.addLayer(m);
      heatPoints.push([inc.lat, inc.lon, 0.95]);
    });

    (twni.journeyTimes || []).forEach(jt => {
      if (!hasCoords(jt)) return;
      const minsMatch = String(jt.timeMins || '').match(/(\d+)/);
      const pillLabel = minsMatch ? `${minsMatch[1]}m` : 'RT';
      const m = L.marker([jt.lat, jt.lon], {
        icon: L.divIcon({
          className: '',
          html: `<div class="mk-pin mk-journey">${escapeHtml(pillLabel)}</div>`,
          iconSize: [38, 20],
          iconAnchor: [19, 10]
        })
      });
      m.bindTooltip(`${escapeHtml(jt.summary)} · ${escapeHtml(jt.timeMins || 'Live')}`, { direction: 'top', offset: [0, -11], className: 'status-tooltip' });
      m.on('click', (e) => {
        L.DomEvent.stopPropagation(e);
        openMarkerSheet({
          title: jt.summary,
          category: 'JOURNEY',
          accent: '#fb923c',
          lat: jt.lat,
          lon: jt.lon,
          heroHtml: heroTilesHtml([
            ['Time', jt.timeMins || 'Live', '#fb923c'],
            ['Status', jt.lastUpdated || 'Live', '#38bdf8']
          ])
        });
      });
      layers.journeys.addLayer(m);
      heatPoints.push([jt.lat, jt.lon, 0.45]);
    });

    (twni.messageSigns || []).forEach(sg => {
      if (!hasCoords(sg)) return;
      const m = L.marker([sg.lat, sg.lon], {
        icon: L.divIcon({
          className: '',
          html: `<div class="mk-pin mk-sign ${sg.isActive ? 'active' : ''}"></div>`,
          iconSize: [18, 18],
          iconAnchor: [9, 9]
        })
      });
      m.bindTooltip(escapeHtml(sg.summary), { direction: 'top', offset: [0, -10], className: 'status-tooltip' });
      m.on('click', (e) => {
        L.DomEvent.stopPropagation(e);
        openMarkerSheet({
          title: sg.summary,
          category: 'ROAD SIGN',
          accent: '#eab308',
          lat: sg.lat,
          lon: sg.lon,
          heroHtml: heroTilesHtml([
            ['Message', sg.message || 'Active', '#eab308']
          ])
        });
      });
      layers.weatherSigns.addLayer(m);
    });

    (twni.weatherStations || []).forEach(ws => {
      if (!hasCoords(ws)) return;
      const m = L.marker([ws.lat, ws.lon], {
        icon: L.divIcon({
          className: '',
          html: `<div class="mk-pin mk-sign"></div>`,
          iconSize: [18, 18],
          iconAnchor: [9, 9]
        })
      });
      m.bindTooltip(escapeHtml(ws.name), { direction: 'top', offset: [0, -10], className: 'status-tooltip' });
      m.on('click', (e) => {
        L.DomEvent.stopPropagation(e);
        openMarkerSheet({
          title: ws.name,
          category: 'ROAD WX',
          accent: '#38bdf8',
          lat: ws.lat,
          lon: ws.lon
        });
      });
      layers.weatherSigns.addLayer(m);
    });
  }

  // 2. Car Parks & Forecourts (6 NI Council Registries + Local POIs)
  layers.carparks.clearLayers();
  state.carparkMarkersById = {};
  const cpMarkers = [];
  (state.data.carparks?.items || []).forEach(cp => {
    if (!hasCoords(cp)) return;
    const hasCheckin = Boolean(cp.latestCheckin);
    const isSubway = cp.id === 'subway_spar_moira';
    const accent = isSubway ? '#f43f5e' : (hasCheckin ? '#10b981' : '#a78bfa');
    const cpTiles = [
      ['Bays', cp.totalSpaces ? `${cp.totalSpaces}` : 'Open', '#a78bfa'],
      ['Tariff', cp.tariff || 'Free', '#38bdf8']
    ];
    if (cp.latestCheckin) {
      cpTiles.push(['Status', cp.latestCheckin.status, '#10b981']);
      if (cp.latestCheckin.estimatedCars !== null && cp.latestCheckin.estimatedCars !== undefined) {
        cpTiles.push(['Cars', `${cp.latestCheckin.estimatedCars}`, '#facc15']);
      }
    }
    const openCpSheet = (e) => {
      if (e) L.DomEvent.stopPropagation(e);
      openMarkerSheet({
        title: cp.name,
        category: isSubway ? 'SUBWAY / SPAR' : 'CAR PARK',
        accent,
        lat: cp.lat,
        lon: cp.lon,
        carparkId: cp.id,
        zoneId: isSubway ? 'subway' : null,
        heroHtml: heroTilesHtml(cpTiles)
      });
    };

    if (isSubway) {
      subwayPin.off('click').on('click', openCpSheet);
      state.carparkMarkersById[cp.id] = subwayPin;
    } else {
      const m = L.marker([cp.lat, cp.lon], {
        icon: L.divIcon({
          className: '',
          html: `<div class="mk-pin mk-park ${hasCheckin ? 'has-ci' : ''}">P</div>`,
          iconSize: [25, 25],
          iconAnchor: [12.5, 12.5]
        })
      });
      m.bindTooltip(`${escapeHtml(cp.name)}${cp.totalSpaces ? ` · ${cp.totalSpaces} bays` : ''}`, { direction: 'top', offset: [0, -14], className: 'status-tooltip' });
      m.on('click', openCpSheet);
      cpMarkers.push(m);
      state.carparkMarkersById[cp.id] = m;
    }

    const cpWeight = cp.latestCheckin
      ? (cp.latestCheckin.status === 'Full' ? 0.95 : cp.latestCheckin.status === 'Busy' ? 0.78 : 0.5)
      : Math.min(0.65, 0.25 + (cp.totalSpaces || 50) / 3000);
    heatPoints.push([cp.lat, cp.lon, cpWeight]);
  });
  if (cpMarkers.length) layers.carparks.addLayers(cpMarkers);

  // 4. Live Fuel Forecourts
  layers.fuel.clearLayers();
  (state.data.fuel?.items || []).forEach(st => {
    if (!hasCoords(st)) return;
    const label = st.e10 ? `${st.e10}p` : (st.b7 ? `${st.b7}p` : 'FUEL');
    const m = L.marker([st.lat, st.lon], {
      icon: L.divIcon({
        className: '',
        html: `<div class="mk-pin mk-fuel">${escapeHtml(label)}</div>`,
        iconSize: [42, 21],
        iconAnchor: [21, 10.5]
      })
    });
    m.bindTooltip(`${escapeHtml(st.brand)} · ${escapeHtml(label)}`, { direction: 'top', offset: [0, -12], className: 'status-tooltip' });
    m.on('click', (e) => {
      L.DomEvent.stopPropagation(e);
      openMarkerSheet({
        title: `${st.brand} ${st.postcode || ''}`.trim(),
        category: 'FUEL',
        accent: '#facc15',
        lat: st.lat,
        lon: st.lon,
        heroHtml: heroTilesHtml([
          ['Unleaded E10', st.e10 ? `${st.e10}p` : '—', '#facc15'],
          ['Diesel B7', st.b7 ? `${st.b7}p` : '—', '#fb923c']
        ])
      });
    });
    layers.fuel.addLayer(m);
    heatPoints.push([st.lat, st.lon, 0.35]);
  });

  // 5. Regional Air Quality NO2 Hubs
  layers.airquality.clearLayers();
  (state.data.airquality?.items || []).forEach(aq => {
    if (!hasCoords(aq)) return;
    const accent = aq.signal === 'ELEVATED' ? '#f43f5e' : '#34d399';
    const m = L.marker([aq.lat, aq.lon], {
      icon: L.divIcon({
        className: '',
        html: `<div class="mk-pin mk-aq ${aq.signal === 'ELEVATED' ? 'elevated' : ''}">${aq.aqi || 'AQ'}</div>`,
        iconSize: [34, 34],
        iconAnchor: [17, 17]
      })
    });
    m.bindTooltip(`${escapeHtml(aq.name)} · AQI ${aq.aqi}`, { direction: 'top', offset: [0, -18], className: 'status-tooltip' });
    m.on('click', (e) => {
      L.DomEvent.stopPropagation(e);
      openMarkerSheet({
        title: aq.name,
        category: 'AIR QUALITY',
        accent,
        lat: aq.lat,
        lon: aq.lon,
        heroHtml: heroTilesHtml([
          ['Euro AQI', `${aq.aqi}`, accent],
          ['NO₂ Live', `${aq.liveNo2}`, '#38bdf8'],
          ['14d Delta', formatDelta(aq.no2DeltaPct), '#f59e0b'],
          ['PM2.5', `${aq.livePm25}`, '#a78bfa']
        ])
      });
    });
    layers.airquality.addLayer(m);
  });

  // 6. Local Businesses (UK FSA FHRS)
  layers.businesses.clearLayers();
  const bizMarkers = [];
  (state.data.businesses?.items || []).forEach(bz => {
    if (!hasCoords(bz)) return;
    const m = L.marker([bz.lat, bz.lon], {
      icon: L.divIcon({
        className: '',
        html: `<div class="mk-pin mk-biz"><svg viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M3 9l1-5h16l1 5"/><path d="M5 20V9h14v11"/><path d="M9 20v-6h6v6"/></svg></div>`,
        iconSize: [22, 22],
        iconAnchor: [11, 11]
      })
    });
    m.bindTooltip(escapeHtml(bz.name), { direction: 'top', offset: [0, -12], className: 'status-tooltip' });
    m.on('click', (e) => {
      L.DomEvent.stopPropagation(e);
      openMarkerSheet({
        title: bz.name,
        category: 'SHOP',
        accent: '#ec4899',
        lat: bz.lat,
        lon: bz.lon,
        heroHtml: heroTilesHtml([
          ['Rating', bz.rating || '—', '#10b981'],
          ['Type', bz.type || 'Business', '#ec4899']
        ])
      });
    });
    bizMarkers.push(m);
  });
  if (bizMarkers.length) layers.businesses.addLayers(bizMarkers);

  // 7. NI River Discharge Gauges
  layers.rivers.clearLayers();
  (state.data.rivers?.items || []).forEach(rv => {
    if (!hasCoords(rv)) return;
    const accent = rv.status === 'ELEVATED' ? '#f59e0b' : '#06b6d4';
    const m = L.marker([rv.lat, rv.lon], {
      icon: L.divIcon({
        className: '',
        html: `<div class="mk-pin mk-river ${rv.status === 'ELEVATED' ? 'elevated' : ''}"><svg viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" stroke-width="2.3"><path d="M12 2.69l5.66 5.66a8 8 0 1 1-11.31 0z"/></svg></div>`,
        iconSize: [24, 24],
        iconAnchor: [12, 12]
      })
    });
    m.bindTooltip(`${escapeHtml(rv.name)} · ${rv.currentM3s} m³/s`, { direction: 'top', offset: [0, -13], className: 'status-tooltip' });
    m.on('click', (e) => {
      L.DomEvent.stopPropagation(e);
      openMarkerSheet({
        title: rv.name,
        category: 'RIVER',
        accent,
        lat: rv.lat,
        lon: rv.lon,
        heroHtml: heroTilesHtml([
          ['Flow', `${rv.currentM3s} m³/s`, accent],
          ['14d Avg', `${rv.avg14dM3s} m³/s`, '#38bdf8'],
          ['Delta', formatDelta(rv.deltaPct), '#facc15'],
          ['Status', rv.status, accent]
        ])
      });
    });
    layers.rivers.addLayer(m);
  });

  // 8. Live Bike Activity
  layers.bikes.clearLayers();
  const bikeMarkers = [];
  (state.data.bikes?.items || []).forEach(st => {
    if (!hasCoords(st)) return;
    const pct = st.activityPct || 0;
    const accent = pct >= 65 ? '#f59e0b' : '#10b981';
    const m = L.marker([st.lat, st.lon], {
      icon: L.divIcon({
        className: '',
        html: `<div class="mk-pin mk-bike ${pct >= 65 ? 'busy' : ''}">${st.bikesAvailable}</div>`,
        iconSize: [24, 24],
        iconAnchor: [12, 12]
      })
    });
    m.bindTooltip(`${escapeHtml(st.name)} · ${st.bikesAvailable} bikes`, { direction: 'top', offset: [0, -13], className: 'status-tooltip' });
    m.on('click', (e) => {
      L.DomEvent.stopPropagation(e);
      openMarkerSheet({
        title: st.name,
        category: 'BIKES',
        accent,
        lat: st.lat,
        lon: st.lon,
        heroHtml: heroTilesHtml([
          ['Bikes', `${st.bikesAvailable}`, '#10b981'],
          ['Docks', `${st.docksAvailable}/${st.capacity}`, '#38bdf8'],
          ['Active', `${pct}%`, accent]
        ])
      });
    });
    bikeMarkers.push(m);
    heatPoints.push([st.lat, st.lon, Math.max(0.25, pct / 100)]);
  });
  if (bikeMarkers.length) layers.bikes.addLayers(bikeMarkers);

  // 9. Live Trains
  layers.trains.clearLayers();
  (state.data.trains?.items || []).forEach(tr => {
    if (!hasCoords(tr)) return;
    const m = L.marker([tr.lat, tr.lon], {
      icon: L.divIcon({
        className: '',
        html: `<div class="mk-pin mk-train"><svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.2"><rect x="4" y="3" width="16" height="14" rx="3"/><path d="M4 11h16M8 17l-2 4M16 17l2 4"/></svg></div>`,
        iconSize: [26, 26],
        iconAnchor: [13, 13]
      })
    });
    m.bindTooltip(`Train ${escapeHtml(tr.code)}`, { direction: 'top', offset: [0, -14], className: 'status-tooltip' });
    m.on('click', (e) => {
      L.DomEvent.stopPropagation(e);
      openMarkerSheet({
        title: `Train ${tr.code}`,
        category: 'RAIL',
        accent: '#f59e0b',
        lat: tr.lat,
        lon: tr.lon,
        heroHtml: heroTilesHtml([
          ['Code', tr.code, '#f59e0b'],
          ['Route', tr.direction || 'Live', '#38bdf8']
        ])
      });
    });
    layers.trains.addLayer(m);
    heatPoints.push([tr.lat, tr.lon, 0.7]);
  });

  // 10. Live Aircraft (Airborne Planes Only)
  renderAircraftMarkers();

  // 11. Critical National Infrastructure (All 14 UK Sectors)
  const sectorCounts = {};
  CNI_SECTORS.forEach(s => {
    sectorCounts[s.id] = 0;
    if (layers.cniSectors[s.id]) layers.cniSectors[s.id].clearLayers();
  });

  const cniItems = state.data.cni?.items || [];
  cniItems.forEach(item => {
    const sec = CNI_SECTOR_BY_ID[item.sector];
    if (!sec || !hasCoords(item)) return;
    sectorCounts[sec.id] = (sectorCounts[sec.id] || 0) + 1;
    const grp = layers.cniSectors[sec.id];
    if (!grp) return;

    const m = L.marker([item.lat, item.lon], {
      icon: L.divIcon({
        className: '',
        html: `<div class="mk-pin mk-cni" style="--cni-col:${sec.color};"><svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round">${sec.svg}</svg></div>`,
        iconSize: [26, 26],
        iconAnchor: [13, 13]
      })
    });
    m.bindTooltip(escapeHtml(item.name), {
      direction: 'top',
      offset: [0, -14],
      className: 'status-tooltip'
    });
    m.on('click', (e) => {
      L.DomEvent.stopPropagation(e);
      openMarkerSheet({
        title: item.name,
        category: `${sec.label} CNI`,
        accent: sec.color,
        lat: item.lat,
        lon: item.lon,
        heroHtml: heroTilesHtml([
          ['Sector', sec.label, sec.color],
          ['Type', item.subtype, '#38bdf8'],
          ['Operator', item.operator, '#10b981'],
          ['Area', item.town, '#a78bfa']
        ])
      });
    });
    grp.addLayer(m);
  });

  setText('cniTotalPill', `${cniItems.length || 14}`);
  CNI_SECTORS.forEach(s => {
    setText(`cniCount_${s.id}`, `${sectorCounts[s.id] || 0}`);
  });

  // Enrich main activity heatmap with FSA businesses, air-quality hubs, and CNI transport/emergency/energy/health sites
  (state.data.businesses?.items || []).forEach(bz => {
    if (hasCoords(bz)) heatPoints.push([bz.lat, bz.lon, 0.18]);
  });
  (state.data.airquality?.items || []).forEach(aq => {
    if (hasCoords(aq)) heatPoints.push([aq.lat, aq.lon, aq.signal === 'ELEVATED' ? 0.75 : 0.35]);
  });
  cniItems.forEach(item => {
    if (hasCoords(item) && ['transport', 'emergency_services', 'energy', 'health'].includes(item.sector)) {
      heatPoints.push([item.lat, item.lon, 0.38]);
    }
  });

  // 12. Dynamic Heatmap
  try {
    if (layers.heatmap && map.hasLayer(layers.heatmap)) map.removeLayer(layers.heatmap);
    if (typeof L.heatLayer === 'function') {
      layers.heatmap = L.heatLayer(heatPoints, getHeatLayerOptions('activity'));
      if (isLayerChecked('heatmap')) layers.heatmap.addTo(map);
    }
  } catch (err) {
    console.warn('Heatmap render skipped', err);
  }

  // 13. Live Radar, IR Sat, NASA GIBS
  const rv = state.data.weather?.rainviewer;
  if (rv?.host && rv?.radarPath) {
    const radarUrl = `${rv.host}${rv.radarPath}/256/{z}/{x}/{y}/2/1_1.png`;
    if (layers.radar && map.hasLayer(layers.radar)) map.removeLayer(layers.radar);
    // RainViewer only serves tiles up to zoom 7; deeper requests return a
    // "Zoom Level Not Supported" image, so upscale z7 tiles instead.
    layers.radar = L.tileLayer(radarUrl, { opacity: 0.45, maxNativeZoom: 7, maxZoom: 18, zIndex: 450 });
    if (isLayerChecked('radar')) layers.radar.addTo(map);
  }
  if (rv?.host && rv?.satPath) {
    const satUrl = `${rv.host}${rv.satPath}/256/{z}/{x}/{y}/0/0_0.png`;
    if (layers.satIr && map.hasLayer(layers.satIr)) map.removeLayer(layers.satIr);
    layers.satIr = L.tileLayer(satUrl, { opacity: 0.28, maxNativeZoom: 7, maxZoom: 18, zIndex: 440 });
    if (isLayerChecked('satIr')) layers.satIr.addTo(map);
  }
  if (!layers.gibs) {
    layers.gibs = L.tileLayer(
      'https://gibs.earthdata.nasa.gov/wmts/epsg3857/best/VIIRS_SNPP_CorrectedReflectance_TrueColor/default/default/GoogleMapsCompatible_Level9/{z}/{y}/{x}.jpg',
      { maxNativeZoom: 9, maxZoom: 18, opacity: 0.3, zIndex: 430 }
    );
    if (isLayerChecked('gibs')) layers.gibs.addTo(map);
  }

  try {
    rebuildSpecialHeatmaps();
  } catch (err) {
    console.warn('Special heatmap render skipped', err);
  }
}

// === SPECIALIZED HEAT MAPS (HOMES, NON-GPS PHONES, WEALTH, SIZE-WEIGHTED BUSINESSES) ===

const LOUGH_NEAGH_POLYGON = [
  [54.736, -6.480], [54.742, -6.340], [54.715, -6.262], [54.635, -6.246],
  [54.540, -6.280], [54.502, -6.370], [54.518, -6.505], [54.605, -6.545],
  [54.685, -6.535]
];

function isPointInPoly(lat, lon, poly) {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const xi = poly[i][0], yi = poly[i][1];
    const xj = poly[j][0], yj = poly[j][1];
    const intersect = ((yi > lon) !== (yj > lon)) && (lat < (xj - xi) * (lon - yi) / ((yj - yi) || 1e-9) + xi);
    if (intersect) inside = !inside;
  }
  return inside;
}

function isValidLandHeatPoint(lat, lon) {
  return isInNorthernIreland(lat, lon) && !isPointInPoly(lat, lon, LOUGH_NEAGH_POLYGON);
}

function hash01(a, b) {
  const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453123;
  return s - Math.floor(s);
}

function expandHeatNodes(nodes, weightGetter, detailRings = 2) {
  const pts = [];
  (nodes || []).forEach((n, idx) => {
    const lat = n[0];
    const lon = n[1];
    const w = Math.max(0.06, Math.min(1.0, weightGetter(n)));
    const spread = n[n.length - 1] || 0.009;
    const lonScale = 1 / Math.max(0.35, Math.cos(lat * Math.PI / 180));

    if (isInNorthernIreland(lat, lon)) {
      pts.push([lat, lon, w]);
    }

    // Inner Gaussian ring (6 samples at ~0.36 * spread)
    const innerCount = 6;
    for (let k = 0; k < innerCount; k++) {
      const jit = (hash01(idx * 17 + k, lat) - 0.5) * 0.28;
      const ang = (k / innerCount) * Math.PI * 2 + (lat * 11) + jit * 0.4;
      const r = spread * (0.36 * (1 + jit));
      const pLat = lat + Math.sin(ang) * r;
      const pLon = lon + Math.cos(ang) * r * lonScale;
      if (isValidLandHeatPoint(pLat, pLon)) {
        pts.push([pLat, pLon, w * 0.78]);
      }
    }

    // Outer Gaussian ring (12 samples at ~0.74 * spread) for smooth contour falloff
    if (detailRings >= 2) {
      const outerCount = 12;
      for (let k = 0; k < outerCount; k++) {
        const jit = (hash01(idx * 31 + k, lon) - 0.5) * 0.28;
        const ang = (k / outerCount) * Math.PI * 2 + (lon * 17) + jit * 0.35;
        const r = spread * (0.74 * (1 + jit));
        const pLat = lat + Math.sin(ang) * r;
        const pLon = lon + Math.cos(ang) * r * lonScale;
        if (isValidLandHeatPoint(pLat, pLon)) {
          pts.push([pLat, pLon, w * 0.42]);
        }
      }
    }
  });
  return pts;
}

function expandHeatCorridor(corridors, weightMult, stepDeg = 0.018) {
  const pts = [];
  (corridors || []).forEach((cor, cIdx) => {
    const poly = cor.pts || [];
    const baseW = Math.max(0.08, Math.min(1.0, (cor.weight || 0.5) * weightMult));
    for (let i = 0; i < poly.length - 1; i++) {
      const [lat1, lon1] = poly[i];
      const [lat2, lon2] = poly[i + 1];
      const dLat = lat2 - lat1;
      const dLon = lon2 - lon1;
      const segLen = Math.hypot(dLat, dLon);
      const steps = Math.max(1, Math.ceil(segLen / stepDeg));
      const lonScale = 1 / Math.max(0.35, Math.cos(((lat1 + lat2) * 0.5) * Math.PI / 180));
      const nLen = Math.max(1e-6, segLen);
      const perpLat = (-dLon / nLen) * 0.0028;
      const perpLon = (dLat / nLen) * 0.0028 * lonScale;

      for (let s = 0; s <= steps; s++) {
        if (i > 0 && s === 0) continue;
        const t = s / steps;
        const pLat = lat1 + dLat * t;
        const pLon = lon1 + dLon * t;
        if (isValidLandHeatPoint(pLat, pLon)) {
          pts.push([pLat, pLon, baseW]);
        }
        // Subtle lateral lane shoulder samples for continuous motorway width
        if ((s + cIdx) % 2 === 0) {
          if (isValidLandHeatPoint(pLat + perpLat, pLon + perpLon)) {
            pts.push([pLat + perpLat, pLon + perpLon, baseW * 0.52]);
          }
          if (isValidLandHeatPoint(pLat - perpLat, pLon - perpLon)) {
            pts.push([pLat - perpLat, pLon - perpLon, baseW * 0.52]);
          }
        }
      }
    }
  });
  return pts;
}

function getDiurnalPhoneProfile() {
  const now = new Date();
  const h = now.getHours() + now.getMinutes() / 60;
  const dow = now.getDay();
  const isWeekend = dow === 0 || dow === 6;

  let dayW = 0.22;
  let eveW = 0.25;
  let nightW = 0.25;
  let commuteW = 0.18;
  let homeW = 0.45;
  let regimeLabel = 'Overnight Residential';

  if (h >= 7 && h < 9.5) {
    const t = (h - 7) / 2.5;
    dayW = 0.42 + 0.45 * t;
    eveW = 0.18;
    nightW = 0.28 * (1 - t);
    commuteW = isWeekend ? 0.38 : 0.96;
    homeW = 0.56 - 0.24 * t;
    regimeLabel = isWeekend ? 'Weekend Morning' : 'Morning Commute';
  } else if (h >= 9.5 && h < 16.5) {
    dayW = isWeekend ? 0.82 : 0.96;
    eveW = isWeekend ? 0.34 : 0.22;
    nightW = 0.08;
    commuteW = isWeekend ? 0.58 : 0.52;
    homeW = isWeekend ? 0.38 : 0.24;
    regimeLabel = isWeekend ? 'Weekend Daytime' : 'Daytime Peak';
  } else if (h >= 16.5 && h < 19) {
    const t = (h - 16.5) / 2.5;
    dayW = 0.72 * (1 - 0.55 * t);
    eveW = 0.55 + 0.35 * t;
    nightW = 0.12;
    commuteW = isWeekend ? 0.55 : 0.94;
    homeW = 0.32 + 0.26 * t;
    regimeLabel = isWeekend ? 'Weekend Late Afternoon' : 'Evening Commute';
  } else if (h >= 19 && h < 23) {
    const t = (h - 19) / 4;
    dayW = 0.18 * (1 - 0.5 * t);
    eveW = 0.88 - 0.38 * t;
    nightW = 0.28 + 0.36 * t;
    commuteW = 0.34 * (1 - 0.5 * t);
    homeW = 0.56 + 0.22 * t;
    regimeLabel = 'Evening Leisure';
  } else {
    dayW = 0.10;
    eveW = 0.16;
    nightW = 0.86;
    commuteW = 0.12;
    homeW = 0.80;
    regimeLabel = 'Overnight Residential';
  }

  return { dayW, eveW, nightW, commuteW, homeW, regimeLabel };
}

const specialHeatMeta = {
  homes: { label: 'Homes', count: 0, sub: 'NI Dwelling Density' },
  phones: { label: 'Phones', count: 0, sub: 'Non-GPS Telemetry' },
  wealth: { label: 'Wealth', count: 0, sub: 'Property Affluence' },
  business: { label: 'Business', count: 0, sub: 'Size-Weighted Commerce' }
};

function buildSpecialHeatmapPoints(kind) {
  const hd = window.STATUS_HEAT_DATA || {};

  if (kind === 'homes') {
    const pts = expandHeatNodes(hd.homes, n => n[2], 2);
    specialHeatMeta.homes.count = pts.length;
    specialHeatMeta.homes.sub = `${(hd.homes || []).length} NI wards`;
    return pts;
  }

  if (kind === 'wealth') {
    const pts = expandHeatNodes(hd.wealth, n => n[2], 2);
    specialHeatMeta.wealth.count = pts.length;
    specialHeatMeta.wealth.sub = `${(hd.wealth || []).length} prime corridors`;
    return pts;
  }

  if (kind === 'phones') {
    const p = getDiurnalPhoneProfile();
    const pts = [];

    // 1. 3-phase diurnal cellular/footfall hubs
    pts.push(...expandHeatNodes(hd.phoneHubs, n => n[2] * p.dayW + n[3] * p.eveW + n[4] * p.nightW, 2));

    // 2. Motorway & A-road commuter ribbons
    pts.push(...expandHeatCorridor(hd.corridors, 0.35 + p.commuteW * 0.50, 0.018));

    // 3. Residential homes (resting phones peak overnight)
    pts.push(...expandHeatNodes(hd.homes, n => n[2] * p.homeW, 1));

    // 4. CNI communications, transport & health sites (masts, stations, hospitals)
    const cniPhoneNodes = [];
    (state.data.cni?.items || []).forEach(item => {
      if (!hasCoords(item)) return;
      if (item.sector === 'communications') {
        cniPhoneNodes.push([item.lat, item.lon, 0.68, 0.006]);
      } else if (item.sector === 'transport') {
        cniPhoneNodes.push([item.lat, item.lon, 0.48 + 0.34 * p.commuteW, 0.005]);
      } else if (item.sector === 'health') {
        cniPhoneNodes.push([item.lat, item.lon, 0.64, 0.005]);
      }
    });
    pts.push(...expandHeatNodes(cniPhoneNodes, n => n[2], 1));

    // 5. Live non-GPS activity telemetry (bikes, car parks, trains, TWNI traffic/journeys, AQ, all FSA shops)
    (state.data.bikes?.items || []).forEach(b => {
      if (!hasCoords(b)) return;
      pts.push([b.lat, b.lon, Math.min(0.88, 0.24 + ((b.activityPct || 0) / 100) * 0.62)]);
    });
    (state.data.carparks?.items || []).forEach(cp => {
      if (!hasCoords(cp)) return;
      let w = Math.min(0.62, 0.18 + Math.sqrt(Math.max(10, cp.totalSpaces || 30)) * 0.012);
      if (cp.latestCheckin) {
        const s = cp.latestCheckin.status;
        w = s === 'Full' ? 0.90 : (s === 'Busy' ? 0.74 : (s === 'Moderate' ? 0.48 : 0.24));
      }
      pts.push([cp.lat, cp.lon, w * (0.55 + 0.45 * (p.dayW + p.eveW * 0.6))]);
    });
    (state.data.trains?.items || []).forEach(tr => {
      if (hasCoords(tr)) pts.push([tr.lat, tr.lon, 0.72]);
    });
    (state.data.twni?.cameras || []).forEach(cam => {
      if (hasCoords(cam)) pts.push([cam.lat, cam.lon, 0.22 + 0.36 * p.commuteW]);
    });
    (state.data.twni?.journeyTimes || []).forEach(jt => {
      if (hasCoords(jt)) pts.push([jt.lat, jt.lon, 0.34 + 0.42 * p.commuteW]);
    });
    (state.data.airquality?.items || []).forEach(aq => {
      if (hasCoords(aq)) pts.push([aq.lat, aq.lon, aq.signal === 'ELEVATED' ? 0.66 : 0.32]);
    });
    (state.data.businesses?.items || []).forEach(b => {
      if (hasCoords(b)) pts.push([b.lat, b.lon, 0.16 + 0.20 * (p.dayW * 0.7 + p.eveW * 0.5)]);
    });

    specialHeatMeta.phones.count = pts.length;
    specialHeatMeta.phones.sub = p.regimeLabel;
    return pts;
  }

  if (kind === 'business') {
    const pts = [];
    pts.push(...expandHeatNodes(hd.megaBusinesses, n => n[2], 2));

    // All FSA businesses weighted by 4-tier enterprise size
    (state.data.businesses?.items || []).forEach(b => {
      if (!hasCoords(b)) return;
      const name = String(b.name || '').toLowerCase();
      const type = String(b.type || '').toLowerCase();
      let weight = 0.22;

      if (/tesco\s*extra|asda|sainsbury|marks\s*&?\s*spencer|m&s|ikea|b&q|costco|almac|randox|wrightbus|caterpillar|seagate|norbrook|terex|moy park|hospital|hotel|university|airport/.test(name) ||
          /hypermarket|manufacturer|distributor|hospital/.test(type)) {
        weight = 0.90;
      } else if (/tesco|lidl|aldi|dunelm|boots|next|argos|currys|smyths|homebase|b&m|home bargains|supervalu|eurospar|shopping centre|retail park/.test(name) ||
                 /supermarket|hotel/.test(type)) {
        weight = 0.62;
      } else if (/spar|centra|mace|vivo|maxol|bp|esso|texaco|applegreen|mcdonald|kfc|subway|greggs|nando|starbucks|costa|tim hortons|jd\s|sports direct|farmfoods|iceland/.test(name) ||
                 /restaurant|pub|bar|nightclub/.test(type)) {
        weight = 0.42;
      } else if (/takeaway|sandwich|cafe|coffee|bakery|deli|mobile/.test(name + ' ' + type)) {
        weight = 0.20;
      }
      pts.push([b.lat, b.lon, weight]);
    });

    // Live fuel forecourts
    (state.data.fuel?.items || []).forEach(f => {
      if (hasCoords(f)) pts.push([f.lat, f.lon, 0.45]);
    });

    // Commercial & retail parking footprint across all 6 counties
    (state.data.carparks?.items || []).forEach(cp => {
      if (!hasCoords(cp)) return;
      const spaces = Math.max(15, Number(cp.totalSpaces || 40));
      const w = Math.min(0.68, 0.18 + (spaces / 2200) * 0.50);
      pts.push([cp.lat, cp.lon, w]);
    });

    // Commercial/industrial CNI facilities with tight 1-ring footprint
    const cniBizNodes = [];
    (state.data.cni?.items || []).forEach(item => {
      if (!hasCoords(item)) return;
      if (['energy', 'finance', 'food', 'transport', 'data_centres', 'chemicals', 'health'].includes(item.sector)) {
        cniBizNodes.push([item.lat, item.lon, 0.78, 0.005]);
      }
    });
    pts.push(...expandHeatNodes(cniBizNodes, n => n[2], 1));

    specialHeatMeta.business.count = pts.length;
    specialHeatMeta.business.sub = `${(hd.megaBusinesses || []).length} hubs + ${(state.data.businesses?.items || []).length} firms`;
    return pts;
  }

  return [];
}

const HEATMAP_GRADIENTS = {
  activity: { 0.12: '#0284c7', 0.30: '#06b6d4', 0.50: '#10b981', 0.70: '#facc15', 0.86: '#f97316', 1.0: '#f43f5e' },
  homes:    { 0.12: '#0369a1', 0.30: '#0ea5e9', 0.50: '#f59e0b', 0.72: '#f97316', 0.88: '#ef4444', 1.0: '#fef08a' },
  phones:   { 0.12: '#1d4ed8', 0.30: '#0ea5e9', 0.50: '#8b5cf6', 0.72: '#d946ef', 0.88: '#f43f5e', 1.0: '#fdf2f8' },
  wealth:   { 0.12: '#064e3b', 0.30: '#059669', 0.52: '#10b981', 0.72: '#84cc16', 0.88: '#facc15', 1.0: '#fef9c3' },
  business: { 0.12: '#312e81', 0.30: '#6366f1', 0.50: '#ec4899', 0.72: '#f97316', 0.88: '#ef4444', 1.0: '#fef08a' }
};

const HEATMAP_MAX_WEIGHTS = {
  activity: 1.5,
  homes: 1.85,
  phones: 2.1,
  wealth: 1.75,
  business: 1.9
};

function getHeatLayerOptions(kind, zoom = map.getZoom()) {
  const z = Math.round(zoom || 9);
  let radius = 17;
  let blur = 15;
  if (z <= 8) { radius = 13; blur = 12; }
  else if (z === 9) { radius = 17; blur = 15; }
  else if (z === 10) { radius = 21; blur = 18; }
  else if (z === 11) { radius = 25; blur = 20; }
  else if (z === 12) { radius = 29; blur = 23; }
  else if (z === 13) { radius = 34; blur = 26; }
  else {
    radius = Math.min(54, 38 + (z - 14) * 5);
    blur = Math.min(42, 29 + (z - 14) * 4);
  }

  return {
    radius,
    blur,
    maxZoom: 16,
    minOpacity: 0.20,
    max: HEATMAP_MAX_WEIGHTS[kind] || 1.6,
    gradient: HEATMAP_GRADIENTS[kind] || HEATMAP_GRADIENTS.activity
  };
}

function updateHeatmapZoomResolution() {
  const z = map.getZoom();
  if (layers.heatmap && map.hasLayer(layers.heatmap) && typeof layers.heatmap.setOptions === 'function') {
    layers.heatmap.setOptions(getHeatLayerOptions('activity', z));
  }
  ['homes', 'phones', 'wealth', 'business'].forEach(kind => {
    const lyr = layers.specialHeatmaps[kind];
    if (lyr && map.hasLayer(lyr) && typeof lyr.setOptions === 'function') {
      lyr.setOptions(getHeatLayerOptions(kind, z));
    }
  });
}
map.on('zoomend', updateHeatmapZoomResolution);

function gradientCssFromStops(stops) {
  const entries = Object.entries(stops || {})
    .sort((a, b) => Number(a[0]) - Number(b[0]))
    .map(([pos, col]) => `${col} ${Math.round(Number(pos) * 100)}%`);
  return `linear-gradient(90deg, ${entries.join(', ')})`;
}

function renderHeatmapLegend() {
  const el = document.getElementById('heatmapLegend');
  if (!el) return;
  const activeKinds = ['homes', 'phones', 'wealth', 'business'].filter(isSpecialHeatmapChecked);
  if (!activeKinds.length) {
    el.classList.add('hidden');
    el.innerHTML = '';
    return;
  }
  el.classList.remove('hidden');
  el.innerHTML = activeKinds.map(kind => {
    const meta = specialHeatMeta[kind] || { label: kind, count: 0, sub: '' };
    const ramp = gradientCssFromStops(HEATMAP_GRADIENTS[kind]);
    return `
      <div class="hleg-item">
        <div class="hleg-head">
          <span class="hleg-title">${escapeHtml(meta.label)}${meta.sub ? ` <span class="hleg-sub">· ${escapeHtml(meta.sub)}</span>` : ''}</span>
          <span class="hleg-pts mono">${meta.count.toLocaleString()} pts</span>
        </div>
        <div class="hleg-bar-row">
          <span class="hleg-end">Low</span>
          <div class="hleg-bar" style="background:${ramp};"></div>
          <span class="hleg-end">High</span>
        </div>
      </div>
    `;
  }).join('');
}

function isSpecialHeatmapChecked(kind) {
  const cb = document.querySelector(`input[data-heatmap="${kind}"]`);
  return cb ? cb.checked : false;
}

function syncHeatmapButtonBadge() {
  const btn = document.getElementById('heatmapMenuBtn');
  if (btn) {
    const anyActive = ['homes', 'phones', 'wealth', 'business'].some(isSpecialHeatmapChecked);
    btn.classList.toggle('has-active', anyActive);
  }
  renderHeatmapLegend();
}

function rebuildSpecialHeatmaps() {
  const z = map.getZoom();
  ['homes', 'phones', 'wealth', 'business'].forEach(kind => {
    const old = layers.specialHeatmaps[kind];
    if (old && map.hasLayer(old)) map.removeLayer(old);

    const pts = buildSpecialHeatmapPoints(kind);
    const layer = L.heatLayer(pts, getHeatLayerOptions(kind, z));
    layers.specialHeatmaps[kind] = layer;
    if (isSpecialHeatmapChecked(kind)) layer.addTo(map);
  });
  syncHeatmapButtonBadge();
}

function closeHeatmapDropdown() {
  const dd = document.getElementById('heatmapDropdown');
  const btn = document.getElementById('heatmapMenuBtn');
  if (dd) dd.classList.add('hidden');
  if (btn) {
    btn.classList.remove('open');
    btn.setAttribute('aria-expanded', 'false');
  }
}

function toggleHeatmapDropdown() {
  const dd = document.getElementById('heatmapDropdown');
  const btn = document.getElementById('heatmapMenuBtn');
  if (!dd || !btn) return;
  const willOpen = dd.classList.contains('hidden');
  if (willOpen) closeMenuDropdown();
  dd.classList.toggle('hidden', !willOpen);
  btn.classList.toggle('open', willOpen);
  btn.setAttribute('aria-expanded', willOpen ? 'true' : 'false');
}

rebuildSpecialHeatmaps();

// === SEARCH BAR, INSPECT AREA & LOCATION SHEET ===

function syncHeaderHeight() {
  const hdr = document.querySelector('.top-header');
  if (hdr) {
    const h = Math.round(hdr.getBoundingClientRect().height);
    if (h > 0) document.documentElement.style.setProperty('--header-h', `${h}px`);
  }
}

function closeMenuDropdown() {
  const dd = document.getElementById('menuDropdown');
  const btn = document.getElementById('menuToggleBtn');
  if (dd) dd.classList.add('hidden');
  if (btn) {
    btn.classList.remove('open');
    btn.setAttribute('aria-expanded', 'false');
  }
  document.body.classList.remove('menu-open');
}

function toggleMenuDropdown() {
  const dd = document.getElementById('menuDropdown');
  const btn = document.getElementById('menuToggleBtn');
  if (!dd || !btn) return;
  const willOpen = dd.classList.contains('hidden');
  if (willOpen) {
    syncHeaderHeight();
    hideLocationSheet();
    closeHeatmapDropdown();
  }
  dd.classList.toggle('hidden', !willOpen);
  btn.classList.toggle('open', willOpen);
  btn.setAttribute('aria-expanded', willOpen ? 'true' : 'false');
  document.body.classList.toggle('menu-open', willOpen);
}

function hideLocationSheet() {
  state.inspectedLocation = null;
  layers.searchTarget.clearLayers();
  const sheet = document.getElementById('locationSheet');
  if (sheet) sheet.classList.add('hidden');
  document.body.classList.remove('sheet-open');
  document.querySelectorAll('.nav-btn').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.zone === 'overview');
  });
  state.activeZone = 'overview';
}

function resetToOverview() {
  closeMenuDropdown();
  if (state.activeView !== 'map') switchView('map');
  hideLocationSheet();
  map.flyTo(NI_CENTER, 9, { duration: 0.85 });
}

function renderQuickStatsHtml(loc, scoreLabel, scoreColor) {
  const wx = loc.liveWeather || (() => {
    const stations = state.data.niweather?.items || [];
    if (!stations.length) return null;
    return [...stations].sort((a, b) => distMiles(loc.lat, loc.lon, a.lat, a.lon) - distMiles(loc.lat, loc.lon, b.lat, b.lon))[0];
  })();
  const aqHubs = state.data.airquality?.items || [];
  const nearAq = aqHubs.length
    ? [...aqHubs].sort((a, b) => distMiles(loc.lat, loc.lon, a.lat, a.lon) - distMiles(loc.lat, loc.lon, b.lat, b.lon))[0]
    : null;
  const airCol = nearAq && nearAq.signal === 'ELEVATED' ? '#f43f5e' : '#10b981';

  return `
    <div class="hero-tile" style="--tile-col:#38bdf8;"><span class="tile-k">Temp</span><span class="tile-v">${wx ? `${wx.temperatureC}°C` : '—'}</span></div>
    <div class="hero-tile" style="--tile-col:#2dd4bf;"><span class="tile-k">Wind</span><span class="tile-v">${wx ? `${wx.windKmh} km/h` : '—'}</span></div>
    <div class="hero-tile" style="--tile-col:${airCol};"><span class="tile-k">Air AQI</span><span class="tile-v">${nearAq ? `${nearAq.aqi} · ${nearAq.signal}` : '—'}</span></div>
    <div class="hero-tile" style="--tile-col:${scoreColor};"><span class="tile-k">Activity</span><span class="tile-v">${scoreLabel}</span></div>
  `;
}

async function fetchLocationWeather(loc) {
  try {
    const url = `https://api.open-meteo.com/v1/forecast?latitude=${loc.lat}&longitude=${loc.lon}&current=temperature_2m,wind_speed_10m,weather_code,cloud_cover`;
    const res = await fetch(url, { cache: 'no-store' });
    if (!res.ok) return;
    const data = await res.json();
    const cur = data?.current;
    if (!cur || !state.inspectedLocation) return;
    if (Math.abs(state.inspectedLocation.lat - loc.lat) > 0.001 || Math.abs(state.inspectedLocation.lon - loc.lon) > 0.001) return;
    state.inspectedLocation.liveWeather = {
      temperatureC: cur.temperature_2m,
      windKmh: cur.wind_speed_10m,
      weatherCode: cur.weather_code,
      cloudCover: cur.cloud_cover
    };
    const statsEl = document.getElementById('zoneQuickStats');
    if (statsEl) {
      statsEl.innerHTML = renderQuickStatsHtml(
        state.inspectedLocation,
        state.inspectedLocation.scoreLabel || 'MODERATE',
        state.inspectedLocation.scoreColor || '#38bdf8'
      );
    }
  } catch {}
}

function toggleBlock(id, hasItems) {
  const el = document.getElementById(id);
  if (el) el.classList.toggle('hidden', !hasItems);
}

function renderLocationSheet() {
  const sheet = document.getElementById('locationSheet');
  const loc = state.inspectedLocation;
  if (!sheet || !loc) {
    if (sheet) sheet.classList.add('hidden');
    document.body.classList.remove('sheet-open');
    return;
  }

  sheet.style.setProperty('--sheet-accent', loc.accent || '#38bdf8');
  sheet.classList.remove('hidden');
  document.body.classList.add('sheet-open');
  setText('zoneCatPill', loc.category || 'LIVE');
  setText('zoneTitle', loc.title);

  // Clicked marker hero card
  const heroEl = document.getElementById('markerHero');
  if (heroEl) {
    if (loc.heroHtml) {
      heroEl.innerHTML = loc.heroHtml;
      heroEl.classList.remove('hidden');
      if (loc.camId) {
        resolveCameraPreview(loc.camId).then(j => {
          const img = document.getElementById('heroCamImg');
          if (img && j && j.ok && j.imageUrl) img.src = j.imageUrl;
        }).catch(() => {});
      }
    } else {
      heroEl.innerHTML = '';
      heroEl.classList.add('hidden');
    }
  }

  const radius = loc.radiusMiles || 4;

  // Nearest 4 Live CCTV Cameras
  const allCams = state.data.twni?.cameras || [];
  const nearCams = allCams
    .map(c => ({ ...c, zoneDist: distMiles(loc.lat, loc.lon, c.lat, c.lon) }))
    .sort((a, b) => a.zoneDist - b.zoneDist)
    .slice(0, 4);

  toggleBlock('blockCams', nearCams.length > 0);
  const strip = document.getElementById('zoneCctvStrip');
  if (strip && nearCams.length) {
    strip.innerHTML = nearCams.map(cam => `
      <div class="cctv-thumb js-open-cam" data-cam-id="${escapeHtml(cam.id)}" data-cam-name="${escapeHtml(cam.name)}" data-lat="${cam.lat}" data-lon="${cam.lon}">
        <img id="thumb_cam_${escapeHtml(cam.id)}" alt="${escapeHtml(cam.name)}" />
        <div class="cctv-thumb-meta">
          <div class="cctv-thumb-title" title="${escapeHtml(cam.name)}">${escapeHtml(cam.name)}</div>
          <div class="cctv-thumb-dist">${cam.zoneDist.toFixed(1)} mi</div>
        </div>
      </div>
    `).join('');

    nearCams.forEach(async cam => {
      try {
        const j = await resolveCameraPreview(cam.id);
        const img = document.getElementById(`thumb_cam_${cam.id}`);
        if (img && j.ok && j.imageUrl) img.src = j.imageUrl;
      } catch {}
    });
  }

  // Nearby Car Parks
  const allParks = state.data.carparks?.items || [];
  const sortedParks = allParks
    .map(p => ({ ...p, zoneDist: distMiles(loc.lat, loc.lon, p.lat, p.lon) }))
    .sort((a, b) => a.zoneDist - b.zoneDist);
  const nearParks = sortedParks.filter(p => p.zoneDist <= Math.max(radius, 4) || (loc.zoneId && p.zone === loc.zoneId)).slice(0, 5);
  const cpDisplay = nearParks.length ? nearParks : sortedParks.slice(0, 4);

  toggleBlock('blockParks', cpDisplay.length > 0);
  const cpList = document.getElementById('zoneCarparkList');
  if (cpList && cpDisplay.length) {
    cpList.innerHTML = cpDisplay.map(cp => {
      const col = cp.latestCheckin ? '#10b981' : '#a78bfa';
      const valText = cp.latestCheckin
        ? (cp.latestCheckin.estimatedCars !== null && cp.latestCheckin.estimatedCars !== undefined
            ? `${cp.latestCheckin.estimatedCars} cars · ${cp.latestCheckin.status}`
            : cp.latestCheckin.status)
        : (cp.totalSpaces ? `${cp.totalSpaces} bays` : 'Open');
      return `
        <div class="clean-row" style="--row-col:${col};" data-cp-id="${escapeHtml(cp.id)}">
          <span class="row-name">${escapeHtml(cp.name)}</span>
          <span class="row-val">${escapeHtml(valText)}</span>
        </div>
      `;
    }).join('');

    cpList.querySelectorAll('.clean-row[data-cp-id]').forEach(el => {
      el.addEventListener('click', () => {
        ensureLayerVisible('carparks');
        const marker = state.carparkMarkersById[el.dataset.cpId];
        if (marker) map.flyTo(marker.getLatLng(), Math.max(map.getZoom(), 16), { duration: 0.65 });
      });
    });
  }

  const sel = document.getElementById('checkinLocation');
  if (sel) {
    const prevVal = sel.value;
    sel.innerHTML = (cpDisplay.length ? cpDisplay : allParks.slice(0, 12))
      .map(cp => `<option value="${escapeHtml(cp.id)}" data-zone="${escapeHtml(cp.zone)}">${escapeHtml(cp.name)}</option>`)
      .join('');
    if (loc.carparkId && sel.querySelector(`option[value="${loc.carparkId}"]`)) {
      sel.value = loc.carparkId;
    } else if (loc.zoneId === 'subway' && sel.querySelector('option[value="subway_spar_moira"]')) {
      sel.value = 'subway_spar_moira';
    } else if (prevVal && sel.querySelector(`option[value="${prevVal}"]`)) {
      sel.value = prevVal;
    }
  }

  // Nearby CNI (Top 5)
  const allCni = state.data.cni?.items || [];
  const nearCni = allCni
    .map(c => ({ ...c, zoneDist: distMiles(loc.lat, loc.lon, c.lat, c.lon) }))
    .sort((a, b) => a.zoneDist - b.zoneDist)
    .slice(0, 5);
  toggleBlock('blockCni', nearCni.length > 0);
  const cniEl = document.getElementById('zoneCniList');
  if (cniEl && nearCni.length) {
    cniEl.innerHTML = nearCni.map(c => {
      const sec = CNI_SECTOR_BY_ID[c.sector] || { label: c.sector, color: '#f59e0b' };
      return `
        <div class="clean-row" style="--row-col:${sec.color};" data-lat="${c.lat}" data-lon="${c.lon}" data-layer="cni:${escapeHtml(c.sector)}">
          <span class="row-name">${escapeHtml(c.name)}</span>
          <span class="row-val">${escapeHtml(sec.label)}</span>
        </div>
      `;
    }).join('');
    cniEl.querySelectorAll('.clean-row').forEach(el => {
      el.addEventListener('click', () => locateOnMap(el.dataset.lat, el.dataset.lon, 15, el.dataset.layer));
    });
  }

  // Nearby Fuel (Top 4)
  const allFuel = state.data.fuel?.items || [];
  const nearFuel = allFuel
    .map(f => ({ ...f, zoneDist: distMiles(loc.lat, loc.lon, f.lat, f.lon) }))
    .sort((a, b) => a.zoneDist - b.zoneDist)
    .slice(0, 4);
  toggleBlock('blockFuel', nearFuel.length > 0);
  const fuelEl = document.getElementById('zoneFuelList');
  if (fuelEl && nearFuel.length) {
    fuelEl.innerHTML = nearFuel.map(f => `
      <div class="clean-row" style="--row-col:#facc15;" data-lat="${f.lat}" data-lon="${f.lon}" data-layer="fuel">
        <span class="row-name">${escapeHtml(f.brand)}</span>
        <span class="row-val">${f.e10 ? `${f.e10}p` : '—'} / ${f.b7 ? `${f.b7}p` : '—'}</span>
      </div>
    `).join('');
    fuelEl.querySelectorAll('.clean-row').forEach(el => {
      el.addEventListener('click', () => locateOnMap(el.dataset.lat, el.dataset.lon, 16, 'fuel'));
    });
  }

  // Nearby Roads, Journeys, Bikes & Rivers (Top 5)
  const intelItems = [];
  const nearWorks = (state.data.twni?.roadworks || [])
    .map(r => ({ ...r, zoneDist: distMiles(loc.lat, loc.lon, r.lat, r.lon) }))
    .filter(r => r.zoneDist <= Math.max(radius, 5))
    .sort((a, b) => a.zoneDist - b.zoneDist)
    .slice(0, 2);
  nearWorks.forEach(w => {
    intelItems.push({ name: w.summary, val: w.severity || 'WORK', col: '#f43f5e', lat: w.lat, lon: w.lon, layer: 'roadworks' });
  });

  (state.data.twni?.journeyTimes || [])
    .map(j => ({ ...j, zoneDist: distMiles(loc.lat, loc.lon, j.lat, j.lon) }))
    .filter(j => j.zoneDist <= Math.max(radius, 8))
    .sort((a, b) => a.zoneDist - b.zoneDist)
    .slice(0, 2)
    .forEach(j => {
      intelItems.push({ name: j.summary, val: j.timeMins || 'LIVE', col: '#fb923c', lat: j.lat, lon: j.lon, layer: 'journeys' });
    });

  const nearBikes = (state.data.bikes?.items || [])
    .map(b => ({ ...b, zoneDist: distMiles(loc.lat, loc.lon, b.lat, b.lon) }))
    .filter(b => b.zoneDist <= Math.max(radius, 3));
  if (nearBikes.length) {
    const out = nearBikes.reduce((a, b) => a + (b.docksAvailable || 0), 0);
    const cap = nearBikes.reduce((a, b) => a + (b.capacity || 0), 0);
    const pct = cap > 0 ? Math.round((out / cap) * 100) : 0;
    intelItems.unshift({ name: 'Belfast Bikes', val: `${pct}%`, col: '#10b981', lat: nearBikes[0].lat, lon: nearBikes[0].lon, layer: 'bikes' });
  }

  (state.data.rivers?.items || [])
    .map(r => ({ ...r, zoneDist: distMiles(loc.lat, loc.lon, r.lat, r.lon) }))
    .sort((a, b) => a.zoneDist - b.zoneDist)
    .slice(0, 2)
    .forEach(rv => {
      intelItems.push({ name: rv.name, val: `${rv.currentM3s} m³/s`, col: rv.status === 'ELEVATED' ? '#f59e0b' : '#06b6d4', lat: rv.lat, lon: rv.lon, layer: 'rivers' });
    });

  const shownIntel = intelItems.slice(0, 5);
  toggleBlock('blockTransit', shownIntel.length > 0);
  const intelEl = document.getElementById('zoneIntelList');
  if (intelEl && shownIntel.length) {
    intelEl.innerHTML = shownIntel.map(it => `
      <div class="clean-row" style="--row-col:${it.col};" data-lat="${it.lat}" data-lon="${it.lon}" data-layer="${it.layer}">
        <span class="row-name">${escapeHtml(it.name)}</span>
        <span class="row-val">${escapeHtml(it.val)}</span>
      </div>
    `).join('');
    intelEl.querySelectorAll('.clean-row').forEach(el => {
      el.addEventListener('click', () => locateOnMap(el.dataset.lat, el.dataset.lon, 15, el.dataset.layer));
    });
  }

  // Activity Score Tile
  let score = Math.min(35, nearWorks.length * 7);
  if (nearBikes.length > 0) {
    const out = nearBikes.reduce((a, b) => a + (b.docksAvailable || 0), 0);
    const cap = nearBikes.reduce((a, b) => a + (b.capacity || 0), 0);
    if (cap > 0) score += Math.round((out / cap) * 40);
  }
  const nearAq = (state.data.airquality?.items || [])
    .map(a => ({ ...a, d: distMiles(loc.lat, loc.lon, a.lat, a.lon) }))
    .sort((a, b) => a.d - b.d)[0];
  if (nearAq && nearAq.signal === 'ELEVATED') score += 20;
  const latestCpCheckin = cpDisplay.find(p => p.latestCheckin)?.latestCheckin;
  if (latestCpCheckin) {
    if (latestCpCheckin.status === 'Full') score += 35;
    else if (latestCpCheckin.status === 'Busy') score += 25;
    else if (latestCpCheckin.status === 'Moderate') score += 12;
  }

  let scoreLabel = 'LOW';
  let scoreColor = '#10b981';
  if (score >= 65) { scoreLabel = 'HIGH'; scoreColor = '#f43f5e'; }
  else if (score >= 40) { scoreLabel = 'ELEVATED'; scoreColor = '#f59e0b'; }
  else if (score >= 18) { scoreLabel = 'MODERATE'; scoreColor = '#38bdf8'; }

  loc.scoreLabel = scoreLabel;
  loc.scoreColor = scoreColor;
  const statsEl = document.getElementById('zoneQuickStats');
  if (statsEl) statsEl.innerHTML = renderQuickStatsHtml(loc, scoreLabel, scoreColor);
}

function selectLocation({ title, subtitle = '', lat, lon, zoom = 15, radiusMiles = 3, layerName = null, zoneId = null, carparkId = null, camId = null }) {
  closeMenuDropdown();
  if (state.activeView !== 'map') switchView('map');
  if (layerName) ensureLayerVisible(layerName);

  const nLat = Number(lat);
  const nLon = Number(lon);
  if (isNaN(nLat) || isNaN(nLon)) return;

  if (zoneId === 'subway' && state.basemap !== 'satellite') {
    setBasemap('satellite');
  }

  layers.searchTarget.clearLayers();
  if (zoneId !== 'subway') {
    L.circle([nLat, nLon], {
      radius: radiusMiles * 1609.34,
      color: '#38bdf8',
      weight: 1.5,
      dashArray: '6 6',
      fillColor: '#38bdf8',
      fillOpacity: 0.06,
      interactive: false
    }).addTo(layers.searchTarget);

    const searchPin = L.marker([nLat, nLon], {
      icon: L.divIcon({
        className: '',
        html: '<div class="mk-search-pin"></div>',
        iconSize: [22, 22],
        iconAnchor: [11, 11]
      }),
      zIndexOffset: 950
    }).bindTooltip(escapeHtml(title), { direction: 'top', offset: [0, -14], className: 'status-tooltip' });

    searchPin.on('click', (e) => {
      L.DomEvent.stopPropagation(e);
      openMarkerSheet({ title, category: 'LOCATION', accent: '#38bdf8', lat: nLat, lon: nLon });
    });
    searchPin.addTo(layers.searchTarget);
  }

  state.activeZone = zoneId || 'search';
  document.querySelectorAll('.nav-btn').forEach(btn => {
    btn.classList.toggle('active', zoneId ? btn.dataset.zone === zoneId : false);
  });

  let heroHtml = '';
  if (camId) {
    heroHtml = `<div class="hero-cam-box js-open-cam" data-cam-id="${escapeHtml(camId)}" data-cam-name="${escapeHtml(title)}" data-lat="${nLat}" data-lon="${nLon}"><img id="heroCamImg" alt="${escapeHtml(title)}" /></div>`;
  } else if (carparkId || zoneId === 'subway') {
    const cp = (state.data.carparks?.items || []).find(p => p.id === (carparkId || 'subway_spar_moira'));
    if (cp) {
      const tiles = [
        ['Bays', cp.totalSpaces ? `${cp.totalSpaces}` : 'Open', '#a78bfa'],
        ['Tariff', cp.tariff || 'Free', '#38bdf8']
      ];
      if (cp.latestCheckin) {
        tiles.push(['Status', cp.latestCheckin.status, '#10b981']);
      }
      heroHtml = heroTilesHtml(tiles);
    }
  }

  openMarkerSheet({
    title,
    category: zoneId === 'subway' ? 'SUBWAY / SPAR' : (camId ? 'LIVE CCTV' : (carparkId ? 'CAR PARK' : 'AREA')),
    accent: zoneId === 'subway' ? '#f43f5e' : '#38bdf8',
    lat: nLat,
    lon: nLon,
    camId,
    carparkId,
    zoneId,
    heroHtml,
    zoom
  });
}

window.inspectArea = function(title, lat, lon, subtitle = '') {
  selectLocation({ title, subtitle, lat, lon, zoom: Math.max(map.getZoom(), 15), radiusMiles: 3.5 });
};

window.openCheckinFor = function(carparkId) {
  const cp = (state.data.carparks?.items || []).find(p => p.id === carparkId);
  if (cp) {
    selectLocation({ title: cp.name, subtitle: cp.address, lat: cp.lat, lon: cp.lon, zoom: 16, carparkId: cp.id });
  } else {
    const sheet = document.getElementById('locationSheet');
    if (sheet) sheet.classList.remove('hidden');
  }
  const wrap = document.getElementById('checkinFormWrap');
  if (wrap) wrap.classList.remove('hidden');
  const sel = document.getElementById('checkinLocation');
  if (sel && sel.querySelector(`option[value="${carparkId}"]`)) sel.value = carparkId;
};

function searchLocalData(query) {
  const q = query.trim().toLowerCase();
  if (!q) return [];
  const results = [];
  const addScore = (text) => {
    const t = String(text || '').toLowerCase();
    if (!t) return 0;
    if (t === q) return 120;
    if (t.startsWith(q)) return 90;
    if (t.includes(q)) return 60;
    return 0;
  };

  NI_PLACES.forEach(p => {
    const s = Math.max(addScore(p.name), addScore(p.sub) * 0.7);
    if (s > 0) {
      results.push({
        score: s + 25,
        title: p.name,
        subtitle: p.sub,
        category: 'TOWN',
        catCls: 'cat-place',
        lat: p.lat,
        lon: p.lon,
        zoom: p.zoom || 14,
        zoneId: p.zoneId || null
      });
    }
  });

  (state.data.carparks?.items || []).forEach(cp => {
    const s = Math.max(addScore(cp.name), addScore(cp.address), addScore(cp.town));
    if (s > 0) {
      results.push({
        score: s + 12,
        title: cp.name,
        subtitle: `${cp.address}${cp.totalSpaces ? ` · ${cp.totalSpaces} bays` : ''}`,
        category: 'PARK',
        catCls: 'cat-park',
        lat: cp.lat,
        lon: cp.lon,
        zoom: 16,
        layerName: 'carparks',
        carparkId: cp.id
      });
    }
  });

  (state.data.businesses?.items || []).forEach(b => {
    const s = Math.max(addScore(b.name), addScore(b.address));
    if (s > 0) {
      results.push({
        score: s + 8,
        title: b.name,
        subtitle: `${b.type} · ${b.address}`,
        category: 'SHOP',
        catCls: 'cat-shop',
        lat: b.lat,
        lon: b.lon,
        zoom: 17,
        layerName: 'businesses'
      });
    }
  });

  (state.data.fuel?.items || []).forEach(f => {
    const s = Math.max(addScore(f.brand), addScore(f.address), addScore(f.postcode));
    if (s > 0) {
      results.push({
        score: s + 6,
        title: `${f.brand} (${f.postcode || 'NI'})`,
        subtitle: `${f.address} · E10 ${f.e10 || '—'}p`,
        category: 'FUEL',
        catCls: 'cat-fuel',
        lat: f.lat,
        lon: f.lon,
        zoom: 16,
        layerName: 'fuel'
      });
    }
  });

  (state.data.twni?.cameras || []).forEach(c => {
    const s = addScore(c.name);
    if (s > 0) {
      results.push({
        score: s + 4,
        title: c.name,
        subtitle: `TrafficWatchNI CCTV #${c.id}`,
        category: 'CCTV',
        catCls: 'cat-cctv',
        lat: c.lat,
        lon: c.lon,
        zoom: 15,
        layerName: 'cameras',
        camId: c.id
      });
    }
  });

  (state.data.rivers?.items || []).forEach(r => {
    const s = addScore(r.name);
    if (s > 0) {
      results.push({
        score: s,
        title: r.name,
        subtitle: `River Gauge · ${r.currentM3s} m³/s`,
        category: 'RIVER',
        catCls: '',
        lat: r.lat,
        lon: r.lon,
        zoom: 13,
        layerName: 'rivers'
      });
    }
  });

  (state.data.aircraft?.items || []).forEach(ac => {
    if (ac.onGround) return;
    const callsign = ac.callsign || ac.icao24 || 'FLIGHT';
    const s = Math.max(addScore(callsign), addScore(ac.registration), addScore(ac.aircraftType), addScore(ac.description));
    if (s > 0) {
      results.push({
        score: s + 11,
        title: `Flight ${callsign}${ac.aircraftType ? ` (${ac.aircraftType})` : ''}`,
        subtitle: `${Number(ac.altFeet || 0).toLocaleString()} ft · ${ac.speedKnots} kt`,
        category: 'FLIGHT',
        catCls: 'cat-cctv',
        lat: ac.lat,
        lon: ac.lon,
        zoom: 10,
        layerName: 'aircraft'
      });
    }
  });

  (state.data.cni?.items || []).forEach(c => {
    const sec = CNI_SECTOR_BY_ID[c.sector] || { label: c.sector };
    const s = Math.max(addScore(c.name), addScore(sec.label), addScore(c.subtype), addScore(c.town));
    if (s > 0) {
      results.push({
        score: s + 10,
        title: c.name,
        subtitle: `CNI (${sec.label}) · ${c.town}`,
        category: 'CNI',
        catCls: 'cat-fuel',
        lat: c.lat,
        lon: c.lon,
        zoom: 15,
        layerName: `cni:${c.sector}`
      });
    }
  });

  const seen = new Set();
  return results
    .sort((a, b) => b.score - a.score)
    .filter(item => {
      const k = `${item.title.toLowerCase()}|${item.category}`;
      if (seen.has(k)) return false;
      seen.add(k);
      return true;
    })
    .slice(0, 8);
}

function renderSearchDropdown(items) {
  const box = document.getElementById('searchResults');
  if (!box) return;
  state.searchResults = items;
  if (!items.length) {
    box.classList.add('hidden');
    box.innerHTML = '';
    return;
  }
  box.classList.remove('hidden');
  box.innerHTML = items.map((it, idx) => `
    <button type="button" class="search-item ${idx === state.searchHighlight ? 'active' : ''}" data-idx="${idx}" role="option">
      <div class="search-item-main">
        <span class="search-item-title">${escapeHtml(it.title)}</span>
        <span class="search-item-sub">${escapeHtml(it.subtitle || '')}</span>
      </div>
      <span class="search-cat ${it.catCls || ''}">${escapeHtml(it.category)}</span>
    </button>
  `).join('');

  box.querySelectorAll('.search-item').forEach(btn => {
    btn.addEventListener('click', () => {
      const pick = state.searchResults[Number(btn.dataset.idx)];
      if (!pick) return;
      const inp = document.getElementById('locationSearchInput');
      if (inp) inp.value = pick.title;
      box.classList.add('hidden');
      selectLocation(pick);
    });
  });
}

async function searchNominatimNI(query) {
  if (state.searchController) state.searchController.abort();
  state.searchController = new AbortController();
  const spin = document.getElementById('searchSpinner');
  if (spin) spin.classList.remove('hidden');
  try {
    const url = `https://nominatim.openstreetmap.org/search?format=jsonv2&limit=6&countrycodes=gb&viewbox=-8.20,55.32,-5.40,54.02&bounded=1&q=${encodeURIComponent(query)}`;
    const res = await fetch(url, { signal: state.searchController.signal, headers: { 'Accept': 'application/json' } });
    if (!res.ok) return [];
    const raw = await res.json();
    return (Array.isArray(raw) ? raw : [])
      .map(r => ({
        title: (r.display_name || '').split(',')[0].trim() || query,
        subtitle: (r.display_name || '').split(',').slice(1, 4).join(',').trim(),
        category: 'PLACE',
        catCls: 'cat-place',
        lat: Number(r.lat),
        lon: Number(r.lon),
        zoom: r.type === 'city' || r.type === 'town' ? 14 : 15
      }))
      .filter(p => isInNorthernIreland(p.lat, p.lon));
  } catch {
    return [];
  } finally {
    if (spin) spin.classList.add('hidden');
  }
}

// === ANALYTICS VIEW SWITCHER & 5 INTELLIGENCE MODULES ===

function switchView(viewId) {
  state.activeView = viewId;
  document.querySelectorAll('.sub-btn').forEach(b => {
    b.classList.toggle('active', b.dataset.view === viewId);
  });

  const overlay = document.getElementById('analyticsView');
  if (viewId === 'map') {
    overlay.classList.add('hidden');
    setTimeout(() => map.invalidateSize(), 60);
    return;
  }

  hideLocationSheet();
  closeMenuDropdown();
  overlay.classList.remove('hidden');
  renderAnalyticsView(viewId);
}

function renderAnalyticsView(viewId) {
  const titleEl = document.getElementById('analyticsTitle');
  const subEl = document.getElementById('analyticsSubtitle');
  const bodyEl = document.getElementById('analyticsContent');

  if (viewId === 'markets') {
    titleEl.textContent = 'Company & Retail Performance Pulse (Northern Ireland)';
    subEl.textContent = 'Live share-price performance vs. 1M/3M/1Y & 12M trailing avg for 12 public companies operating in NI + live NI fuel forecourts';
    bodyEl.innerHTML = buildMarketsHtml();
    wireMarketsEvents();
  } else if (viewId === 'businesses') {
    titleEl.textContent = 'Shops, Supermarkets & Business Radar (UK FSA Live Registry)';
    subEl.textContent = 'Real-time commercial directory across Moira/Subway, Maghaberry, Lisburn, and Belfast';
    bodyEl.innerHTML = buildBusinessesHtml();
    wireBusinessesEvents();
  } else if (viewId === 'camwall') {
    titleEl.textContent = 'Multi-Cam Live Wall & Frame-Delta Activity Analyzer (Northern Ireland)';
    subEl.textContent = 'Live TrafficWatchNI roadside snapshots across all 145 NI cameras with browser pixel-delta motion scanning';
    bodyEl.innerHTML = buildCamWallHtml();
    wireCamWallEvents();
  } else if (viewId === 'deltas') {
    titleEl.textContent = 'Traffic, Belfast Bikes & Air-Emission Deltas (14-Day Baseline)';
    subEl.textContent = 'Live NO2/PM2.5 vs. 14-day hourly baseline across 8 NI hubs + live Belfast Bikes utilization + NI corridor journey times';
    bodyEl.innerHTML = buildDeltasHtml();
  } else if (viewId === 'gridwater') {
    titleEl.textContent = 'Grid Energy Mix, NI River Gauges & Live Town Weather';
    subEl.textContent = 'Real-time UK National Grid carbon intensity, 8 Northern Ireland river discharge gauges (14d delta), and live NI town weather';
    bodyEl.innerHTML = buildGridWaterHtml();
    wireGridWaterEvents();
  }
}

// 1. Company & Retail Pulse
function buildMarketsHtml() {
  const mk = state.data.markets;
  const fl = state.data.fuel;

  if (!mk) return `<div class="section-card"><p class="muted">Loading company &amp; market data...</p></div>`;

  const s = mk.summary || {};
  const companyCards = (mk.items || []).map(c => {
    const pillCls = c.performanceStatus === 'OVERPERFORMING' ? 'perf-over' : (c.performanceStatus === 'UNDERPERFORMING' ? 'perf-under' : 'perf-par');
    const sparkCol = c.performanceStatus === 'OVERPERFORMING' ? '#10b981' : (c.performanceStatus === 'UNDERPERFORMING' ? '#f43f5e' : '#38bdf8');
    const vals = (c.history || []).map(h => h.close);
    return `
      <div class="company-card">
        <div class="company-top">
          <div>
            <strong>${escapeHtml(c.name)}</strong> <span class="muted mono">${escapeHtml(c.symbol)}</span>
            <div class="muted">${escapeHtml(c.sector)}</div>
          </div>
          <span class="perf-pill ${pillCls}">${escapeHtml(c.performanceStatus)}</span>
        </div>
        <div style="display:flex;align-items:baseline;justify-content:space-between;">
          <span class="mono" style="font-size:18px;font-weight:700;">${c.currentPrice} <span class="muted">${escapeHtml(c.currency)}</span></span>
          <span class="muted">12M Avg: ${c.avg12m}</span>
        </div>
        ${buildSparklineSvg(vals, sparkCol)}
        <div class="metrics-4">
          <div class="metric-cell"><span>1M</span><strong class="${deltaClass(c.change1mPct)}">${formatDelta(c.change1mPct)}</strong></div>
          <div class="metric-cell"><span>3M</span><strong class="${deltaClass(c.change3mPct)}">${formatDelta(c.change3mPct)}</strong></div>
          <div class="metric-cell"><span>1Y</span><strong class="${deltaClass(c.change1yPct)}">${formatDelta(c.change1yPct)}</strong></div>
          <div class="metric-cell"><span>vs 12M</span><strong class="${deltaClass(c.vs12mAvgPct)}">${formatDelta(c.vs12mAvgPct)}</strong></div>
        </div>
        <div class="muted">${escapeHtml(c.localPresence)}</div>
        <button class="mini-btn" onclick="locateOnMap(${c.lat}, ${c.lon}, 15)">Locate Local Hub on Map</button>
      </div>
    `;
  }).join('');

  // Fuel Table
  let fuelHtml = `<p class="muted">Loading live NI fuel forecourt prices...</p>`;
  if (fl && fl.ok) {
    const q = state.fuelSearch.trim().toLowerCase();
    const filteredFuel = (fl.items || [])
      .filter(f => !q || f.brand.toLowerCase().includes(q) || f.address.toLowerCase().includes(q) || f.postcode.toLowerCase().includes(q))
      .sort((a, b) => (a.e10 || 999) - (b.e10 || 999));

    const brandHtml = (fl.summary?.brandAverages || []).map(b =>
      `<span class="feed-chip">${escapeHtml(b.brand)} (${b.count}): E10 ${b.avgE10 || '—'}p · B7 ${b.avgB7 || '—'}p</span>`
    ).join('');

    fuelHtml = `
      <div class="filter-row">
        <input type="text" class="search-input" id="fuelSearchInput" value="${escapeHtml(state.fuelSearch)}" placeholder="Filter forecourts by brand, town, or postcode..." />
        <div style="display:flex;gap:6px;flex-wrap:wrap;">${brandHtml}</div>
      </div>
      <div class="data-table-wrap">
        <table class="data-table">
          <thead><tr><th>Brand</th><th>Address</th><th>E10 (Unleaded)</th><th>B7 (Diesel)</th><th>Distance</th><th></th></tr></thead>
          <tbody>
            ${filteredFuel.slice(0, 60).map(f => `
              <tr>
                <td><strong>${escapeHtml(f.brand)}</strong></td>
                <td>${escapeHtml(f.address)} <span class="muted">${escapeHtml(f.postcode)}</span></td>
                <td class="mono">${f.e10 ? f.e10 + 'p' : '—'}</td>
                <td class="mono">${f.b7 ? f.b7 + 'p' : '—'}</td>
                <td class="mono">${f.distanceMiles} mi</td>
                <td><button class="mini-btn" onclick="locateOnMap(${f.lat}, ${f.lon}, 16, 'fuel')">Map</button></td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      </div>
    `;
  }

  return `
    <div class="analytics-summary-row">
      <div class="stat-card"><div class="stat-label">Overperforming Companies</div><div class="stat-num delta-pos">${s.overperforming ?? 0}</div></div>
      <div class="stat-card"><div class="stat-label">On Par Companies</div><div class="stat-num" style="color:#38bdf8;">${s.onPar ?? 0}</div></div>
      <div class="stat-card"><div class="stat-label">Underperforming Companies</div><div class="stat-num delta-neg">${s.underperforming ?? 0}</div></div>
      <div class="stat-card"><div class="stat-label">Basket 1Y Avg Return</div><div class="stat-num ${deltaClass(s.avg1yPct)}">${formatDelta(s.avg1yPct)}</div></div>
      <div class="stat-card"><div class="stat-label">Cheapest NI E10 Fuel</div><div class="stat-num" style="color:#facc15;">${fl?.summary?.minE10 ? fl.summary.minE10 + 'p' : '—'}</div></div>
      <div class="stat-card"><div class="stat-label">Cheapest NI B7 Diesel</div><div class="stat-num" style="color:#fb923c;">${fl?.summary?.minB7 ? fl.summary.minB7 + 'p' : '—'}</div></div>
    </div>

    <div class="section-card">
      <div class="section-card-head">
        <h3>Public Companies Operating in Northern Ireland — Performance vs. 1M / 3M / 1Y / 12M Avg</h3>
        <span class="muted">Threshold: &ge;+5% vs 12M avg = OVERPERFORMING · &le;-5% = UNDERPERFORMING</span>
      </div>
      <div class="cards-grid-3">${companyCards}</div>
    </div>

    <div class="section-card">
      <div class="section-card-head">
        <h3>Live Fuel Forecourt Pricing in Northern Ireland (${fl?.count || 0} Stations)</h3>
        <span class="muted">Official UK CMA / Road Fuel Open Data</span>
      </div>
      ${fuelHtml}
    </div>
  `;
}

function wireMarketsEvents() {
  const inp = document.getElementById('fuelSearchInput');
  if (inp) {
    inp.addEventListener('input', (e) => {
      state.fuelSearch = e.target.value;
      renderAnalyticsView('markets');
      const newInp = document.getElementById('fuelSearchInput');
      if (newInp) { newInp.focus(); newInp.setSelectionRange(newInp.value.length, newInp.value.length); }
    });
  }
}

// 2. Shops & Business Radar
function buildBusinessesHtml() {
  const bz = state.data.businesses;
  if (!bz) return `<div class="section-card"><p class="muted">Loading local businesses from UK FSA...</p></div>`;

  const chains = [
    { id: 'all', label: 'All Businesses' },
    { id: 'spar', label: 'SPAR / Eurospar' },
    { id: 'subway', label: 'Subway' },
    { id: 'tesco', label: 'Tesco' },
    { id: 'asda', label: 'Asda' },
    { id: 'sainsbury', label: "Sainsbury's" },
    { id: 'greggs_mcd', label: "McDonald's / Greggs" },
    { id: 'supermarkets', label: 'Supermarkets & Retailers' },
    { id: 'cafes', label: 'Restaurants & Cafés' }
  ];

  const q = state.bizSearch.trim().toLowerCase();
  const filtered = (bz.items || []).filter(item => {
    const n = item.name.toLowerCase();
    const t = item.type.toLowerCase();
    if (state.bizFilterChain === 'spar' && !n.includes('spar')) return false;
    if (state.bizFilterChain === 'subway' && !n.includes('subway')) return false;
    if (state.bizFilterChain === 'tesco' && !n.includes('tesco')) return false;
    if (state.bizFilterChain === 'asda' && !n.includes('asda')) return false;
    if (state.bizFilterChain === 'sainsbury' && !n.includes('sainsbury')) return false;
    if (state.bizFilterChain === 'greggs_mcd' && !n.includes('greggs') && !n.includes('mcdonald')) return false;
    if (state.bizFilterChain === 'supermarkets' && !t.includes('retailer') && !t.includes('supermarket')) return false;
    if (state.bizFilterChain === 'cafes' && !t.includes('restaurant') && !t.includes('cafe')) return false;
    if (q && !n.includes(q) && !item.address.toLowerCase().includes(q) && !t.includes(q)) return false;
    return true;
  });

  const maxType = Math.max(...(bz.typeSummary || []).map(t => t.count), 1);
  const typeBars = (bz.typeSummary || []).slice(0, 7).map(t => `
    <div class="bar-row">
      <span style="white-space:nowrap;overflow:hidden;text-overflow:ellipsis;" title="${escapeHtml(t.type)}">${escapeHtml(t.type)}</span>
      <div class="bar-track"><div class="bar-fill" style="width:${Math.round((t.count / maxType) * 100)}%;background:linear-gradient(90deg,#a78bfa,#ec4899);"></div></div>
      <span class="mono">${t.count}</span>
    </div>
  `).join('');

  return `
    <div class="analytics-summary-row">
      <div class="stat-card"><div class="stat-label">Registered Local Businesses</div><div class="stat-num" style="color:#f472b6;">${bz.count}</div></div>
      <div class="stat-card"><div class="stat-label">Filtered Matches</div><div class="stat-num" style="color:#38bdf8;">${filtered.length}</div></div>
      <div class="stat-card"><div class="stat-label">Zones Covered</div><div class="stat-num" style="color:#10b981;">Moira · Maghaberry · Lisburn · Belfast</div></div>
    </div>

    <div class="section-card">
      <div class="section-card-head"><h3>Business Type Breakdown</h3></div>
      <div style="display:flex;flex-direction:column;gap:7px;">${typeBars}</div>
    </div>

    <div class="section-card">
      <div class="section-card-head">
        <h3>Live Local Shops, Retailers &amp; Food Businesses</h3>
        <input type="text" class="search-input" id="bizSearchInput" value="${escapeHtml(state.bizSearch)}" placeholder="Search by shop name, postcode, or street..." />
      </div>
      <div class="filter-row">
        ${chains.map(ch => `<button class="filter-pill ${state.bizFilterChain === ch.id ? 'active' : ''}" data-chain="${ch.id}">${escapeHtml(ch.label)}</button>`).join('')}
      </div>
      <div class="data-table-wrap">
        <table class="data-table">
          <thead><tr><th>Business Name</th><th>Category</th><th>Address</th><th>Rating</th><th>Dist</th><th></th></tr></thead>
          <tbody>
            ${filtered.slice(0, 120).map(b => `
              <tr>
                <td><strong>${escapeHtml(b.name)}</strong></td>
                <td class="muted">${escapeHtml(b.type)}</td>
                <td>${escapeHtml(b.address)}</td>
                <td class="mono">${escapeHtml(b.rating)}</td>
                <td class="mono">${b.distanceMiles} mi</td>
                <td><button class="mini-btn" onclick="locateOnMap(${b.lat}, ${b.lon}, 17, 'businesses')">Map</button></td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      </div>
    </div>
  `;
}

function wireBusinessesEvents() {
  document.querySelectorAll('.filter-pill[data-chain]').forEach(btn => {
    btn.addEventListener('click', () => {
      state.bizFilterChain = btn.dataset.chain;
      renderAnalyticsView('businesses');
    });
  });
  const inp = document.getElementById('bizSearchInput');
  if (inp) {
    inp.addEventListener('input', (e) => {
      state.bizSearch = e.target.value;
      renderAnalyticsView('businesses');
      const newInp = document.getElementById('bizSearchInput');
      if (newInp) { newInp.focus(); newInp.setSelectionRange(newInp.value.length, newInp.value.length); }
    });
  }
}

// 3. Multi-Cam Live Wall & Frame-Delta Analyzer
function filterCamerasByCorridor(cams, corridor) {
  if (corridor === 'moira') {
    return cams.filter(c => /moira|lisburn|sprucefield|blaris|saintfield|a3|hillsborough/i.test(c.name) || distMiles(54.4948, -6.2089, c.lat, c.lon) <= 10);
  }
  if (corridor === 'belfast') {
    return cams.filter(c => /belfast|westlink|m2|m3|lagan|stockman|kennedy|donegall|sydenham|york/i.test(c.name));
  }
  if (corridor === 'south') {
    return cams.filter(c => /a1|newry|banbridge|dromore|lurgan|craigavon|armagh|dungannon/i.test(c.name));
  }
  if (corridor === 'north') {
    return cams.filter(c => /antrim|derry|craigavon bridge|coleraine|ballymena|larne|carrick/i.test(c.name));
  }
  return cams;
}

function buildCamWallHtml() {
  const cams = state.data.twni?.cameras || [];
  const corridors = [
    { id: 'moira', label: 'Moira / Lisburn / M1' },
    { id: 'belfast', label: 'Belfast / Westlink / M2 / M3' },
    { id: 'south', label: 'A1 / Newry / Craigavon' },
    { id: 'north', label: 'Antrim / Derry / North' },
    { id: 'all', label: `All NI Cams (${cams.length})` }
  ];

  let corridorCams = filterCamerasByCorridor(cams, state.camCorridor);
  if (state.mode === 'static' && state.data.camsManifest?.ids?.length) {
    const cachedSet = new Set(state.data.camsManifest.ids.map(String));
    corridorCams = [...corridorCams].sort((a, b) => (cachedSet.has(String(b.id)) ? 1 : 0) - (cachedSet.has(String(a.id)) ? 1 : 0));
  }
  const selected = corridorCams.slice(0, 12);

  return `
    <div class="analytics-summary-row">
      <div class="stat-card"><div class="stat-label">Live NI CCTV Feeds</div><div class="stat-num" style="color:#38bdf8;">${cams.length}</div></div>
      <div class="stat-card"><div class="stat-label">Active Corridor</div><div class="stat-num" style="color:#60a5fa;text-transform:uppercase;">${escapeHtml(state.camCorridor)}</div></div>
      <div class="stat-card"><div class="stat-label">Wall Showing</div><div class="stat-num" style="color:#10b981;">${selected.length} Live Feeds</div></div>
    </div>

    <div class="section-card">
      <div class="section-card-head">
        <h3>TrafficWatchNI Live Multi-Camera Wall &amp; Pixel-Delta Motion Scan</h3>
        <div style="display:flex;gap:8px;flex-wrap:wrap;">
          <button class="btn-secondary" id="scanCamDeltaBtn">Scan Live Frame Deltas</button>
        </div>
      </div>
      <div class="filter-row">
        ${corridors.map(co => `<button class="filter-pill ${state.camCorridor === co.id ? 'active' : ''}" data-corridor="${co.id}">${escapeHtml(co.label)}</button>`).join('')}
      </div>
      <div class="camwall-grid">
        ${selected.map(cam => {
          const delta = state.camDeltas[cam.id];
          const deltaLabel = delta !== undefined ? `Delta: ${delta.toFixed(1)}%` : 'Baseline Ready';
          return `
            <div class="camwall-card" onclick="openCameraModal('${escapeHtml(cam.id)}','${escapeHtml(cam.name)}',${cam.lat},${cam.lon})">
              <img id="wall_cam_${escapeHtml(cam.id)}" alt="${escapeHtml(cam.name)}" crossorigin="anonymous" />
              <div class="camwall-body">
                <strong style="font-size:12px;">${escapeHtml(cam.name)}</strong>
                <div class="camwall-foot">
                  <span class="muted mono">${cam.distanceMiles} mi · #${escapeHtml(cam.id)}</span>
                  <span class="delta-badge" id="delta_badge_${escapeHtml(cam.id)}">${deltaLabel}</span>
                </div>
              </div>
            </div>
          `;
        }).join('')}
      </div>
    </div>
  `;
}

function measureImageDelta(camId, imgEl) {
  try {
    const c = document.createElement('canvas');
    c.width = 64;
    c.height = 36;
    const ctx = c.getContext('2d');
    ctx.drawImage(imgEl, 0, 0, 64, 36);
    const data = ctx.getImageData(0, 0, 64, 36).data;
    const prev = state.camSnapshots[camId];
    state.camSnapshots[camId] = data;
    if (!prev) return null;

    let diffSum = 0;
    const len = data.length;
    for (let i = 0; i < len; i += 4) {
      diffSum += Math.abs(data[i] - prev[i]) + Math.abs(data[i + 1] - prev[i + 1]) + Math.abs(data[i + 2] - prev[i + 2]);
    }
    const avgPct = (diffSum / ((len / 4) * 3 * 255)) * 100;
    state.camDeltas[camId] = avgPct;
    return avgPct;
  } catch {
    return null;
  }
}

function loadWallCameraImages(corridor) {
  let corridorCams = filterCamerasByCorridor(state.data.twni?.cameras || [], corridor);
  if (state.mode === 'static' && state.data.camsManifest?.ids?.length) {
    const cachedSet = new Set(state.data.camsManifest.ids.map(String));
    corridorCams = [...corridorCams].sort((a, b) => (cachedSet.has(String(b.id)) ? 1 : 0) - (cachedSet.has(String(a.id)) ? 1 : 0));
  }
  const cams = corridorCams.slice(0, 12);
  cams.forEach(async cam => {
    try {
      const j = await resolveCameraPreview(cam.id);
      const img = document.getElementById(`wall_cam_${cam.id}`);
      if (img && j.ok && j.imageUrl) {
        img.onload = () => {
          const pct = measureImageDelta(cam.id, img);
          const badge = document.getElementById(`delta_badge_${cam.id}`);
          if (badge && pct !== null) {
            const tag = pct >= 3.5 ? 'ACTIVE' : (pct >= 0.8 ? 'MOTION' : 'STATIC');
            badge.textContent = `${tag} · ${pct.toFixed(1)}%`;
          }
        };
        img.src = j.imageUrl;
      } else if (!j.ok) {
        const badge = document.getElementById(`delta_badge_${cam.id}`);
        if (badge) badge.textContent = 'Open Live ↗';
      }
    } catch {}
  });
}

function wireCamWallEvents() {
  document.querySelectorAll('.filter-pill[data-corridor]').forEach(btn => {
    btn.addEventListener('click', () => {
      state.camCorridor = btn.dataset.corridor;
      renderAnalyticsView('camwall');
    });
  });
  const scanBtn = document.getElementById('scanCamDeltaBtn');
  if (scanBtn) {
    scanBtn.addEventListener('click', () => loadWallCameraImages(state.camCorridor));
  }
  loadWallCameraImages(state.camCorridor);
}

// 4. Traffic & Emission Deltas (14-Day Baseline)
function buildDeltasHtml() {
  const aq = state.data.airquality;
  const bikes = state.data.bikes?.items || [];
  const journeys = state.data.twni?.journeyTimes || [];
  const roadworks = state.data.twni?.roadworks || [];

  const aqCards = (aq?.items || []).map(a => {
    const cls = a.signal === 'ELEVATED' ? 'perf-under' : (a.signal === 'BELOW AVG' ? 'perf-over' : 'perf-par');
    const trendVals = (a.dailyTrend || []).map(d => d.avgNo2);
    return `
      <div class="company-card">
        <div class="company-top">
          <div>
            <strong>${escapeHtml(a.name)}</strong>
            <div class="muted">${a.distanceMiles} mi · AQI ${a.aqi}</div>
          </div>
          <span class="perf-pill ${cls}">${escapeHtml(a.signal)}</span>
        </div>
        <div style="display:flex;justify-content:space-between;align-items:baseline;">
          <span class="mono" style="font-size:17px;font-weight:700;">${a.liveNo2} µg/m³ NO₂</span>
          <span class="mono ${a.no2DeltaPct >= 0 ? 'delta-neg' : 'delta-pos'}">${formatDelta(a.no2DeltaPct)} vs 14d avg</span>
        </div>
        ${buildSparklineSvg(trendVals, a.signal === 'ELEVATED' ? '#f43f5e' : '#34d399')}
        <div class="muted">14d Avg NO₂: ${a.avg14dNo2} · Live PM2.5: ${a.livePm25} (${formatDelta(a.pm25DeltaPct)})</div>
        <button class="mini-btn" onclick="locateOnMap(${a.lat}, ${a.lon}, 13, 'airquality')">Locate on Map</button>
      </div>
    `;
  }).join('');

  const topBikes = [...bikes].sort((a, b) => (b.activityPct || 0) - (a.activityPct || 0)).slice(0, 12);

  return `
    <div class="section-card">
      <div class="section-card-head">
        <h3>Live Traffic-Emission Proxy (NO₂ &amp; PM2.5 vs. 14-Day Hourly Baseline)</h3>
        <span class="muted">Higher NO₂ vs 14d average reflects heavier road combustion / stagnant air</span>
      </div>
      <div class="cards-grid-4">${aqCards || '<p class="muted">Loading air quality hubs...</p>'}</div>
    </div>

    <div class="analytics-split-grid">
      <div class="section-card">
        <div class="section-card-head"><h3>Busiest Belfast Bike Stations Right Now</h3></div>
        <div class="data-table-wrap">
          <table class="data-table">
            <thead><tr><th>Station</th><th>Network</th><th>Active</th><th>Util %</th></tr></thead>
            <tbody>
              ${topBikes.map(b => `
                <tr>
                  <td>${escapeHtml(b.name)}</td>
                  <td class="muted">${escapeHtml(b.network)}</td>
                  <td class="mono">${b.docksAvailable}/${b.capacity}</td>
                  <td class="mono">${b.activityPct}%</td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      </div>

      <div class="section-card">
        <div class="section-card-head"><h3>Live NI Corridor Journey Times (${journeys.length}) &amp; Roadworks (${roadworks.length})</h3></div>
        <div class="data-table-wrap">
          <table class="data-table">
            <thead><tr><th>Corridor</th><th>Live Time</th><th>Updated</th></tr></thead>
            <tbody>
              ${journeys.slice(0, 20).map(j => `
                <tr>
                  <td>${escapeHtml(j.summary)}</td>
                  <td class="mono">${escapeHtml(j.timeMins)}</td>
                  <td class="muted">${escapeHtml(j.lastUpdated)}</td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  `;
}

// 5. Grid, NI Rivers & Town Weather
function buildGridWaterHtml() {
  const g = state.data.grid;
  const rv = state.data.rivers;
  const nw = state.data.niweather;
  const rws = state.data.twni?.weatherStations || [];

  const fuelColors = {
    wind: '#10b981', nuclear: '#a78bfa', gas: '#f59e0b', imports: '#38bdf8',
    biomass: '#84cc16', solar: '#facc15', hydro: '#06b6d4', coal: '#f43f5e', other: '#64748b'
  };

  let gridHtml = `<p class="muted">Loading UK National Grid data...</p>`;
  if (g && g.ok) {
    const segments = (g.generationMix || []).filter(m => m.perc > 0.2).map(m =>
      `<div style="width:${m.perc}%;background:${fuelColors[m.fuel] || '#64748b'};" title="${escapeHtml(m.fuel)}: ${m.perc}%"></div>`
    ).join('');
    const chips = (g.generationMix || []).map(m =>
      `<div class="kpi-card"><span class="kpi-label">${escapeHtml(m.fuel)}</span><span class="kpi-val" style="color:${fuelColors[m.fuel] || '#fff'};">${m.perc}%</span></div>`
    ).join('');

    gridHtml = `
      <div class="analytics-summary-row">
        <div class="stat-card"><div class="stat-label">Carbon Intensity</div><div class="stat-num" style="color:#f59e0b;">${g.intensityActual} gCO₂/kWh</div></div>
        <div class="stat-card"><div class="stat-label">Grid Forecast Delta</div><div class="stat-num ${deltaClass(g.intensityDeltaPct)}">${formatDelta(g.intensityDeltaPct)}</div></div>
        <div class="stat-card"><div class="stat-label">Renewable Share</div><div class="stat-num" style="color:#10b981;">${g.renewablePct}%</div></div>
        <div class="stat-card"><div class="stat-label">Grid Status</div><div class="stat-num" style="color:#38bdf8;text-transform:uppercase;">${escapeHtml(g.intensityIndex)}</div></div>
      </div>
      <div class="stacked-bar">${segments}</div>
      <div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(120px,1fr));gap:8px;">${chips}</div>
    `;
  }

  const rq = state.riverSearch.trim().toLowerCase();
  const riverList = (rv?.items || []).filter(r => !rq || r.name.toLowerCase().includes(rq));

  return `
    <div class="section-card">
      <div class="section-card-head">
        <h3>UK National Grid Live Generation Mix &amp; Carbon Intensity</h3>
        <span class="muted">${g?.from ? `${escapeHtml(g.from)} → ${escapeHtml(g.to)}` : ''}</span>
      </div>
      ${gridHtml}
    </div>

    <div class="analytics-split-grid">
      <div class="section-card">
        <div class="section-card-head">
          <h3>Northern Ireland River Discharge Gauges (${rv?.count || 0})</h3>
          <input type="text" class="search-input" id="riverSearchInput" value="${escapeHtml(state.riverSearch)}" placeholder="Filter NI river..." />
        </div>
        <div class="data-table-wrap">
          <table class="data-table">
            <thead><tr><th>River</th><th>Flow (m³/s)</th><th>vs 14d Avg</th><th>Status</th><th></th></tr></thead>
            <tbody>
              ${riverList.map(r => {
                const cls = r.status === 'ELEVATED' ? 'perf-under' : (r.status === 'LOW' ? 'perf-par' : 'perf-over');
                return `<tr>
                  <td><strong>${escapeHtml(r.name)}</strong></td>
                  <td class="mono" style="color:#38bdf8;">${r.currentM3s}</td>
                  <td class="mono">${formatDelta(r.deltaPct)}</td>
                  <td><span class="perf-pill ${cls}">${escapeHtml(r.status)}</span></td>
                  <td><button class="mini-btn" onclick="locateOnMap(${r.lat}, ${r.lon}, 13, 'rivers')">Map</button></td>
                </tr>`;
              }).join('')}
            </tbody>
          </table>
        </div>
      </div>

      <div class="section-card">
        <div class="section-card-head"><h3>Live Northern Ireland Town Weather (${nw?.count || 0}) &amp; ${rws.length} Road Weather Stations</h3></div>
        <div class="data-table-wrap">
          <table class="data-table">
            <thead><tr><th>Town</th><th>Temp</th><th>Wind</th><th>Pressure</th><th>Conditions</th></tr></thead>
            <tbody>
              ${(nw?.items || []).map(w => `
                <tr>
                  <td><strong>${escapeHtml(w.name)}</strong></td>
                  <td class="mono">${escapeHtml(w.temperatureC)}°C</td>
                  <td class="mono">${escapeHtml(w.windKmh)} km/h</td>
                  <td class="mono">${escapeHtml(w.pressureHpa)} hPa</td>
                  <td>${escapeHtml(weatherDescription(w.weatherCode))}</td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  `;
}

function wireGridWaterEvents() {
  const inp = document.getElementById('riverSearchInput');
  if (inp) {
    inp.addEventListener('input', (e) => {
      state.riverSearch = e.target.value;
      renderAnalyticsView('gridwater');
      const newInp = document.getElementById('riverSearchInput');
      if (newInp) { newInp.focus(); newInp.setSelectionRange(newInp.value.length, newInp.value.length); }
    });
  }
}

// Zone Navigation
function switchZone(zoneId) {
  closeMenuDropdown();
  if (zoneId === 'overview') {
    resetToOverview();
    return;
  }
  const z = ZONES[zoneId];
  if (!z) return;
  selectLocation({
    title: z.title,
    subtitle: z.coordsLabel,
    lat: z.center[0],
    lon: z.center[1],
    zoom: z.zoom,
    radiusMiles: z.radiusFilterMiles,
    zoneId: z.id
  });
}

document.querySelectorAll('.nav-btn').forEach(btn => {
  btn.addEventListener('click', () => switchZone(btn.dataset.zone));
});

document.querySelectorAll('.sub-btn').forEach(btn => {
  btn.addEventListener('click', () => {
    closeMenuDropdown();
    switchView(btn.dataset.view);
  });
});

document.getElementById('backToMapBtn').addEventListener('click', () => switchView('map'));
document.getElementById('brandHomeBtn').addEventListener('click', resetToOverview);

// Top-Left Menu & Top-Right Heat Maps Dropdowns
const menuToggleBtn = document.getElementById('menuToggleBtn');
if (menuToggleBtn) {
  menuToggleBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    toggleMenuDropdown();
  });
}

const heatmapMenuBtn = document.getElementById('heatmapMenuBtn');
if (heatmapMenuBtn) {
  heatmapMenuBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    toggleHeatmapDropdown();
  });
}

document.querySelectorAll('input[data-heatmap]').forEach(cb => {
  cb.addEventListener('change', () => {
    const kind = cb.dataset.heatmap;
    let layer = layers.specialHeatmaps[kind];
    if (!layer) {
      rebuildSpecialHeatmaps();
      layer = layers.specialHeatmaps[kind];
    }
    if (layer) {
      if (cb.checked) {
        if (!map.hasLayer(layer)) map.addLayer(layer);
        if (typeof layer.setOptions === 'function') {
          layer.setOptions(getHeatLayerOptions(kind, map.getZoom()));
        }
      } else {
        if (map.hasLayer(layer)) map.removeLayer(layer);
      }
    }
    syncHeatmapButtonBadge();
  });
});

document.addEventListener('click', (e) => {
  const menuAnchor = document.getElementById('menuAnchor');
  if (menuAnchor && !menuAnchor.contains(e.target)) {
    closeMenuDropdown();
  }
  const heatAnchor = document.getElementById('heatmapAnchor');
  if (heatAnchor && !heatAnchor.contains(e.target)) {
    closeHeatmapDropdown();
  }
  const searchShell = document.getElementById('searchShell');
  const srBox = document.getElementById('searchResults');
  if (searchShell && srBox && !searchShell.contains(e.target)) {
    srBox.classList.add('hidden');
  }
});

// Delegated Cam Click + Empty Map Dismiss
document.addEventListener('click', (e) => {
  const camBtn = e.target.closest('.js-open-cam');
  if (camBtn) {
    openCameraModal(camBtn.dataset.camId, camBtn.dataset.camName, Number(camBtn.dataset.lat), Number(camBtn.dataset.lon));
  }
});

map.on('click', (e) => {
  const t = e.originalEvent && e.originalEvent.target;
  if (t && t.closest && t.closest('.location-sheet, .marker-cluster')) return;
  if (state.inspectedLocation) hideLocationSheet();
});

// Location Search Bar (Local NI Index + Live OSM Nominatim NI Geocoding)
const searchInput = document.getElementById('locationSearchInput');
const searchClearBtn = document.getElementById('searchClearBtn');
const searchResultsBox = document.getElementById('searchResults');

if (searchInput) {
  searchInput.addEventListener('input', () => {
    const val = searchInput.value;
    if (searchClearBtn) searchClearBtn.classList.toggle('hidden', !val.trim());
    state.searchHighlight = -1;

    if (state.searchDebounce) clearTimeout(state.searchDebounce);
    if (!val.trim()) {
      renderSearchDropdown([]);
      return;
    }

    const local = searchLocalData(val);
    renderSearchDropdown(local);

    if (val.trim().length >= 3) {
      state.searchDebounce = setTimeout(async () => {
        const remote = await searchNominatimNI(val);
        if (searchInput.value.trim().toLowerCase() !== val.trim().toLowerCase()) return;
        const merged = [...local];
        const seen = new Set(merged.map(m => `${m.title.toLowerCase()}|${m.lat.toFixed(2)}`));
        remote.forEach(r => {
          const key = `${r.title.toLowerCase()}|${r.lat.toFixed(2)}`;
          if (!seen.has(key)) {
            seen.add(key);
            merged.push(r);
          }
        });
        renderSearchDropdown(merged.slice(0, 9));
      }, 320);
    }
  });

  searchInput.addEventListener('focus', () => {
    if (searchInput.value.trim() && state.searchResults.length) {
      if (searchResultsBox) searchResultsBox.classList.remove('hidden');
    }
  });

  searchInput.addEventListener('keydown', async (e) => {
    if (e.key === 'ArrowDown') {
      if (!state.searchResults.length) return;
      e.preventDefault();
      state.searchHighlight = (state.searchHighlight + 1) % state.searchResults.length;
      renderSearchDropdown(state.searchResults);
    } else if (e.key === 'ArrowUp') {
      if (!state.searchResults.length) return;
      e.preventDefault();
      state.searchHighlight = (state.searchHighlight - 1 + state.searchResults.length) % state.searchResults.length;
      renderSearchDropdown(state.searchResults);
    } else if (e.key === 'Escape') {
      if (searchResultsBox) searchResultsBox.classList.add('hidden');
      searchInput.blur();
    } else if (e.key === 'Enter') {
      e.preventDefault();
      const q = searchInput.value.trim();
      if (!q) return;
      let pick = state.searchHighlight >= 0 ? state.searchResults[state.searchHighlight] : state.searchResults[0];
      if (!pick) {
        const local = searchLocalData(q);
        pick = local[0] || (await searchNominatimNI(q))[0];
      }
      if (pick) {
        searchInput.value = pick.title;
        if (searchClearBtn) searchClearBtn.classList.remove('hidden');
        if (searchResultsBox) searchResultsBox.classList.add('hidden');
        selectLocation(pick);
      }
    }
  });
}

if (searchClearBtn) {
  searchClearBtn.addEventListener('click', () => {
    if (searchInput) searchInput.value = '';
    searchClearBtn.classList.add('hidden');
    renderSearchDropdown([]);
    hideLocationSheet();
  });
}

// Location Sheet Close & Check-In Toggle
const closeLocationBtn = document.getElementById('closeLocationSheet');
if (closeLocationBtn) {
  closeLocationBtn.addEventListener('click', hideLocationSheet);
}

const toggleCheckinBtn = document.getElementById('toggleCheckinBtn');
if (toggleCheckinBtn) {
  toggleCheckinBtn.addEventListener('click', () => {
    const wrap = document.getElementById('checkinFormWrap');
    if (!wrap) return;
    wrap.classList.toggle('hidden');
    toggleCheckinBtn.textContent = wrap.classList.contains('hidden') ? '+ Log' : 'Close';
  });
}

// Mobile Viewport Sync & Bottom Sheet Swipe-Down Dismiss
syncHeaderHeight();
window.addEventListener('resize', () => {
  syncHeaderHeight();
  map.invalidateSize();
});
window.addEventListener('orientationchange', () => {
  setTimeout(() => {
    syncHeaderHeight();
    map.invalidateSize();
  }, 160);
});

(() => {
  let touchStartY = null;
  const targets = [document.getElementById('sheetHandle'), document.querySelector('#locationSheet .sheet-header')].filter(Boolean);
  targets.forEach(el => {
    el.addEventListener('touchstart', (e) => {
      if (e.touches && e.touches.length === 1) touchStartY = e.touches[0].clientY;
    }, { passive: true });
    el.addEventListener('touchend', (e) => {
      if (touchStartY === null || !e.changedTouches || !e.changedTouches.length) return;
      const deltaY = e.changedTouches[0].clientY - touchStartY;
      touchStartY = null;
      if (deltaY > 45) hideLocationSheet();
    }, { passive: true });
  });
})();

document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') {
    closeMenuDropdown();
    closeHeatmapDropdown();
    if (searchResultsBox) searchResultsBox.classList.add('hidden');
  }
});

// Basemap buttons
document.querySelectorAll('.base-btn').forEach(btn => {
  btn.addEventListener('click', () => setBasemap(btn.dataset.basemap));
});

function syncAllBoxesButton() {
  const btn = document.getElementById('toggleAllBoxesBtn');
  if (!btn) return;
  const anyOn = Array.from(document.querySelectorAll('input[data-layer], input[data-cni-sector]')).some(x => x.checked);
  btn.classList.toggle('active', anyOn);
  btn.setAttribute('aria-pressed', anyOn ? 'true' : 'false');
  btn.title = anyOn ? 'Deselect all boxes' : 'Select all boxes';
}

function syncLayerGroupMasters() {
  document.querySelectorAll('input[data-group-master]').forEach(master => {
    const panel = document.getElementById(master.dataset.groupMaster);
    if (!panel) return;
    const anyChecked = Array.from(panel.querySelectorAll('input[data-layer]')).some(x => x.checked);
    master.checked = anyChecked;
  });
  syncAllBoxesButton();
}

// Layer checkboxes
document.querySelectorAll('input[data-layer]').forEach(cb => {
  cb.addEventListener('change', () => {
    const key = cb.dataset.layer;
    const layer = layers[key];
    if (layer) {
      if (cb.checked) {
        if (!map.hasLayer(layer)) map.addLayer(layer);
      } else {
        if (map.hasLayer(layer)) map.removeLayer(layer);
      }
    }
    syncLayerGroupMasters();
  });
});

// Expandable Menu Groups (CNI, Transport & Roads, Places & Weather, Dashboards & App)
document.querySelectorAll('button[data-group-toggle]').forEach(btn => {
  btn.addEventListener('click', () => {
    const panel = document.getElementById(btn.dataset.groupToggle);
    if (!panel) return;
    const willOpen = panel.classList.contains('hidden');
    panel.classList.toggle('hidden', !willOpen);
    btn.classList.toggle('open', willOpen);
    btn.setAttribute('aria-expanded', willOpen ? 'true' : 'false');
  });
});

document.querySelectorAll('input[data-group-master]').forEach(master => {
  master.addEventListener('change', () => {
    const panel = document.getElementById(master.dataset.groupMaster);
    if (!panel) return;
    const visible = master.checked;
    panel.querySelectorAll('input[data-layer]').forEach(cb => {
      cb.checked = visible;
      const layer = layers[cb.dataset.layer];
      if (!layer) return;
      if (visible) {
        if (!map.hasLayer(layer)) map.addLayer(layer);
      } else {
        if (map.hasLayer(layer)) map.removeLayer(layer);
      }
    });
    syncAllBoxesButton();
  });
});

// CNI Master & 14 Sector Toggles
const cniMasterToggle = document.getElementById('cniMasterToggle');

function setAllCniSectors(visible) {
  document.querySelectorAll('input[data-cni-sector]').forEach(cb => {
    cb.checked = visible;
    const grp = layers.cniSectors[cb.dataset.cniSector];
    if (!grp) return;
    if (visible) {
      if (!map.hasLayer(grp)) map.addLayer(grp);
    } else {
      if (map.hasLayer(grp)) map.removeLayer(grp);
    }
  });
  if (cniMasterToggle) cniMasterToggle.checked = visible;
  syncAllBoxesButton();
}

if (cniMasterToggle) {
  cniMasterToggle.addEventListener('change', () => {
    setAllCniSectors(cniMasterToggle.checked);
  });
}

document.querySelectorAll('input[data-cni-sector]').forEach(cb => {
  cb.addEventListener('change', () => {
    const secId = cb.dataset.cniSector;
    const grp = layers.cniSectors[secId];
    if (!grp) return;
    if (cb.checked) {
      if (!map.hasLayer(grp)) map.addLayer(grp);
    } else {
      if (map.hasLayer(grp)) map.removeLayer(grp);
    }
    if (cniMasterToggle) {
      const anyChecked = Array.from(document.querySelectorAll('input[data-cni-sector]')).some(x => x.checked);
      cniMasterToggle.checked = anyChecked;
    }
    syncAllBoxesButton();
  });
});

const toggleAllBoxesBtn = document.getElementById('toggleAllBoxesBtn');
if (toggleAllBoxesBtn) {
  toggleAllBoxesBtn.addEventListener('click', () => {
    const anyOn = Array.from(document.querySelectorAll('input[data-layer], input[data-cni-sector]')).some(cb => cb.checked);
    const nextState = !anyOn;
    setAllCniSectors(nextState);
    document.querySelectorAll('input[data-layer]').forEach(cb => {
      cb.checked = nextState;
      const layer = layers[cb.dataset.layer];
      if (!layer) return;
      if (nextState) {
        if (!map.hasLayer(layer)) map.addLayer(layer);
      } else {
        if (map.hasLayer(layer)) map.removeLayer(layer);
      }
    });
    syncLayerGroupMasters();
    syncAllBoxesButton();
  });
}
syncAllBoxesButton();

// Check-in Submission
document.getElementById('checkinForm').addEventListener('submit', async (e) => {
  e.preventDefault();
  const sel = document.getElementById('checkinLocation');
  const selectedOpt = sel.options[sel.selectedIndex];
  const payload = {
    locationId: sel.value,
    locationName: selectedOpt ? selectedOpt.textContent : sel.value,
    zone: selectedOpt ? selectedOpt.dataset.zone : state.activeZone,
    status: document.getElementById('checkinStatus').value,
    estimatedCars: document.getElementById('checkinCars').value,
    note: document.getElementById('checkinNote').value
  };

  try {
    if (state.mode === 'static') {
      const entry = {
        id: Math.random().toString(36).slice(2, 10),
        ...payload,
        estimatedCars: payload.estimatedCars !== '' ? Number(payload.estimatedCars) : null,
        timestamp: new Date().toISOString()
      };
      saveLocalCheckin(entry);
      document.getElementById('checkinCars').value = '';
      document.getElementById('checkinNote').value = '';
      state.data.carparks = mergeLocalCheckinsIntoCarparks(state.data.carparks);
      renderMapLayers();
      renderLocationSheet();
      return;
    }

    const res = await fetch('/api/checkins', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    const out = await res.json();
    if (out.ok) {
      document.getElementById('checkinCars').value = '';
      document.getElementById('checkinNote').value = '';
      await refreshAllData(false);
    }
  } catch (err) {
    alert('Could not post check-in: ' + err.message);
  }
});

// Live CCTV Lightbox Modal
async function loadModalCameraFrame() {
  if (!state.modalCamera) return;
  const loadEl = document.getElementById('modalCamLoading');
  const imgEl = document.getElementById('modalCamImg');
  loadEl.classList.remove('hidden');
  loadEl.textContent = 'Fetching TrafficWatchNI snapshot...';
  try {
    const data = await resolveCameraPreview(state.modalCamera.id);
    if (data.livePageUrl) {
      document.getElementById('modalCamExtLink').href = data.livePageUrl;
    }
    if (data.ok && data.imageUrl) {
      imgEl.onload = () => loadEl.classList.add('hidden');
      imgEl.onerror = () => { loadEl.textContent = 'Camera snapshot temporarily unavailable'; };
      imgEl.src = data.imageUrl;
      const srcTag = data.cached ? 'GitHub Cached Snapshot' : `Live @ ${new Date().toLocaleTimeString()}`;
      document.getElementById('modalCamMeta').textContent =
        `ID #${state.modalCamera.id} · ${state.modalCamera.lat.toFixed(4)}, ${state.modalCamera.lon.toFixed(4)} · ${srcTag}`;
    } else {
      imgEl.removeAttribute('src');
      loadEl.textContent = data.error || 'Unable to load camera image';
    }
  } catch {
    loadEl.textContent = 'Network error loading camera';
  }
}

window.openCameraModal = function(id, name, lat, lon) {
  state.modalCamera = { id, name, lat: Number(lat), lon: Number(lon) };
  document.getElementById('modalCamTitle').textContent = name;
  document.getElementById('cctvModal').classList.remove('hidden');
  loadModalCameraFrame();

  if (state.modalCamTimer) clearInterval(state.modalCamTimer);
  state.modalCamTimer = setInterval(() => {
    if (document.getElementById('autoRefreshCam').checked) {
      loadModalCameraFrame();
    }
  }, 30000);
};

function closeCameraModal() {
  document.getElementById('cctvModal').classList.add('hidden');
  if (state.modalCamTimer) {
    clearInterval(state.modalCamTimer);
    state.modalCamTimer = null;
  }
  state.modalCamera = null;
}

document.getElementById('closeCctvModal').addEventListener('click', closeCameraModal);
document.getElementById('cctvModalBackdrop').addEventListener('click', closeCameraModal);
document.getElementById('refreshCamBtn').addEventListener('click', loadModalCameraFrame);

// Info Modal
const infoBtnEl = document.getElementById('infoBtn');
if (infoBtnEl) {
  infoBtnEl.addEventListener('click', () => {
    closeMenuDropdown();
    document.getElementById('infoModal').classList.remove('hidden');
  });
}
document.getElementById('closeInfoModal').addEventListener('click', () => {
  document.getElementById('infoModal').classList.add('hidden');
});
document.getElementById('infoModalBackdrop').addEventListener('click', () => {
  document.getElementById('infoModal').classList.add('hidden');
});

// Manual & Auto Refresh Loop
const refreshNowBtnEl = document.getElementById('refreshNowBtn');
if (refreshNowBtnEl) {
  refreshNowBtnEl.addEventListener('click', () => {
    state.countdown = 60;
    setText('countdownText', '60s');
    refreshAllData(true);
  });
}

setInterval(() => {
  state.countdown--;
  if (state.countdown <= 0) {
    state.countdown = 60;
    refreshAllData(false);
  }
  setText('countdownText', `${state.countdown}s`);
}, 1000);

async function refreshAircraftLive() {
  try {
    if (state.mode === 'server') {
      const d = await fetchJsonSafe('/api/aircraft', 'ADSB', 'aircraft');
      if (applyFeedData('aircraft', 'ADSB', d)) {
        renderAircraftMarkers();
        renderKpis();
      }
    } else if (state.mode === 'static') {
      const d = await fetchAircraftDirect();
      if (applyFeedData('aircraft', 'ADSB', d)) {
        renderAircraftMarkers();
        renderKpis();
      }
    }
  } catch {}
}

setInterval(refreshAircraftLive, 15000);

// Web Audio Lightning & Thunder Synthesizer + Vibration + Intro Sequence + Chill Slow Beat
let splashAudioCtx = null;
let splashDataReady = false;
let splashFinished = false;
let splashTimers = [];

let bgMusicEnabled = true;
let bgMusicRunning = false;
let bgMusicTimer = null;
let bgMusicMaster = null;
let bgMusicDelay = null;
let bgMusicStep = 0;
let bgMusicNextTime = 0;
let chillNoiseBuf = null;

const CHILL_STEP_SEC = 60 / 72 / 4;
const CHILL_BARS = [
  { chord: [174.61, 220.00, 261.63, 329.63, 392.00], bass: 87.31, bell: 659.25 },
  { chord: [164.81, 196.00, 246.94, 293.66, 392.00], bass: 82.41, bell: 587.33 },
  { chord: [146.83, 174.61, 220.00, 261.63, 329.63], bass: 73.42, bell: 523.25 },
  { chord: [130.81, 164.81, 196.00, 246.94, 293.66], bass: 65.41, bell: 783.99 }
];

function unlockSplashAudio() {
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return null;
    if (!splashAudioCtx) {
      splashAudioCtx = new AudioCtx();
    }
    if (splashAudioCtx.state === 'suspended') {
      splashAudioCtx.resume().then(() => {
        if (splashFinished && bgMusicEnabled && !bgMusicRunning) startChillMusic();
      }).catch(() => {});
    }
    return splashAudioCtx;
  } catch {
    return null;
  }
}

function handleFirstAudioGesture() {
  const ctx = unlockSplashAudio();
  if (splashFinished && bgMusicEnabled && !bgMusicRunning && ctx) {
    startChillMusic();
  }
}

['pointerdown', 'touchstart', 'keydown'].forEach(evt => {
  document.addEventListener(evt, handleFirstAudioGesture, { passive: true });
});

function ensureChillNoiseBuffer(ctx) {
  if (chillNoiseBuf && chillNoiseBuf.sampleRate === ctx.sampleRate) return chillNoiseBuf;
  const len = Math.floor(ctx.sampleRate * 0.25);
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
  chillNoiseBuf = buf;
  return buf;
}

function scheduleChillStep(ctx, master, delayNode, time, step) {
  const bar = Math.floor(step / 16) % CHILL_BARS.length;
  const s = step % 16;
  const spec = CHILL_BARS[bar];

  // Warm lo-fi pad chord on downbeat
  if (s === 0) {
    const padFilter = ctx.createBiquadFilter();
    padFilter.type = 'lowpass';
    padFilter.frequency.setValueAtTime(950, time);
    const padGain = ctx.createGain();
    padGain.gain.setValueAtTime(0.0001, time);
    padGain.gain.linearRampToValueAtTime(0.24, time + 0.08);
    padGain.gain.exponentialRampToValueAtTime(0.001, time + 3.2);
    padFilter.connect(padGain);
    padGain.connect(master);
    if (delayNode) padGain.connect(delayNode);

    spec.chord.forEach((freq) => {
      const oscA = ctx.createOscillator();
      oscA.type = 'sine';
      oscA.frequency.setValueAtTime(freq, time);
      const oscB = ctx.createOscillator();
      oscB.type = 'triangle';
      oscB.frequency.setValueAtTime(freq, time);
      oscB.detune.setValueAtTime(4, time);
      const bGain = ctx.createGain();
      bGain.gain.value = 0.22;
      oscA.connect(padFilter);
      oscB.connect(bGain);
      bGain.connect(padFilter);
      oscA.start(time);
      oscB.start(time);
      oscA.stop(time + 3.25);
      oscB.stop(time + 3.25);
    });
  }

  // Deep warm sub-bass on 0 and 10
  if (s === 0 || s === 10) {
    const subOsc = ctx.createOscillator();
    subOsc.type = 'sine';
    subOsc.frequency.setValueAtTime(spec.bass, time);
    const subLp = ctx.createBiquadFilter();
    subLp.type = 'lowpass';
    subLp.frequency.setValueAtTime(220, time);
    const subGain = ctx.createGain();
    subGain.gain.setValueAtTime(0.0001, time);
    subGain.gain.linearRampToValueAtTime(s === 0 ? 0.34 : 0.24, time + 0.03);
    subGain.gain.exponentialRampToValueAtTime(0.001, time + 0.92);
    subOsc.connect(subLp);
    subLp.connect(subGain);
    subGain.connect(master);
    subOsc.start(time);
    subOsc.stop(time + 0.95);
  }

  // Soft kick on 0, 10, and ghost kick on 7 in odd bars
  if (s === 0 || s === 10 || (bar % 2 === 1 && s === 7)) {
    const peak = s === 7 ? 0.18 : 0.36;
    const kOsc = ctx.createOscillator();
    kOsc.type = 'sine';
    kOsc.frequency.setValueAtTime(112, time);
    kOsc.frequency.exponentialRampToValueAtTime(42, time + 0.14);
    const kGain = ctx.createGain();
    kGain.gain.setValueAtTime(0.0001, time);
    kGain.gain.linearRampToValueAtTime(peak, time + 0.008);
    kGain.gain.exponentialRampToValueAtTime(0.001, time + 0.24);
    kOsc.connect(kGain);
    kGain.connect(master);
    kOsc.start(time);
    kOsc.stop(time + 0.26);
  }

  // Mellow brush snare on 4 and 12
  if (s === 4 || s === 12) {
    const nSrc = ctx.createBufferSource();
    nSrc.buffer = ensureChillNoiseBuffer(ctx);
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(1150, time);
    bp.Q.setValueAtTime(1.2, time);
    const nGain = ctx.createGain();
    nGain.gain.setValueAtTime(0.0001, time);
    nGain.gain.linearRampToValueAtTime(0.14, time + 0.008);
    nGain.gain.exponentialRampToValueAtTime(0.001, time + 0.14);
    nSrc.connect(bp);
    bp.connect(nGain);
    nGain.connect(master);
    if (delayNode) nGain.connect(delayNode);
    nSrc.start(time);
    nSrc.stop(time + 0.16);

    const bodyOsc = ctx.createOscillator();
    bodyOsc.type = 'triangle';
    bodyOsc.frequency.setValueAtTime(205, time);
    bodyOsc.frequency.exponentialRampToValueAtTime(120, time + 0.06);
    const bodyGain = ctx.createGain();
    bodyGain.gain.setValueAtTime(0.0001, time);
    bodyGain.gain.linearRampToValueAtTime(0.07, time + 0.004);
    bodyGain.gain.exponentialRampToValueAtTime(0.001, time + 0.075);
    bodyOsc.connect(bodyGain);
    bodyGain.connect(master);
    bodyOsc.start(time);
    bodyOsc.stop(time + 0.085);
  }

  // Gentle swung lo-fi hi-hat on even steps
  if (s % 2 === 0) {
    const swingOffset = (s % 4 === 2) ? 0.014 : 0;
    const hTime = time + swingOffset;
    const hSrc = ctx.createBufferSource();
    hSrc.buffer = ensureChillNoiseBuffer(ctx);
    const hp = ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.setValueAtTime(7500, hTime);
    const hGain = ctx.createGain();
    hGain.gain.setValueAtTime(0.0001, hTime);
    hGain.gain.linearRampToValueAtTime(s % 4 === 0 ? 0.052 : 0.034, hTime + 0.003);
    hGain.gain.exponentialRampToValueAtTime(0.001, hTime + 0.045);
    hSrc.connect(hp);
    hp.connect(hGain);
    hGain.connect(master);
    hSrc.start(hTime);
    hSrc.stop(hTime + 0.055);
  }

  // Sparse dreamy bell note into echo
  if ((bar % 2 === 0 && s === 6) || (bar % 2 === 1 && s === 14)) {
    const bellOsc = ctx.createOscillator();
    bellOsc.type = 'sine';
    bellOsc.frequency.setValueAtTime(spec.bell, time);
    const bellGain = ctx.createGain();
    bellGain.gain.setValueAtTime(0.0001, time);
    bellGain.gain.linearRampToValueAtTime(0.075, time + 0.015);
    bellGain.gain.exponentialRampToValueAtTime(0.001, time + 0.9);
    bellOsc.connect(bellGain);
    bellGain.connect(master);
    if (delayNode) bellGain.connect(delayNode);
    bellOsc.start(time);
    bellOsc.stop(time + 0.95);
  }
}

function stopChillMusic(immediate = false) {
  if (bgMusicTimer) {
    clearInterval(bgMusicTimer);
    bgMusicTimer = null;
  }
  bgMusicRunning = false;
  const master = bgMusicMaster;
  const delay = bgMusicDelay;
  bgMusicMaster = null;
  bgMusicDelay = null;
  if (master && splashAudioCtx) {
    try {
      const now = splashAudioCtx.currentTime;
      const fadeSec = immediate ? 0.08 : 0.45;
      master.gain.cancelScheduledValues(now);
      master.gain.setValueAtTime(Math.max(0.0001, master.gain.value), now);
      master.gain.exponentialRampToValueAtTime(0.0001, now + fadeSec);
      setTimeout(() => {
        try { master.disconnect(); } catch {}
        try { if (delay) delay.disconnect(); } catch {}
      }, Math.round((fadeSec + 0.1) * 1000));
    } catch {}
  }
}

function startChillMusic() {
  if (!splashFinished || !bgMusicEnabled || bgMusicRunning || document.hidden) return;
  const ctx = unlockSplashAudio();
  if (!ctx || ctx.state !== 'running') return;

  stopChillMusic(true);

  const master = ctx.createGain();
  master.gain.setValueAtTime(0.0001, ctx.currentTime);
  master.gain.linearRampToValueAtTime(0.08, ctx.currentTime + 2.2);

  const masterLp = ctx.createBiquadFilter();
  masterLp.type = 'lowpass';
  masterLp.frequency.setValueAtTime(2600, ctx.currentTime);
  masterLp.connect(master);
  master.connect(ctx.destination);

  const delay = ctx.createDelay(1.0);
  delay.delayTime.setValueAtTime(0.312, ctx.currentTime);
  const fb = ctx.createGain();
  fb.gain.setValueAtTime(0.25, ctx.currentTime);
  const wet = ctx.createGain();
  wet.gain.setValueAtTime(0.22, ctx.currentTime);
  delay.connect(fb);
  fb.connect(delay);
  delay.connect(wet);
  wet.connect(masterLp);

  bgMusicMaster = master;
  bgMusicDelay = delay;
  bgMusicRunning = true;
  bgMusicStep = 0;
  bgMusicNextTime = ctx.currentTime + 0.08;

  bgMusicTimer = setInterval(() => {
    if (!bgMusicRunning || !splashFinished || !bgMusicEnabled || !splashAudioCtx) return;
    if (splashAudioCtx.state !== 'running') {
      bgMusicNextTime = splashAudioCtx.currentTime + 0.08;
      return;
    }
    const horizon = splashAudioCtx.currentTime + 0.25;
    if (bgMusicNextTime < splashAudioCtx.currentTime - 0.1) {
      bgMusicNextTime = splashAudioCtx.currentTime + 0.04;
    }
    while (bgMusicNextTime < horizon) {
      scheduleChillStep(splashAudioCtx, masterLp, delay, bgMusicNextTime, bgMusicStep);
      bgMusicNextTime += CHILL_STEP_SEC;
      bgMusicStep = (bgMusicStep + 1) % 64;
    }
  }, 100);
}

function playLightningAudio() {
  try {
    const ctx = unlockSplashAudio();
    if (!ctx) return;
    if (ctx.state === 'suspended') ctx.resume().catch(() => {});

    const now = ctx.currentTime;
    const master = ctx.createGain();
    master.gain.value = 0.38;
    master.connect(ctx.destination);

    // Crisp double electric crack/snap
    const scheduleCrack = (startTime, peak) => {
      const len = Math.floor(ctx.sampleRate * 0.22);
      const buf = ctx.createBuffer(1, len, ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i++) {
        data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (ctx.sampleRate * 0.045));
      }
      const src = ctx.createBufferSource();
      src.buffer = buf;

      const hp = ctx.createBiquadFilter();
      hp.type = 'highpass';
      hp.frequency.setValueAtTime(1400, startTime);

      const pk = ctx.createBiquadFilter();
      pk.type = 'peaking';
      pk.frequency.setValueAtTime(3200, startTime);
      pk.gain.setValueAtTime(7, startTime);

      const g = ctx.createGain();
      g.gain.setValueAtTime(0.001, startTime);
      g.gain.linearRampToValueAtTime(peak, startTime + 0.008);
      g.gain.exponentialRampToValueAtTime(0.001, startTime + 0.21);

      src.connect(hp);
      hp.connect(pk);
      pk.connect(g);
      g.connect(master);
      src.start(startTime);
    };

    scheduleCrack(now, 0.95);
    scheduleCrack(now + 0.07, 0.7);

    // Rolling brown-noise thunder rumble
    const thLen = Math.floor(ctx.sampleRate * 2.1);
    const thBuf = ctx.createBuffer(1, thLen, ctx.sampleRate);
    const thData = thBuf.getChannelData(0);
    let lastOut = 0;
    for (let i = 0; i < thLen; i++) {
      const white = Math.random() * 2 - 1;
      lastOut = (lastOut + 0.045 * white) / 1.045;
      thData[i] = lastOut * 3.4;
    }

    const thSrc = ctx.createBufferSource();
    thSrc.buffer = thBuf;

    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(420, now);
    lp.frequency.exponentialRampToValueAtTime(95, now + 1.85);

    const thGain = ctx.createGain();
    thGain.gain.setValueAtTime(0.001, now);
    thGain.gain.linearRampToValueAtTime(0.95, now + 0.02);
    thGain.gain.linearRampToValueAtTime(0.5, now + 0.35);
    thGain.gain.exponentialRampToValueAtTime(0.001, now + 1.4);

    thSrc.connect(lp);
    lp.connect(thGain);
    thGain.connect(master);
    thSrc.start(now);

    // Sub-bass impact thump
    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(105, now);
    osc.frequency.exponentialRampToValueAtTime(34, now + 0.45);

    const subGain = ctx.createGain();
    subGain.gain.setValueAtTime(0.001, now);
    subGain.gain.linearRampToValueAtTime(0.55, now + 0.01);
    subGain.gain.exponentialRampToValueAtTime(0.001, now + 0.5);

    osc.connect(subGain);
    subGain.connect(master);
    osc.start(now);
    osc.stop(now + 0.55);
  } catch {}
}

function triggerLightningVibration() {
  try {
    if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
      navigator.vibrate([120, 65, 230, 50, 95, 55, 65, 45, 45]);
    }
  } catch {}
}

function clearSplashTimers() {
  splashTimers.forEach(t => clearTimeout(t));
  splashTimers = [];
}

let splashRafId = null;
const splashTex = {
  inited: false,
  worldCanvas: null,
  worldData: null,
  niCanvas: null,
  niPxX: 0,
  niPxY: 0,
  sphereLut: null,
  sphereSize: 0,
  sphereOffCanvas: null,
  sphereOffCtx: null,
  sphereOffImg: null
};

function lon2tileX(lon, z) {
  return ((lon + 180) / 360) * Math.pow(2, z);
}

function lat2tileY(lat, z) {
  const rad = lat * Math.PI / 180;
  return (1 - Math.log(Math.tan(rad) + 1 / Math.cos(rad)) / Math.PI) / 2 * Math.pow(2, z);
}

function drawProceduralEarthFallback(ctx, w, h) {
  const ocean = ctx.createLinearGradient(0, 0, 0, h);
  ocean.addColorStop(0, '#18365e');
  ocean.addColorStop(0.5, '#0b2d5b');
  ocean.addColorStop(1, '#123052');
  ctx.fillStyle = ocean;
  ctx.fillRect(0, 0, w, h);

  // Polar ice caps
  ctx.fillStyle = 'rgba(226, 238, 248, 0.72)';
  ctx.fillRect(0, 0, w, Math.round(h * 0.08));
  ctx.fillRect(0, Math.round(h * 0.91), w, Math.round(h * 0.09));

  // Rough satellite landmass silhouettes for instant frame-0 before Esri tiles paint in
  const blobs = [
    [0.24, 0.34, 0.09, 0.13, '#3b6b3a'], // N America
    [0.33, 0.63, 0.055, 0.13, '#46733b'], // S America
    [0.52, 0.28, 0.075, 0.08, '#4a7542'], // Europe / UK / Ireland
    [0.54, 0.51, 0.085, 0.14, '#7d7548'], // Africa
    [0.72, 0.33, 0.15, 0.14, '#5a7846'],  // Asia
    [0.84, 0.68, 0.055, 0.06, '#8f6b48']  // Australia
  ];
  blobs.forEach(([fx, fy, rx, ry, col]) => {
    ctx.fillStyle = col;
    ctx.beginPath();
    ctx.ellipse(w * fx, h * fy, w * rx, h * ry, 0.25, 0, Math.PI * 2);
    ctx.fill();
  });
}

function initSplashTextures() {
  if (splashTex.inited) return;
  splashTex.inited = true;

  // 1. 1024x1024 World Mercator Texture from real Esri World Imagery z=2
  const wCan = document.createElement('canvas');
  wCan.width = 1024;
  wCan.height = 1024;
  const wCtx = wCan.getContext('2d', { willReadFrequently: true });
  drawProceduralEarthFallback(wCtx, 1024, 1024);
  splashTex.worldCanvas = wCan;
  splashTex.worldData = wCtx.getImageData(0, 0, 1024, 1024).data;

  for (let ty = 0; ty < 4; ty++) {
    for (let tx = 0; tx < 4; tx++) {
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = () => {
        try {
          wCtx.drawImage(img, tx * 256, ty * 256, 256, 256);
          splashTex.worldData = wCtx.getImageData(0, 0, 1024, 1024).data;
        } catch {}
      };
      img.src = `https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/2/${ty}/${tx}`;
    }
  }

  // 2. High-res z=8 Northern Ireland Esri World Imagery Texture (5x4 tiles = 1280x1024)
  const txMin = 121, txMax = 125;
  const tyMin = 79, tyMax = 82;
  const niCan = document.createElement('canvas');
  niCan.width = (txMax - txMin + 1) * 256;
  niCan.height = (tyMax - tyMin + 1) * 256;
  const niCtx = niCan.getContext('2d');
  niCtx.fillStyle = '#092344';
  niCtx.fillRect(0, 0, niCan.width, niCan.height);
  splashTex.niCanvas = niCan;
  splashTex.niPxX = (lon2tileX(NI_CENTER[1], 8) - txMin) * 256;
  splashTex.niPxY = (lat2tileY(NI_CENTER[0], 8) - tyMin) * 256;

  for (let ty = tyMin; ty <= tyMax; ty++) {
    for (let tx = txMin; tx <= txMax; tx++) {
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = () => {
        try {
          niCtx.drawImage(img, (tx - txMin) * 256, (ty - tyMin) * 256, 256, 256);
        } catch {}
      };
      img.src = `https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/8/${ty}/${tx}`;
    }
  }
}

function ensureSphereLut(size) {
  if (splashTex.sphereLut && splashTex.sphereSize === size) return;
  splashTex.sphereSize = size;
  const offCan = document.createElement('canvas');
  offCan.width = size;
  offCan.height = size;
  const offCtx = offCan.getContext('2d');
  const offImg = offCtx.createImageData(size, size);
  const half = size / 2;
  const lut = [];

  for (let py = 0; py < size; py++) {
    const ny = (py + 0.5) / half - 1;
    for (let px = 0; px < size; px++) {
      const nx = (px + 0.5) / half - 1;
      const r2 = nx * nx + ny * ny;
      if (r2 <= 1) {
        const z = Math.sqrt(1 - r2);
        const sun = Math.max(0, nx * -0.35 + ny * -0.32 + z * 0.88);
        const shade = 0.34 + 0.66 * sun;
        const rim = Math.pow(1 - z, 2.5);
        lut.push((py * size + px) * 4, nx, ny, z, shade, rim);
      }
    }
  }
  splashTex.sphereLut = new Float32Array(lut);
  splashTex.sphereOffCanvas = offCan;
  splashTex.sphereOffCtx = offCtx;
  splashTex.sphereOffImg = offImg;
}

function renderEarthSphere(ctx, cx, cy, radius, centerLatRad, centerLonRad, electricLevel = 0, streakAlpha = 0) {
  const sSize = window.innerWidth <= 720 ? 196 : 236;
  ensureSphereLut(sSize);
  const wData = splashTex.worldData;
  if (!wData) return;

  const lut = splashTex.sphereLut;
  const out = splashTex.sphereOffImg.data;
  const sinLat = Math.sin(centerLatRad);
  const cosLat = Math.cos(centerLatRad);
  const twoPi = Math.PI * 2;
  const invPi = 1 / Math.PI;
  const rimR = 56 + 195 * electricLevel;
  const rimG = 189 + 35 * electricLevel;
  const rimB = 248 - 170 * electricLevel;

  for (let i = 0; i < lut.length; i += 6) {
    const outIdx = lut[i];
    const nx = lut[i + 1];
    const ny = lut[i + 2];
    const z = lut[i + 3];
    const shade = lut[i + 4];
    const rim = lut[i + 5];

    const sinPhi = Math.max(-0.9999, Math.min(0.9999, -ny * cosLat + z * sinLat));
    const lat = Math.asin(sinPhi);
    const lon = centerLonRad + Math.atan2(nx, z * cosLat + ny * sinLat);

    let u = lon / twoPi + 0.5;
    u = u - Math.floor(u);
    let v = (1 - Math.log(Math.tan(lat) + 1 / Math.cos(lat)) * invPi) * 0.5;
    if (v < 0.002) v = 0.002;
    else if (v > 0.998) v = 0.998;

    const tx = Math.min(1023, Math.max(0, (u * 1024) | 0));
    const ty = Math.min(1023, Math.max(0, (v * 1024) | 0));
    const srcIdx = ((ty << 10) + tx) << 2;

    const rimAmt = rim * (0.45 + 0.5 * electricLevel);
    out[outIdx] = Math.min(255, wData[srcIdx] * shade + rimR * rimAmt);
    out[outIdx + 1] = Math.min(255, wData[srcIdx + 1] * shade + rimG * rimAmt);
    out[outIdx + 2] = Math.min(255, wData[srcIdx + 2] * shade + rimB * rimAmt);
    out[outIdx + 3] = 255;
  }

  splashTex.sphereOffCtx.putImageData(splashTex.sphereOffImg, 0, 0);

  // Outer atmospheric glow + subtle high-speed spin streaks
  ctx.save();
  const glowR = radius * (1.28 + 0.12 * electricLevel);
  const glow = ctx.createRadialGradient(cx, cy, radius * 0.78, cx, cy, glowR);
  if (electricLevel > 0.1) {
    glow.addColorStop(0, `rgba(250, 204, 21, ${(0.45 * electricLevel).toFixed(3)})`);
    glow.addColorStop(0.55, `rgba(56, 189, 248, ${(0.28 + 0.25 * electricLevel).toFixed(3)})`);
  } else {
    glow.addColorStop(0, 'rgba(56, 189, 248, 0.34)');
  }
  glow.addColorStop(1, 'rgba(56, 189, 248, 0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(cx, cy, glowR, 0, Math.PI * 2);
  ctx.fill();

  ctx.imageSmoothingEnabled = true;
  ctx.drawImage(splashTex.sphereOffCanvas, cx - radius, cy - radius, radius * 2, radius * 2);

  if (streakAlpha > 0.02) {
    ctx.strokeStyle = `rgba(253, 224, 71, ${(streakAlpha * 0.42).toFixed(3)})`;
    ctx.lineWidth = 1.6;
    for (let k = -2; k <= 2; k++) {
      const yOff = k * radius * 0.32;
      const halfChord = Math.sqrt(Math.max(1, radius * radius - yOff * yOff)) * 0.92;
      ctx.beginPath();
      ctx.moveTo(cx - halfChord, cy + yOff);
      ctx.lineTo(cx + halfChord, cy + yOff);
      ctx.stroke();
    }
  }
  ctx.restore();
}

function easeInOutCubic(t) {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

function runSplashSequence(isReplay = false) {
  if (splashRafId) {
    cancelAnimationFrame(splashRafId);
    splashRafId = null;
  }
  clearSplashTimers();
  splashFinished = false;
  stopChillMusic(true);

  if (isReplay) {
    hideLocationSheet();
    if (state.activeView !== 'map') switchView('map');
    map.setView(NI_CENTER, 9, { animate: false });
  } else {
    refreshAllData(true).finally(() => { splashDataReady = true; });
  }

  initSplashTextures();

  const loader = document.getElementById('splashLoader');
  const bgEl = document.getElementById('splashBg');
  const canvas = document.getElementById('splashEarthCanvas');
  const slotEl = document.getElementById('splashGlobeSlot');
  const mapEl = document.getElementById('map');
  const countEl = document.getElementById('splashSpinCount');
  const counterBox = document.getElementById('splashSpinCounter');
  const statusEl = document.getElementById('splashStatusText');
  if (!loader || !canvas || !slotEl) return;

  loader.classList.remove('splash-hidden', 'fade-out', 'strike-active', 'phase-launch');
  if (counterBox) counterBox.classList.remove('locked', 'tick-pop');
  if (countEl) countEl.textContent = '0';
  if (bgEl) bgEl.style.opacity = '1';
  canvas.style.opacity = '1';
  if (statusEl) statusEl.textContent = 'SPINNING UP TELEMETRY...';
  void loader.offsetWidth;

  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  let vw = window.innerWidth;
  let vh = window.innerHeight;
  canvas.width = Math.round(vw * dpr);
  canvas.height = Math.round(vh * dpr);
  const ctx = canvas.getContext('2d');

  const slotRect = slotEl.getBoundingClientRect();
  const standX = slotRect.left + slotRect.width / 2;
  const standY = slotRect.top + slotRect.height / 2;
  const standR = slotRect.width / 2;

  const mapRect = mapEl ? mapEl.getBoundingClientRect() : { left: 0, top: 0, width: vw, height: vh };
  const mapCX = mapRect.left + mapRect.width / 2;
  const mapCY = mapRect.top + mapRect.height / 2;

  const TOTAL_MS = 6000;
  const startTime = performance.now();
  let strikeTriggered = false;
  let launchTriggered = false;
  let lastShownSpin = 0;

  const updateSpinCounter = (val) => {
    const v = Math.min(100, Math.max(0, val));
    if (v !== lastShownSpin) {
      lastShownSpin = v;
      if (countEl) countEl.textContent = String(v);
      if (counterBox && v <= 15) {
        counterBox.classList.add('tick-pop');
        setTimeout(() => counterBox.classList.remove('tick-pop'), 90);
      }
    }
  };

  const stepFrame = (now) => {
    const elapsed = now - startTime;

    if (elapsed >= TOTAL_MS) {
      splashRafId = null;
      loader.classList.add('splash-hidden');
      loader.classList.remove('strike-active', 'phase-launch');
      if (bgEl) bgEl.style.opacity = '1';
      canvas.style.opacity = '1';
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      map.invalidateSize();
      splashFinished = true;
      if (bgMusicEnabled) startChillMusic();
      return;
    }

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, vw, vh);

    const rCam = Math.min(vw, vh) * 0.42;

    if (elapsed <= 2400) {
      // Phase 1: 13 spins on stand before lightning strikes
      const u = elapsed / 2400;
      const spins = 13 * (0.72 * u + 0.28 * u * u);
      const lonRad = -spins * Math.PI * 2;
      const latRad = 18 * Math.PI / 180;
      updateSpinCounter(Math.floor(spins));
      renderEarthSphere(ctx, standX, standY, standR, latRad, lonRad, 0, 0);
    } else if (elapsed <= 4000) {
      if (!strikeTriggered) {
        strikeTriggered = true;
        updateSpinCounter(13);
        loader.classList.remove('strike-active');
        void loader.offsetWidth;
        loader.classList.add('strike-active');
        if (statusEl) statusEl.textContent = 'HIGH-VOLTAGE OVERDRIVE';
        triggerLightningVibration();
      }

      // Phase 2: Hyper-spin 13 -> 100 spins
      const u = (elapsed - 2400) / 1600;
      const spins = 13 + 87 * (0.25 * u + 0.75 * u * u);
      const lonRad = -spins * Math.PI * 2;
      const latRad = 18 * Math.PI / 180;
      updateSpinCounter(Math.floor(spins));

      const amp = 1.4 + 2.6 * u;
      const jx = (Math.random() * 2 - 1) * amp;
      const jy = (Math.random() * 2 - 1) * amp * 0.65;
      const eLevel = Math.min(1, 0.5 + 0.5 * u);
      renderEarthSphere(ctx, standX + jx, standY + jy, standR, latRad, lonRad, eLevel, 0.4 + 0.6 * u);
    } else if (elapsed <= 5050) {
      if (!launchTriggered) {
        launchTriggered = true;
        updateSpinCounter(100);
        if (counterBox) counterBox.classList.add('locked');
        loader.classList.add('phase-launch');
      }

      // Phase 3: Fly off stand toward camera & rotate until Northern Ireland faces camera
      const u = (elapsed - 4000) / 1050;
      const e = 1 - Math.pow(1 - u, 3);
      const cx = standX + (mapCX - standX) * e;
      const cy = standY + (mapCY - standY) * e - Math.sin(u * Math.PI) * 26;
      const rad = standR + (rCam - standR) * e;

      const lonDeg = NI_CENTER[1] + 720 * (1 - e);
      const latDeg = 18 + (NI_CENTER[0] - 18) * e;
      const lonRad = lonDeg * Math.PI / 180;
      const latRad = latDeg * Math.PI / 180;
      const eLevel = Math.max(0, 0.7 * (1 - u));
      renderEarthSphere(ctx, cx, cy, rad, latRad, lonRad, eLevel, (1 - e) * 0.45);
    } else {
      // Phase 4: Zoom smoothly into Northern Ireland & mix cleanly into live map
      const u = (elapsed - 5050) / 950;
      const zStart = Math.log2((2 * Math.PI * rCam * Math.cos(NI_CENTER[0] * Math.PI / 180)) / 256);
      const zEnd = map.getZoom();
      const zEase = u < 0.78 ? easeInOutCubic(u / 0.78) : 1;
      const curZoom = zStart + (zEnd - zStart) * zEase;

      const fullDiag = Math.hypot(vw, vh) * 1.1;
      const clipR = rCam + (fullDiag - rCam) * Math.min(1, zEase * 1.35);

      ctx.save();
      ctx.beginPath();
      ctx.arc(mapCX, mapCY, clipR, 0, Math.PI * 2);
      ctx.clip();

      if (zEase < 0.55) {
        const sphereScale = Math.pow(2, curZoom - zStart);
        renderEarthSphere(
          ctx,
          mapCX,
          mapCY,
          rCam * sphereScale,
          NI_CENTER[0] * Math.PI / 180,
          NI_CENTER[1] * Math.PI / 180,
          0,
          0
        );
      }

      if (splashTex.niCanvas) {
        const niAlpha = Math.min(1, Math.max(0, (zEase - 0.04) / 0.36));
        if (niAlpha > 0) {
          const tileScale = Math.pow(2, curZoom - 8);
          ctx.globalAlpha = niAlpha;
          ctx.imageSmoothingEnabled = true;
          ctx.drawImage(
            splashTex.niCanvas,
            mapCX - splashTex.niPxX * tileScale,
            mapCY - splashTex.niPxY * tileScale,
            splashTex.niCanvas.width * tileScale,
            splashTex.niCanvas.height * tileScale
          );
          ctx.globalAlpha = 1;
        }
      }
      ctx.restore();

      if (u >= 0.58) {
        const fadeU = (u - 0.58) / 0.42;
        if (bgEl) bgEl.style.opacity = String(Math.max(0, 1 - fadeU * 1.4));
        canvas.style.opacity = String(Math.max(0, 1 - fadeU));
      }
    }

    splashRafId = requestAnimationFrame(stepFrame);
  };

  splashRafId = requestAnimationFrame(stepFrame);
}

const replaySplashBtn = document.getElementById('replaySplashBtn');
if (replaySplashBtn) {
  replaySplashBtn.addEventListener('click', () => {
    closeMenuDropdown();
    unlockSplashAudio();
    setTimeout(() => runSplashSequence(true), 40);
  });
}

const bgMusicToggle = document.getElementById('bgMusicToggle');
const audioToggleBtn = document.getElementById('audioToggleBtn');

function syncAudioToggleBtn() {
  if (!audioToggleBtn) return;
  audioToggleBtn.classList.toggle('muted', !bgMusicEnabled);
  audioToggleBtn.setAttribute('aria-pressed', bgMusicEnabled ? 'true' : 'false');
  audioToggleBtn.title = bgMusicEnabled ? 'Mute music' : 'Play music';
}

if (audioToggleBtn) {
  audioToggleBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    if (bgMusicToggle) {
      bgMusicToggle.checked = !bgMusicToggle.checked;
      bgMusicToggle.dispatchEvent(new Event('change'));
    } else {
      bgMusicEnabled = !bgMusicEnabled;
      if (bgMusicEnabled) {
        if (splashFinished) { unlockSplashAudio(); startChillMusic(); }
      } else {
        stopChillMusic(false);
      }
      syncAudioToggleBtn();
    }
  });
}

if (bgMusicToggle) {
  bgMusicEnabled = bgMusicToggle.checked;
  bgMusicToggle.addEventListener('change', () => {
    bgMusicEnabled = bgMusicToggle.checked;
    syncAudioToggleBtn();
    if (bgMusicEnabled) {
      if (splashFinished) {
        unlockSplashAudio();
        startChillMusic();
      }
    } else {
      stopChillMusic(false);
    }
  });
}
syncAudioToggleBtn();

document.addEventListener('visibilitychange', () => {
  if (document.hidden) {
    stopChillMusic(true);
  } else if (splashFinished && bgMusicEnabled) {
    startChillMusic();
  }
});

// Initial Boot
seedFromStaticBundle();
unlockSplashAudio();
runSplashSequence(false);
