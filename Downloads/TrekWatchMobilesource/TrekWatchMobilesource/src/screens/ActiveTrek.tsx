import { useEffect, useRef, useState } from 'react';
import maplibregl from 'maplibre-gl';
import 'maplibre-gl/dist/maplibre-gl.css';
import { useApp } from '../state';
import { INDIAN_TREKS } from '../treks';
import { ic, P } from '../icons';

/* ---------- helpers ---------- */
const FALLBACK: [number, number] = [77.5946, 12.9716];

function haversine(a: [number, number], b: [number, number]) {
  const R = 6371;
  const toR = (d: number) => (d * Math.PI) / 180;
  const dLat = toR(b[1] - a[1]);
  const dLon = toR(b[0] - a[0]);
  const x =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toR(a[1])) * Math.cos(toR(b[1])) * Math.sin(dLon / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(x), Math.sqrt(1 - x));
}

function parseAltitude(label: string): number | null {
  const m = label.match(/(\d[\d,]*)\s*m\)?/);
  if (!m) return null;
  return parseInt(m[1].replace(/,/g, ''), 10);
}
function trimLabel(label: string): string {
  return label.replace(/\s*\([^)]*\)\s*$/, '').trim();
}

function interpolate(a: [number, number], b: [number, number], n: number): [number, number][] {
  const out: [number, number][] = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]);
  }
  return out;
}

function suggestVehicle(distanceKm: number): { label: string; eta: string; icon: string } {
  const hrs = distanceKm / 50;
  const etaStr = hrs < 1 ? `${Math.round(hrs * 60)} min` : `${Math.round(hrs)}h ${Math.round((hrs % 1) * 60)}m`;
  if (distanceKm > 1000) return { label: 'Train + Taxi', eta: `~${Math.round(hrs / 2)}h overnight`, icon: '🚆' };
  if (distanceKm > 400) return { label: 'Bus / Cab', eta: `${etaStr} drive`, icon: '🚌' };
  if (distanceKm > 80) return { label: 'Private cab', eta: `${etaStr} drive`, icon: '🚖' };
  return { label: 'Local taxi / auto', eta: `${etaStr}`, icon: '🚕' };
}

interface WeatherDay { date: string; high: number; low: number; code: number; rainProb: number; wind: number; }
function wxIcon(code: number) {
  if (code <= 1) return P.sun;
  if (code <= 3) return P.cloud;
  if (code <= 65) return P.drop;
  if (code <= 77) return P.snow;
  return P.alert;
}
function wxColor(code: number) {
  if (code <= 1) return '#f5c850';
  if (code <= 3) return '#aeb9c9';
  if (code <= 65) return '#5fa0ff';
  if (code <= 77) return '#c4d5ff';
  return '#fca5a5';
}

/* ---------- the screen ---------- */
export function ActiveTrek() {
  const { go, selectedTrekId, showToast, startSosCountdown, endTrek } = useApp();
  const trek = INDIAN_TREKS.find((t) => t.id === selectedTrekId);
  const [confirmingEnd, setConfirmingEnd] = useState(false);

  const mapContainer = useRef<HTMLDivElement>(null);
  const mapRef = useRef<maplibregl.Map | null>(null);
  const [mapReady, setMapReady] = useState(false);
  const [userPos, setUserPos] = useState<[number, number] | null>(null);
  const [weather, setWeather] = useState<WeatherDay[]>([]);
  const [tab, setTab] = useState<'plan' | 'trail' | 'alerts'>('plan');

  // Live GPS
  useEffect(() => {
    if (!navigator.geolocation) return;
    navigator.geolocation.getCurrentPosition(
      (p) => setUserPos([p.coords.longitude, p.coords.latitude]),
      () => setUserPos(FALLBACK),
      { enableHighAccuracy: true, timeout: 8000 },
    );
  }, []);

  // Live weather at basecamp
  useEffect(() => {
    if (!trek) return;
    fetch(
      `https://api.open-meteo.com/v1/forecast?latitude=${trek.basecampLat}&longitude=${trek.basecampLng}` +
      `&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max,wind_speed_10m_max` +
      `&timezone=auto&forecast_days=5`,
    )
      .then((r) => r.json())
      .then((wx) => {
        const days: WeatherDay[] = wx.daily.time.map((t: string, i: number) => ({
          date: t,
          high: Math.round(wx.daily.temperature_2m_max[i]),
          low: Math.round(wx.daily.temperature_2m_min[i]),
          code: wx.daily.weather_code[i],
          rainProb: wx.daily.precipitation_probability_max[i] ?? 0,
          wind: Math.round(wx.daily.weather_code[i] ? (wx.daily.wind_speed_10m_max[i] ?? 0) : 0),
        }));
        setWeather(days);
      })
      .catch(() => {});
  }, [trek]);

  // Build map with 3 visual legs:
  //   (a) user → nearest city  (dashed grey, "driving")
  //   (b) nearest city → basecamp (dashed orange, "road approach")
  //   (c) basecamp → summit (solid trek color, with intermediate stop dots)
  useEffect(() => {
    if (tab !== 'plan' || !mapContainer.current || !trek) return;
    if (mapRef.current) { mapRef.current.remove(); mapRef.current = null; }
    setMapReady(false);

    const center: [number, number] = [
      (trek.basecampLng + trek.summitLng) / 2,
      (trek.basecampLat + trek.summitLat) / 2,
    ];

    const map = new maplibregl.Map({
      container: mapContainer.current,
      style: 'https://basemaps.cartocdn.com/gl/dark-matter-gl-style/style.json',
      center,
      zoom: 10,
      pitch: 35,
      attributionControl: false,
    });
    map.addControl(new maplibregl.NavigationControl({ showCompass: true }), 'top-right');

    map.on('load', () => {
      // Drive leg (a + b) — user → city → basecamp
      const driveCoords: [number, number][] = [];
      if (userPos) driveCoords.push(userPos);
      driveCoords.push([trek.nearestCityLng, trek.nearestCityLat]);
      driveCoords.push([trek.basecampLng, trek.basecampLat]);

      map.addSource('drive', {
        type: 'geojson',
        data: { type: 'Feature', geometry: { type: 'LineString', coordinates: driveCoords }, properties: {} },
      });
      map.addLayer({
        id: 'drive-line', type: 'line', source: 'drive',
        paint: { 'line-color': '#f59e0b', 'line-width': 3, 'line-dasharray': [3, 3], 'line-opacity': 0.7 },
      });

      // Trek leg (c) — interpolated waypoints basecamp → summit
      const trekStops: [number, number][] = interpolate(
        [trek.basecampLng, trek.basecampLat],
        [trek.summitLng, trek.summitLat],
        Math.max(2, trek.route.length - 1),
      );
      map.addSource('trek', {
        type: 'geojson',
        data: { type: 'Feature', geometry: { type: 'LineString', coordinates: trekStops }, properties: {} },
      });
      map.addLayer({
        id: 'trek-line', type: 'line', source: 'trek',
        paint: { 'line-color': trek.color, 'line-width': 5 },
      });

      // Markers
      if (userPos) {
        const youEl = document.createElement('div');
        youEl.style.cssText = 'width:36px;height:36px;position:relative';
        youEl.innerHTML = `
          <div style="position:absolute;inset:0;border-radius:50%;background:rgba(56,142,255,0.25);animation:mPing 2s ease-out infinite"></div>
          <div style="position:absolute;top:50%;left:50%;transform:translate(-50%,-50%);width:16px;height:16px;border-radius:50%;background:#388eff;border:3px solid #fff;box-shadow:0 0 10px rgba(56,142,255,0.6)"></div>
        `;
        new maplibregl.Marker({ element: youEl, anchor: 'center' }).setLngLat(userPos)
          .setPopup(new maplibregl.Popup({ offset: 14, closeButton: false }).setHTML('<div style="font-size:11px;font-weight:700">📍 You are here</div>'))
          .addTo(map);
      }

      // Nearest city
      const cityEl = document.createElement('div');
      cityEl.style.cssText = 'background:#f59e0b;color:#000;font-size:11px;font-weight:800;padding:3px 8px;border-radius:6px;border:2px solid #fff;box-shadow:0 2px 8px rgba(0,0,0,0.5);white-space:nowrap';
      cityEl.textContent = `🚖 ${trek.nearestCity}`;
      new maplibregl.Marker({ element: cityEl }).setLngLat([trek.nearestCityLng, trek.nearestCityLat]).addTo(map);

      // Basecamp = "TRAIL STARTS"
      const bcEl = document.createElement('div');
      bcEl.style.cssText = 'background:#4ade80;color:#04220e;font-size:11px;font-weight:800;padding:3px 8px;border-radius:6px;border:2px solid #fff;box-shadow:0 2px 8px rgba(0,0,0,0.5);white-space:nowrap';
      bcEl.textContent = '🥾 TRAIL START';
      new maplibregl.Marker({ element: bcEl }).setLngLat([trek.basecampLng, trek.basecampLat]).addTo(map);

      // Intermediate stops (interpolated). One marker per named stop, numbered.
      trek.route.forEach((stop, i) => {
        if (i === 0 || i === trek.route.length - 1) return; // skip start/end (already shown)
        const t = i / (trek.route.length - 1);
        const lng = trek.basecampLng + (trek.summitLng - trek.basecampLng) * t;
        const lat = trek.basecampLat + (trek.summitLat - trek.basecampLat) * t;
        const sEl = document.createElement('div');
        sEl.style.cssText = `width:24px;height:24px;border-radius:50%;background:${trek.color};color:#fff;font-size:11px;font-weight:800;display:flex;align-items:center;justify-content:center;border:2px solid #fff;box-shadow:0 2px 6px rgba(0,0,0,0.4)`;
        sEl.textContent = String(i + 1);
        new maplibregl.Marker({ element: sEl })
          .setLngLat([lng, lat])
          .setPopup(new maplibregl.Popup({ offset: 14, closeButton: false }).setHTML(`<div style="font-size:11px;font-weight:700">${stop}</div>`))
          .addTo(map);
      });

      // Summit
      const sumEl = document.createElement('div');
      sumEl.style.cssText = `background:${trek.color};color:#fff;font-size:11px;font-weight:800;padding:3px 8px;border-radius:6px;border:2px solid #fff;box-shadow:0 2px 8px rgba(0,0,0,0.5);white-space:nowrap`;
      sumEl.textContent = `🏔 ${trek.maxAltitude.toLocaleString()}m`;
      new maplibregl.Marker({ element: sumEl }).setLngLat([trek.summitLng, trek.summitLat]).addTo(map);

      // Auto-fit bounds
      const bounds = new maplibregl.LngLatBounds();
      driveCoords.forEach((c) => bounds.extend(c));
      bounds.extend([trek.summitLng, trek.summitLat]);
      map.fitBounds(bounds, { padding: 50 });

      setMapReady(true);
    });

    mapRef.current = map;
    return () => { map.remove(); mapRef.current = null; };
  }, [tab, trek, userPos]);

  if (!trek) {
    return (
      <div className="m-screen" style={{ padding: 20 }}>
        <button onClick={() => go('trekBrowse')} style={{ color: '#5fa0ff', background: 'none', border: 'none', cursor: 'pointer' }}>← Back to treks</button>
        <p style={{ color: '#5b6678' }}>Trek not found</p>
      </div>
    );
  }

  // ---------- derived ----------
  const distanceToCity = userPos ? haversine(userPos, [trek.nearestCityLng, trek.nearestCityLat]) : null;
  const cityToBasecamp = haversine([trek.nearestCityLng, trek.nearestCityLat], [trek.basecampLng, trek.basecampLat]);
  const totalDrive = (distanceToCity ?? 0) + cityToBasecamp;
  const vehicle = distanceToCity ? suggestVehicle(distanceToCity) : null;

  // Stops with parsed altitudes
  const stops = trek.route.map((s, i) => ({
    n: i + 1,
    label: trimLabel(s),
    altitude: parseAltitude(s),
    isStart: i === 0,
    isEnd: i === trek.route.length - 1,
    raw: s,
  }));

  // Build alerts from weather + altitude + trek warnings
  const alerts: { kind: 'danger' | 'warn' | 'info'; title: string; body: string }[] = [];
  if (trek.maxAltitude >= 4500) alerts.push({ kind: 'danger', title: 'Severe altitude (AMS risk)', body: `Reaching ${trek.maxAltitude.toLocaleString()}m. Acclimatise with rest days; carry Diamox after consulting a doctor. Descend immediately if symptoms appear.` });
  else if (trek.maxAltitude >= 3500) alerts.push({ kind: 'warn', title: 'High altitude', body: `Max ${trek.maxAltitude.toLocaleString()}m. Hydrate every 30 min. Pace yourself on summit day.` });

  if (weather.length > 0) {
    const today = weather[0];
    if (today.rainProb >= 60) alerts.push({ kind: 'warn', title: 'Heavy rain today', body: `${today.rainProb}% chance of rain at basecamp. Carry waterproof shell + pack cover.` });
    if (today.wind >= 35) alerts.push({ kind: 'warn', title: 'High winds today', body: `${today.wind} km/h gusts. Avoid exposed ridges; secure tents firmly.` });
    if (today.low <= -5) alerts.push({ kind: 'info', title: 'Sub-zero overnight', body: `Low of ${today.low}°C. Use a -10°C bag or warmer; tuck a hot-water bottle in your sleeping bag.` });
  }
  trek.warnings.slice(0, 3).forEach((w) => alerts.push({ kind: 'warn', title: 'Trek-specific warning', body: w }));

  // Best window summary
  let bestNote = 'Checking…';
  if (weather.length > 0) {
    const best = weather.slice().sort((a, b) => (b.high - b.low * 0.3 - b.rainProb * 0.5 - b.wind * 0.3) - (a.high - a.low * 0.3 - a.rainProb * 0.5 - a.wind * 0.3))[0];
    const idx = weather.findIndex((d) => d.date === best.date);
    bestNote = idx === 0 ? 'Today looks favourable.' : idx === 1 ? 'Tomorrow looks better than today.' : `Best window in ~${idx} days.`;
  }

  /* ---------- render ---------- */
  return (
    <div className="m-screen" style={{ padding: 0, position: 'relative', minHeight: '100%' }}>
      {/* Hero header */}
      <div style={{ position: 'relative', padding: '12px 18px 16px', background: trek.gradient, overflow: 'hidden' }}>
        <div style={{ position: 'absolute', right: -30, top: -30, width: 150, height: 150, background: `radial-gradient(circle, ${trek.color}30, transparent 70%)` }} />
        <button onClick={() => go('trekDetail')} style={{ position: 'relative', background: 'none', border: 'none', color: '#fff', cursor: 'pointer', fontSize: 13, fontWeight: 600, padding: '4px 0 10px', display: 'flex', alignItems: 'center', gap: 5, fontFamily: 'inherit', opacity: 0.85 }}>
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.5}><path d="m15 18-6-6 6-6" /></svg>
          Trek detail
        </button>
        <div style={{ position: 'relative', display: 'flex', alignItems: 'center', gap: 12 }}>
          <span style={{ fontSize: 30 }}>{trek.emoji}</span>
          <div style={{ flex: 1 }}>
            <p style={{ color: 'rgba(255,255,255,0.7)', fontSize: 11, fontWeight: 700, letterSpacing: '0.08em', margin: '0 0 2px' }}>● JOURNEY ACTIVE</p>
            <h1 className="tw-display" style={{ color: '#fff', fontSize: 19, fontWeight: 800, margin: 0 }}>{trek.name}</h1>
            <p style={{ color: 'rgba(255,255,255,0.65)', fontSize: 12, margin: '2px 0 0' }}>{trek.state} · {trek.difficulty} · {trek.distance}</p>
          </div>
        </div>
      </div>

      {/* Tab strip */}
      <div style={{ display: 'flex', padding: '12px 18px 0', gap: 4 }}>
        {(['plan', 'trail', 'alerts'] as const).map((t) => (
          <button key={t} onClick={() => setTab(t)} style={{ flex: 1, padding: '9px 0', borderRadius: 10, border: 'none', fontSize: 12, fontWeight: 700, cursor: 'pointer', fontFamily: 'inherit', background: tab === t ? 'rgba(56,142,255,0.18)' : 'transparent', color: tab === t ? '#5fa0ff' : '#5b6678', textTransform: 'capitalize' }}>
            {t === 'plan' ? 'Journey' : t === 'trail' ? `Trail (${stops.length})` : `Alerts (${alerts.length})`}
          </button>
        ))}
      </div>

      {tab === 'plan' && (
        <div style={{ padding: '14px 18px 100px', display: 'flex', flexDirection: 'column', gap: 14 }}>
          {/* Map */}
          <div style={{ position: 'relative', height: 280, borderRadius: 18, overflow: 'hidden', border: '1px solid #1a2533' }}>
            <div ref={mapContainer} style={{ width: '100%', height: '100%' }} />
            {!mapReady && (
              <div style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#0b141f' }}>
                <span style={{ width: 22, height: 22, border: '3px solid #1a2533', borderTopColor: '#388eff', borderRadius: '50%', display: 'inline-block', animation: 'mSpin 1s linear infinite' }} />
              </div>
            )}
          </div>

          {/* Legend */}
          <div style={{ display: 'flex', gap: 14, flexWrap: 'wrap', fontSize: 11, color: '#7c8799' }}>
            <span><span style={{ display: 'inline-block', width: 24, height: 2, background: '#f59e0b', verticalAlign: 'middle', marginRight: 5, borderRadius: 2 }} />Drive route</span>
            <span><span style={{ display: 'inline-block', width: 24, height: 3, background: trek.color, verticalAlign: 'middle', marginRight: 5, borderRadius: 2 }} />Trail</span>
            <span>🔵 You · 🚖 {trek.nearestCity} · 🥾 Trail start · 🏔 Summit</span>
          </div>

          {/* Section 1 — How to reach */}
          <div>
            <h3 className="tw-display" style={{ color: '#fff', fontSize: 15, fontWeight: 700, margin: '4px 0 10px' }}>How to reach</h3>

            {/* Leg 1: User → Nearest City */}
            <div style={{ background: '#0d131d', border: '1px solid #1a2533', borderRadius: 14, padding: 14, marginBottom: 8 }}>
              <p style={{ fontSize: 10, color: '#5b6678', fontWeight: 700, letterSpacing: '0.08em', margin: '0 0 6px' }}>STEP 1 — TO NEAREST CITY</p>
              <p style={{ color: '#fff', fontSize: 14, fontWeight: 600, margin: '0 0 6px' }}>
                {userPos ? `From your location → ${trek.nearestCity}` : `Reach ${trek.nearestCity}`}
              </p>
              {distanceToCity != null && vehicle && (
                <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginTop: 8 }}>
                  <div style={{ fontSize: 22 }}>{vehicle.icon}</div>
                  <div style={{ flex: 1 }}>
                    <p style={{ color: '#aeb9c9', fontSize: 13, margin: 0 }}>{vehicle.label}</p>
                    <p style={{ color: '#5b6678', fontSize: 11, margin: '2px 0 0' }}>
                      ~{Math.round(distanceToCity)} km · {vehicle.eta}
                    </p>
                  </div>
                </div>
              )}
            </div>

            {/* Leg 2: City → Basecamp */}
            <div style={{ background: '#0d131d', border: '1px solid #1a2533', borderRadius: 14, padding: 14, marginBottom: 8 }}>
              <p style={{ fontSize: 10, color: '#5b6678', fontWeight: 700, letterSpacing: '0.08em', margin: '0 0 6px' }}>STEP 2 — ROAD APPROACH</p>
              <p style={{ color: '#fff', fontSize: 14, fontWeight: 600, margin: '0 0 6px' }}>
                {trek.nearestCity} → {stops[0]?.label || 'Trail start'}
              </p>
              <p style={{ color: '#aeb9c9', fontSize: 13, margin: 0 }}>
                🚙 Local taxi / shared jeep · ~{Math.round(cityToBasecamp)} km · {Math.max(1, Math.round(cityToBasecamp / 30))}h drive on mountain road
              </p>
              <p style={{ color: '#5b6678', fontSize: 11, margin: '6px 0 0' }}>
                Permits arranged en route: {trek.permits}
              </p>
            </div>

            {/* Leg 3: Trail start */}
            <div style={{ background: 'linear-gradient(135deg, rgba(74,222,128,0.1), rgba(74,222,128,0.02))', border: '1px solid rgba(74,222,128,0.3)', borderRadius: 14, padding: 14 }}>
              <p style={{ fontSize: 10, color: '#4ade80', fontWeight: 700, letterSpacing: '0.08em', margin: '0 0 6px' }}>STEP 3 — TRAIL STARTS HERE</p>
              <p style={{ color: '#fff', fontSize: 14, fontWeight: 700, margin: '0 0 4px' }}>
                {stops[0]?.label || 'Basecamp'}
              </p>
              <p style={{ color: '#aeb9c9', fontSize: 12, margin: 0 }}>
                Altitude: {stops[0]?.altitude ? `${stops[0].altitude.toLocaleString()} m` : 'n/a'} · {trek.route.length} stages to summit
              </p>
            </div>

            {userPos && (
              <p style={{ color: '#5b6678', fontSize: 11, margin: '8px 0 0', textAlign: 'center' }}>
                Total journey: ~{Math.round(totalDrive)} km drive + {trek.distance} trek
              </p>
            )}
          </div>

          {/* Section 2 — Live weather */}
          <div>
            <h3 className="tw-display" style={{ color: '#fff', fontSize: 15, fontWeight: 700, margin: '4px 0 10px' }}>Weather at basecamp · 5-day window</h3>
            {weather.length === 0 ? (
              <p style={{ color: '#5b6678', fontSize: 12 }}>Loading forecast…</p>
            ) : (
              <>
                <div style={{ display: 'flex', gap: 8, overflowX: 'auto', paddingBottom: 4 }}>
                  {weather.map((d, i) => {
                    const isBest = (() => {
                      const score = d.high - d.low * 0.3 - d.rainProb * 0.5 - d.wind * 0.3;
                      const max = Math.max(...weather.map((dd) => dd.high - dd.low * 0.3 - dd.rainProb * 0.5 - dd.wind * 0.3));
                      return score === max;
                    })();
                    return (
                      <div key={i} style={{ minWidth: 86, background: isBest ? 'rgba(74,222,128,0.08)' : '#0d131d', border: `1px solid ${isBest ? 'rgba(74,222,128,0.3)' : '#1a2533'}`, borderRadius: 12, padding: 10, textAlign: 'center', flexShrink: 0 }}>
                        <p style={{ fontSize: 10, color: isBest ? '#4ade80' : '#5b6678', margin: '0 0 4px', fontWeight: 700 }}>
                          {i === 0 ? 'TODAY' : new Date(d.date).toLocaleDateString('en-IN', { weekday: 'short' }).toUpperCase()}
                        </p>
                        <span style={{ width: 22, height: 22, display: 'inline-flex', marginBottom: 4 }}>{ic(wxIcon(d.code), wxColor(d.code))}</span>
                        <p className="tw-display" style={{ color: '#fff', fontSize: 13, fontWeight: 700, margin: 0 }}>{d.high}° / {d.low}°</p>
                        <p style={{ fontSize: 10, color: '#7c8799', margin: '2px 0 0' }}>💧 {d.rainProb}%</p>
                        <p style={{ fontSize: 10, color: '#7c8799', margin: 0 }}>💨 {d.wind} km/h</p>
                      </div>
                    );
                  })}
                </div>
                <p style={{ color: '#7fb4ff', fontSize: 12, margin: '10px 0 0', display: 'flex', alignItems: 'center', gap: 6 }}>
                  <span>💡</span> {bestNote}
                </p>
              </>
            )}
          </div>

          {/* Section 3 — Quick alerts preview */}
          {alerts.length > 0 && (
            <div>
              <h3 className="tw-display" style={{ color: '#fff', fontSize: 15, fontWeight: 700, margin: '4px 0 10px' }}>
                Notifications ({alerts.length})
              </h3>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                {alerts.slice(0, 3).map((a, i) => (
                  <AlertCard key={i} kind={a.kind} title={a.title} body={a.body} />
                ))}
                {alerts.length > 3 && (
                  <button onClick={() => setTab('alerts')} style={{ background: 'none', border: 'none', color: '#5fa0ff', fontSize: 12, cursor: 'pointer', padding: '4px 0', textAlign: 'left', fontFamily: 'inherit' }}>
                    See {alerts.length - 3} more alerts →
                  </button>
                )}
              </div>
            </div>
          )}

          {/* Action buttons */}
          <div style={{ display: 'flex', gap: 10 }}>
            <button onClick={() => go('map')} style={{ flex: 1, background: 'linear-gradient(135deg,#388eff,#1f63d6)', color: '#fff', border: 'none', borderRadius: 14, padding: 14, fontSize: 14, fontWeight: 700, cursor: 'pointer', fontFamily: 'inherit', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8 }}>
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}><circle cx="12" cy="10" r="3" /><path d="M12 2a8 8 0 0 0-8 8c0 6 8 12 8 12s8-6 8-12a8 8 0 0 0-8-8z" /></svg>
              Begin Tracking
            </button>
            <button onClick={() => { startSosCountdown(); go('sos'); showToast('SOS armed'); }} style={{ background: 'linear-gradient(135deg,#ef4444,#b91c1c)', color: '#fff', border: 'none', borderRadius: 14, padding: '14px 18px', fontSize: 14, fontWeight: 700, cursor: 'pointer', fontFamily: 'inherit', display: 'flex', alignItems: 'center', gap: 6 }}>
              SOS
            </button>
          </div>

          {/* End trek — two-step confirm so it's not a single-tap accident */}
          {!confirmingEnd ? (
            <button
              onClick={() => setConfirmingEnd(true)}
              style={{
                background: 'transparent',
                border: '1px dashed rgba(239,68,68,0.35)',
                color: '#fca5a5',
                borderRadius: 12,
                padding: 12,
                fontSize: 13,
                fontWeight: 600,
                cursor: 'pointer',
                fontFamily: 'inherit',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 6,
              }}
            >
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.2}>
                <circle cx="12" cy="12" r="9" />
                <line x1="9" y1="9" x2="15" y2="15" />
                <line x1="15" y1="9" x2="9" y2="15" />
              </svg>
              End this trek
            </button>
          ) : (
            <div style={{ background: 'rgba(239,68,68,0.06)', border: '1px solid rgba(239,68,68,0.3)', borderRadius: 14, padding: 14 }}>
              <p style={{ color: '#fca5a5', fontSize: 13, fontWeight: 700, margin: '0 0 4px' }}>End this trek?</p>
              <p style={{ color: '#aeb9c9', fontSize: 12, margin: '0 0 12px', lineHeight: 1.5 }}>
                Resets your active trek state. You'll go back to "No active trek" on Home. Tracking sessions in the database are kept.
              </p>
              <div style={{ display: 'flex', gap: 8 }}>
                <button
                  onClick={() => setConfirmingEnd(false)}
                  style={{ flex: 1, background: 'transparent', border: '1px solid #2a3a4f', color: '#aeb9c9', borderRadius: 10, padding: 10, fontSize: 13, fontWeight: 600, cursor: 'pointer', fontFamily: 'inherit' }}
                >
                  Cancel
                </button>
                <button
                  onClick={() => { endTrek(); showToast('Trek ended'); }}
                  style={{ flex: 1, background: 'linear-gradient(135deg,#ef4444,#b91c1c)', color: '#fff', border: 'none', borderRadius: 10, padding: 10, fontSize: 13, fontWeight: 700, cursor: 'pointer', fontFamily: 'inherit' }}
                >
                  Yes, end trek
                </button>
              </div>
            </div>
          )}

          {/* Essentials reminder */}
          <div style={{ background: 'rgba(56,142,255,0.08)', border: '1px solid rgba(56,142,255,0.2)', borderRadius: 14, padding: 14 }}>
            <p style={{ color: '#9fc6ff', fontSize: 12, fontWeight: 700, margin: '0 0 8px' }}>📦 Essentials check before you leave</p>
            {trek.essentialGear.slice(0, 5).map((g, i) => (
              <p key={i} style={{ color: '#aeb9c9', fontSize: 12, margin: '4px 0', display: 'flex', alignItems: 'flex-start', gap: 6 }}>
                <span style={{ color: '#5fa0ff' }}>✓</span> {g}
              </p>
            ))}
            <button onClick={() => go('gear')} style={{ background: 'none', border: 'none', color: '#5fa0ff', fontSize: 12, cursor: 'pointer', padding: '6px 0 0', fontFamily: 'inherit' }}>
              See full gear list ({trek.essentialGear.length} items) →
            </button>
          </div>
        </div>
      )}

      {tab === 'trail' && (
        <div style={{ padding: '14px 18px 100px' }}>
          <p style={{ color: '#7c8799', fontSize: 12, margin: '0 0 14px', display: 'flex', alignItems: 'center', gap: 6 }}>
            <span>🥾</span> {stops.length} stages from trail start to summit. Tap any stop for context.
          </p>
          {stops.map((s, i) => {
            const prevAlt = i > 0 ? stops[i - 1].altitude : null;
            const delta = s.altitude && prevAlt ? s.altitude - prevAlt : null;
            const bgGrad = s.isStart ? 'rgba(74,222,128,0.08)' : s.isEnd ? `${trek.color}15` : '#0d131d';
            const borderC = s.isStart ? 'rgba(74,222,128,0.3)' : s.isEnd ? `${trek.color}55` : '#1a2533';
            return (
              <div key={i} style={{ display: 'flex', gap: 12, marginBottom: 2 }}>
                <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', minWidth: 28 }}>
                  <div style={{ width: 28, height: 28, borderRadius: '50%', background: s.isStart ? '#4ade80' : s.isEnd ? trek.color : '#223047', color: '#fff', fontSize: 12, fontWeight: 800, display: 'flex', alignItems: 'center', justifyContent: 'center', border: '2px solid #0a0e14' }}>
                    {s.n}
                  </div>
                  {i < stops.length - 1 && <div style={{ width: 2, flex: 1, background: '#1a2533', minHeight: 32, margin: '4px 0' }} />}
                </div>
                <div style={{ flex: 1, paddingBottom: 16 }}>
                  <div style={{ background: bgGrad, border: `1px solid ${borderC}`, borderRadius: 12, padding: 12 }}>
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
                      <div style={{ minWidth: 0 }}>
                        <p style={{ fontSize: 10, color: '#5b6678', fontWeight: 700, letterSpacing: '0.06em', margin: '0 0 2px' }}>
                          {s.isStart ? 'TRAIL START' : s.isEnd ? 'SUMMIT' : `STAGE ${i}`}
                        </p>
                        <p style={{ color: '#fff', fontSize: 14, fontWeight: 700, margin: 0 }}>{s.label}</p>
                      </div>
                      {s.altitude && (
                        <div style={{ textAlign: 'right' }}>
                          <p className="tw-display" style={{ color: '#fff', fontSize: 13, fontWeight: 800, margin: 0 }}>{s.altitude.toLocaleString()}m</p>
                          {delta != null && (
                            <p style={{ fontSize: 10, color: delta > 0 ? '#fb923c' : '#4ade80', margin: '2px 0 0', fontWeight: 700 }}>
                              {delta > 0 ? `↑ +${delta}m` : delta < 0 ? `↓ ${delta}m` : '→ flat'}
                            </p>
                          )}
                        </div>
                      )}
                    </div>
                    {s.altitude && s.altitude > 4000 && !s.isStart && (
                      <p style={{ fontSize: 11, color: '#fbbf24', margin: '8px 0 0', display: 'flex', alignItems: 'center', gap: 4 }}>
                        ⚠️ Above 4,000 m — AMS watch
                      </p>
                    )}
                    {s.isEnd && (
                      <p style={{ fontSize: 11, color: trek.color, margin: '8px 0 0' }}>
                        🏁 Highest point. Plan summit push for clear morning.
                      </p>
                    )}
                  </div>
                </div>
              </div>
            );
          })}

          <div style={{ background: '#0d131d', border: '1px solid #1a2533', borderRadius: 14, padding: 14, marginTop: 8 }}>
            <p style={{ color: '#aeb9c9', fontSize: 12, fontWeight: 600, margin: '0 0 8px' }}>📌 Highlights along the route</p>
            {trek.highlights.map((h, i) => (
              <p key={i} style={{ color: '#7c8799', fontSize: 12, margin: '4px 0', display: 'flex', gap: 6 }}>
                <span style={{ color: trek.color }}>✦</span> {h}
              </p>
            ))}
          </div>
        </div>
      )}

      {tab === 'alerts' && (
        <div style={{ padding: '14px 18px 100px' }}>
          {alerts.length === 0 ? (
            <p style={{ color: '#5b6678', fontSize: 13, textAlign: 'center', padding: 30 }}>
              ✨ No active warnings. Conditions look good — proceed as planned.
            </p>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {alerts.map((a, i) => (
                <AlertCard key={i} kind={a.kind} title={a.title} body={a.body} />
              ))}
            </div>
          )}

          <div style={{ background: 'rgba(239,68,68,0.06)', border: '1px solid rgba(239,68,68,0.25)', borderRadius: 14, padding: 14, marginTop: 14 }}>
            <p style={{ color: '#fca5a5', fontSize: 12, fontWeight: 700, margin: '0 0 6px' }}>🚨 In an emergency</p>
            <p style={{ color: '#aeb9c9', fontSize: 12, margin: 0, lineHeight: 1.5 }}>
              Tap the central red SOS button. We send your live GPS and a Google-Maps link to all your emergency contacts via SMS + WhatsApp + Push.
            </p>
            <button onClick={() => go('contacts')} style={{ background: 'none', border: 'none', color: '#fca5a5', fontSize: 12, cursor: 'pointer', padding: '8px 0 0', fontFamily: 'inherit' }}>
              Manage emergency contacts →
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

function AlertCard({ kind, title, body }: { kind: 'danger' | 'warn' | 'info'; title: string; body: string }) {
  const bg = kind === 'danger' ? 'rgba(239,68,68,0.08)' : kind === 'warn' ? 'rgba(245,158,11,0.08)' : 'rgba(56,142,255,0.08)';
  const border = kind === 'danger' ? 'rgba(239,68,68,0.3)' : kind === 'warn' ? 'rgba(245,158,11,0.3)' : 'rgba(56,142,255,0.3)';
  const color = kind === 'danger' ? '#fca5a5' : kind === 'warn' ? '#f5b53f' : '#7fb4ff';
  const emoji = kind === 'danger' ? '🚨' : kind === 'warn' ? '⚠️' : 'ℹ️';
  return (
    <div style={{ background: bg, border: `1px solid ${border}`, borderRadius: 14, padding: 14, display: 'flex', gap: 10 }}>
      <span style={{ fontSize: 18, flexShrink: 0 }}>{emoji}</span>
      <div style={{ minWidth: 0 }}>
        <p style={{ color, fontSize: 13, fontWeight: 700, margin: '0 0 4px' }}>{title}</p>
        <p style={{ color: '#aeb9c9', fontSize: 12, margin: 0, lineHeight: 1.5 }}>{body}</p>
      </div>
    </div>
  );
}
