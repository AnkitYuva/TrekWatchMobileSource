import { useEffect, useRef, useState } from 'react';
import maplibregl from 'maplibre-gl';
import 'maplibre-gl/dist/maplibre-gl.css';
import { ic, P } from '../icons';
import { INDIAN_TREKS } from '../treks';
import { useApp } from '../state';

const WMO: Record<number, string> = {
  0: 'Clear', 1: 'Mostly clear', 2: 'Partly cloudy', 3: 'Overcast',
  45: 'Fog', 48: 'Icy fog', 51: 'Light drizzle', 53: 'Drizzle', 55: 'Heavy drizzle',
  61: 'Light rain', 63: 'Rain', 65: 'Heavy rain', 71: 'Light snow', 73: 'Snow',
  75: 'Heavy snow', 80: 'Showers', 81: 'Heavy showers', 85: 'Snow showers',
  95: 'Thunderstorm', 96: 'Thunderstorm + hail',
};

function wxIcon(code: number) {
  if (code <= 1) return P.sun;
  if (code <= 3) return P.cloud;
  if (code <= 48) return P.eye;
  if (code <= 67) return P.drop;
  if (code <= 77) return P.snow;
  if (code <= 82) return P.drop;
  return P.alert;
}

function wxColor(code: number) {
  if (code <= 1) return '#f5c850';
  if (code <= 3) return '#aeb9c9';
  if (code <= 48) return '#9fb0c6';
  if (code <= 67) return '#5fa0ff';
  if (code <= 77) return '#c4d5ff';
  if (code <= 86) return '#5fa0ff';
  return '#fca5a5';
}

const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

interface Forecast {
  day: string;
  high: number;
  low: number;
  code: number;
  rainProb: number;
  wind: number;
}

const DIFF_COLORS: Record<string, { text: string; bg: string }> = {
  Easy: { text: '#4ade80', bg: 'rgba(34,197,94,0.15)' },
  Moderate: { text: '#5fa0ff', bg: 'rgba(56,142,255,0.15)' },
  Hard: { text: '#f5b53f', bg: 'rgba(245,158,11,0.15)' },
  Expert: { text: '#f87171', bg: 'rgba(239,68,68,0.15)' },
};

export function TrekDetail() {
  const { go, selectedTrekId, showToast, startTrek } = useApp();
  const trek = INDIAN_TREKS.find((t) => t.id === selectedTrekId);

  const mapContainer = useRef<HTMLDivElement>(null);
  const mapRef = useRef<maplibregl.Map | null>(null);
  const [mapReady, setMapReady] = useState(false);
  const [tab, setTab] = useState<'overview' | 'route' | 'gear' | 'weather'>('overview');
  const [forecast, setForecast] = useState<Forecast[]>([]);
  const [wxLoading, setWxLoading] = useState(false);
  const [userPos, setUserPos] = useState<[number, number] | null>(null);
  const [travelDist, setTravelDist] = useState<string | null>(null);

  useEffect(() => {
    navigator.geolocation?.getCurrentPosition(
      (p) => setUserPos([p.coords.longitude, p.coords.latitude]),
      () => {},
      { enableHighAccuracy: true, timeout: 6000 },
    );
  }, []);

  useEffect(() => {
    if (!trek) return;
    setWxLoading(true);
    fetch(
      `https://api.open-meteo.com/v1/forecast?latitude=${trek.basecampLat}&longitude=${trek.basecampLng}` +
      `&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max,wind_speed_10m_max` +
      `&timezone=auto&forecast_days=7`,
    )
      .then((r) => r.json())
      .then((wx) => {
        const days: Forecast[] = [];
        for (let i = 0; i < wx.daily.time.length; i++) {
          const d = new Date(wx.daily.time[i] + 'T00:00:00');
          days.push({
            day: i === 0 ? 'Today' : i === 1 ? 'Tomorrow' : DAYS[d.getDay()],
            high: Math.round(wx.daily.temperature_2m_max[i]),
            low: Math.round(wx.daily.temperature_2m_min[i]),
            code: wx.daily.weather_code[i],
            rainProb: wx.daily.precipitation_probability_max[i] ?? 0,
            wind: Math.round(wx.daily.wind_speed_10m_max[i]),
          });
        }
        setForecast(days);
      })
      .catch(() => {})
      .finally(() => setWxLoading(false));
  }, [trek]);

  useEffect(() => {
    if (tab !== 'route' || !mapContainer.current || !trek) return;
    if (mapRef.current) { mapRef.current.remove(); mapRef.current = null; }
    setMapReady(false);

    const midLat = (trek.basecampLat + trek.summitLat) / 2;
    const midLng = (trek.basecampLng + trek.summitLng) / 2;

    const map = new maplibregl.Map({
      container: mapContainer.current,
      style: 'https://basemaps.cartocdn.com/gl/dark-matter-gl-style/style.json',
      center: [midLng, midLat],
      zoom: 10,
      attributionControl: false,
    });

    map.addControl(new maplibregl.NavigationControl({ showCompass: true, showZoom: true }), 'top-right');

    map.on('load', () => {
      const routeCoords: [number, number][] = [
        [trek.nearestCityLng, trek.nearestCityLat],
        [trek.basecampLng, trek.basecampLat],
        [trek.summitLng, trek.summitLat],
      ];

      if (userPos) {
        const fullRoute: [number, number][] = [userPos, ...routeCoords];
        map.addSource('travel-route', {
          type: 'geojson',
          data: { type: 'Feature', geometry: { type: 'LineString', coordinates: fullRoute }, properties: {} },
        });
        map.addLayer({
          id: 'travel-line',
          type: 'line',
          source: 'travel-route',
          paint: { 'line-color': '#5b6678', 'line-width': 2, 'line-dasharray': [4, 4] },
        });

        const youEl = document.createElement('div');
        youEl.style.cssText = 'width:14px;height:14px;border-radius:50%;background:#388eff;border:3px solid #fff;box-shadow:0 2px 8px rgba(0,0,0,0.5)';
        new maplibregl.Marker({ element: youEl }).setLngLat(userPos).addTo(map);

        const R = 6371;
        const toR = (d: number) => (d * Math.PI) / 180;
        const dLat = toR(trek.nearestCityLat - userPos[1]);
        const dLon = toR(trek.nearestCityLng - userPos[0]);
        const a = Math.sin(dLat / 2) ** 2 + Math.cos(toR(userPos[1])) * Math.cos(toR(trek.nearestCityLat)) * Math.sin(dLon / 2) ** 2;
        const dist = R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
        setTravelDist(dist < 100 ? `${Math.round(dist)} km` : `${Math.round(dist)} km (~${Math.round(dist / 60)}h drive)`);

        const bounds = new maplibregl.LngLatBounds();
        fullRoute.forEach((c) => bounds.extend(c));
        map.fitBounds(bounds, { padding: 50 });
      }

      map.addSource('trek-route', {
        type: 'geojson',
        data: { type: 'Feature', geometry: { type: 'LineString', coordinates: routeCoords }, properties: {} },
      });
      map.addLayer({
        id: 'trek-line',
        type: 'line',
        source: 'trek-route',
        paint: { 'line-color': trek.color, 'line-width': 4 },
      });

      const cityEl = document.createElement('div');
      cityEl.style.cssText = `width:10px;height:10px;border-radius:50%;background:#aeb9c9;border:2px solid #fff;box-shadow:0 2px 6px rgba(0,0,0,0.4)`;
      new maplibregl.Marker({ element: cityEl }).setLngLat([trek.nearestCityLng, trek.nearestCityLat])
        .setPopup(new maplibregl.Popup({ offset: 12, closeButton: false }).setHTML(`<div style="font-size:12px;font-weight:600;color:#111">${trek.nearestCity}</div>`))
        .addTo(map);

      const bcEl = document.createElement('div');
      bcEl.style.cssText = `width:14px;height:14px;border-radius:50%;background:#4ade80;border:3px solid #fff;box-shadow:0 2px 8px rgba(0,0,0,0.4)`;
      new maplibregl.Marker({ element: bcEl }).setLngLat([trek.basecampLng, trek.basecampLat])
        .setPopup(new maplibregl.Popup({ offset: 14, closeButton: false }).setHTML(`<div style="font-size:12px;font-weight:600;color:#111">Basecamp</div>`))
        .addTo(map);

      const sumEl = document.createElement('div');
      sumEl.style.cssText = `width:16px;height:16px;border-radius:50%;background:${trek.color};border:3px solid #fff;box-shadow:0 2px 10px rgba(0,0,0,0.5)`;
      new maplibregl.Marker({ element: sumEl }).setLngLat([trek.summitLng, trek.summitLat])
        .setPopup(new maplibregl.Popup({ offset: 14, closeButton: false }).setHTML(`<div style="font-size:12px;font-weight:600;color:#111">${trek.name} · ${trek.maxAltitude.toLocaleString()}m</div>`))
        .addTo(map);

      if (!userPos) {
        const bounds = new maplibregl.LngLatBounds();
        routeCoords.forEach((c) => bounds.extend(c));
        map.fitBounds(bounds, { padding: 50 });
      }

      setMapReady(true);
    });

    mapRef.current = map;
    return () => { map.remove(); mapRef.current = null; };
  }, [tab, trek, userPos]);

  if (!trek) {
    return (
      <div className="m-screen" style={{ padding: 20, textAlign: 'center' }}>
        <p style={{ color: '#5b6678' }}>Trek not found</p>
        <button onClick={() => go('trekBrowse')} style={{ color: '#5fa0ff', background: 'none', border: 'none', cursor: 'pointer', fontSize: 14, fontFamily: 'inherit' }}>Browse treks</button>
      </div>
    );
  }

  const dc = DIFF_COLORS[trek.difficulty];
  const tabs = ['overview', 'route', 'gear', 'weather'] as const;

  return (
    <div className="m-screen" style={{ padding: '0 0 20px', position: 'relative' }}>
      {/* Header */}
      <div style={{ position: 'relative', padding: '12px 20px 20px', background: trek.gradient, overflow: 'hidden' }}>
        <div style={{ position: 'absolute', right: -30, top: -30, width: 150, height: 150, background: `radial-gradient(circle, ${trek.color}25, transparent 70%)` }} />
        <svg viewBox="0 0 390 100" style={{ position: 'absolute', bottom: 0, left: 0, width: '100%', height: 60, opacity: 0.15 }}>
          <path d="M0 100 L70 50 L140 75 L210 20 L280 60 L350 10 L390 40 L390 100Z" fill={trek.color} />
        </svg>

        <button onClick={() => go('trekBrowse')} style={{ position: 'relative', background: 'none', border: 'none', color: '#fff', cursor: 'pointer', fontSize: 14, fontWeight: 600, padding: '4px 0 12px', display: 'flex', alignItems: 'center', gap: 5, fontFamily: 'inherit', opacity: 0.8 }}>
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.5}><path d="m15 18-6-6 6-6" /></svg>
          All Treks
        </button>

        <div style={{ position: 'relative', display: 'flex', alignItems: 'flex-start', gap: 14 }}>
          <span style={{ fontSize: 36 }}>{trek.emoji}</span>
          <div>
            <h1 className="tw-display" style={{ color: '#fff', fontSize: 22, fontWeight: 800, margin: '0 0 4px' }}>{trek.name}</h1>
            <p style={{ color: 'rgba(255,255,255,0.65)', fontSize: 13, margin: '0 0 8px' }}>{trek.state} · {trek.region}</p>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              <span style={{ fontSize: 10, fontWeight: 700, padding: '3px 10px', borderRadius: 999, background: dc.bg, color: dc.text }}>{trek.difficulty}</span>
              <span style={{ fontSize: 10, fontWeight: 600, padding: '3px 10px', borderRadius: 999, background: 'rgba(255,255,255,0.1)', color: 'rgba(255,255,255,0.7)' }}>{trek.maxAltitude.toLocaleString()}m</span>
              <span style={{ fontSize: 10, fontWeight: 600, padding: '3px 10px', borderRadius: 999, background: 'rgba(255,255,255,0.1)', color: 'rgba(255,255,255,0.7)' }}>{trek.distance}</span>
              <span style={{ fontSize: 10, fontWeight: 600, padding: '3px 10px', borderRadius: 999, background: 'rgba(255,255,255,0.1)', color: 'rgba(255,255,255,0.7)' }}>{trek.duration}</span>
            </div>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div style={{ display: 'flex', padding: '0 20px', gap: 4, margin: '14px 0' }}>
        {tabs.map((t) => (
          <button key={t} onClick={() => setTab(t)} style={{ flex: 1, padding: '9px 0', borderRadius: 10, border: 'none', fontSize: 12, fontWeight: 600, cursor: 'pointer', fontFamily: 'inherit', background: tab === t ? 'rgba(56,142,255,0.18)' : 'transparent', color: tab === t ? '#5fa0ff' : '#5b6678', textTransform: 'capitalize' }}>
            {t}
          </button>
        ))}
      </div>

      <div style={{ padding: '0 20px' }}>
        {tab === 'overview' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <p style={{ color: '#cdd8e8', fontSize: 14, lineHeight: 1.65, margin: 0 }}>{trek.overview}</p>

            {/* Key info */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2,1fr)', gap: 10 }}>
              {[
                { label: 'Best Season', value: trek.bestSeason, icon: ic(P.sun, '#f5c850') },
                { label: 'Fitness', value: trek.difficulty === 'Easy' ? 'Beginner' : trek.difficulty === 'Expert' ? 'Expert' : 'Intermediate', icon: ic(P.heart, '#f87171') },
                { label: 'Nearest City', value: trek.nearestCity, icon: ic(P.pin, '#4ade80') },
                { label: 'Permits', value: trek.permits.length > 25 ? 'Required' : trek.permits, icon: ic(P.shield, '#c084fc') },
              ].map((item) => (
                <div key={item.label} style={{ background: '#0d131d', border: '1px solid #1a2533', borderRadius: 14, padding: 13 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 7, marginBottom: 6 }}>
                    <span style={{ width: 15, height: 15, display: 'flex' }}>{item.icon}</span>
                    <span style={{ fontSize: 11, color: '#5b6678' }}>{item.label}</span>
                  </div>
                  <p className="tw-display" style={{ color: '#fff', fontSize: 13, fontWeight: 600, margin: 0 }}>{item.value}</p>
                </div>
              ))}
            </div>

            {/* Route steps */}
            <div>
              <h3 className="tw-display" style={{ color: '#fff', fontSize: 14, fontWeight: 700, margin: '0 0 10px' }}>Route Itinerary</h3>
              <div style={{ background: '#0d131d', border: '1px solid #1a2533', borderRadius: 16, padding: '4px 0', overflow: 'hidden' }}>
                {trek.route.map((stop, i) => (
                  <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '11px 16px', borderBottom: i < trek.route.length - 1 ? '1px solid #141d29' : 'none' }}>
                    <div style={{ width: 22, height: 22, borderRadius: '50%', background: i === 0 ? 'rgba(34,197,94,0.2)' : i === trek.route.length - 1 ? `${trek.color}30` : 'rgba(56,142,255,0.12)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                      <span style={{ fontSize: 10, fontWeight: 700, color: i === 0 ? '#4ade80' : i === trek.route.length - 1 ? trek.color : '#5fa0ff' }}>{i + 1}</span>
                    </div>
                    <span style={{ color: '#dbe6f5', fontSize: 13 }}>{stop}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Highlights */}
            <div>
              <h3 className="tw-display" style={{ color: '#fff', fontSize: 14, fontWeight: 700, margin: '0 0 10px' }}>Highlights</h3>
              {trek.highlights.map((h, i) => (
                <div key={i} style={{ display: 'flex', alignItems: 'flex-start', gap: 8, marginBottom: 8 }}>
                  <span style={{ color: trek.color, fontSize: 12, marginTop: 2 }}>✦</span>
                  <span style={{ color: '#aeb9c9', fontSize: 13, lineHeight: 1.5 }}>{h}</span>
                </div>
              ))}
            </div>

            {/* Prerequisites */}
            <div>
              <h3 className="tw-display" style={{ color: '#fff', fontSize: 14, fontWeight: 700, margin: '0 0 10px' }}>Prerequisites</h3>
              <div style={{ background: '#0d131d', border: '1px solid #1a2533', borderRadius: 16, padding: 14 }}>
                {trek.prerequisites.map((p, i) => (
                  <div key={i} style={{ display: 'flex', alignItems: 'flex-start', gap: 10, marginBottom: i < trek.prerequisites.length - 1 ? 10 : 0 }}>
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#5fa0ff" strokeWidth={2.5} style={{ flexShrink: 0, marginTop: 2 }}><polyline points="20 6 9 17 4 12" /></svg>
                    <span style={{ color: '#cdd8e8', fontSize: 13, lineHeight: 1.5 }}>{p}</span>
                  </div>
                ))}
                <div style={{ marginTop: 12, padding: '10px 12px', background: 'rgba(56,142,255,0.08)', borderRadius: 10 }}>
                  <p style={{ color: '#7fb4ff', fontSize: 12, margin: 0, lineHeight: 1.5 }}>
                    <strong>Fitness:</strong> {trek.fitnessLevel}
                  </p>
                </div>
              </div>
            </div>

            {/* Warnings */}
            {trek.warnings.length > 0 && (
              <div>
                <h3 className="tw-display" style={{ color: '#fff', fontSize: 14, fontWeight: 700, margin: '0 0 10px' }}>Warnings</h3>
                {trek.warnings.map((w, i) => (
                  <div key={i} style={{ display: 'flex', alignItems: 'flex-start', gap: 8, marginBottom: 8, background: 'rgba(239,68,68,0.06)', border: '1px solid rgba(239,68,68,0.15)', borderRadius: 10, padding: '10px 12px' }}>
                    <span style={{ width: 14, height: 14, display: 'flex', flexShrink: 0, marginTop: 1 }}>{ic(P.alert, '#fca5a5')}</span>
                    <span style={{ color: '#e5b5b5', fontSize: 12, lineHeight: 1.5 }}>{w}</span>
                  </div>
                ))}
              </div>
            )}

            <button
              className="m-tap"
              onClick={() => { startTrek(); showToast(`${trek.name} trek started!`); go('home'); }}
              style={{ width: '100%', background: `linear-gradient(135deg, ${trek.color}, ${trek.color}bb)`, color: '#fff', border: 'none', borderRadius: 15, padding: 16, fontSize: 16, fontWeight: 700, cursor: 'pointer', fontFamily: 'inherit', marginTop: 4 }}
            >
              Start This Trek
            </button>
          </div>
        )}

        {tab === 'route' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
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
            <div style={{ display: 'flex', gap: 16, flexWrap: 'wrap' }}>
              {userPos && <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}><span style={{ width: 10, height: 10, borderRadius: '50%', background: '#388eff' }} /><span style={{ fontSize: 11, color: '#7c8799' }}>You</span></div>}
              <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}><span style={{ width: 10, height: 10, borderRadius: '50%', background: '#aeb9c9' }} /><span style={{ fontSize: 11, color: '#7c8799' }}>{trek.nearestCity}</span></div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}><span style={{ width: 10, height: 10, borderRadius: '50%', background: '#4ade80' }} /><span style={{ fontSize: 11, color: '#7c8799' }}>Basecamp</span></div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}><span style={{ width: 10, height: 10, borderRadius: '50%', background: trek.color }} /><span style={{ fontSize: 11, color: '#7c8799' }}>Summit</span></div>
            </div>

            {/* Travel info */}
            {travelDist && (
              <div style={{ background: '#0d131d', border: '1px solid #1a2533', borderRadius: 14, padding: 14 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 6 }}>
                  <span style={{ width: 16, height: 16, display: 'flex' }}>{ic(P.pin, '#5fa0ff')}</span>
                  <span style={{ fontSize: 12, color: '#7c8799' }}>From your location</span>
                </div>
                <p className="tw-display" style={{ color: '#fff', fontSize: 16, fontWeight: 700, margin: '0 0 4px' }}>
                  {travelDist} to {trek.nearestCity}
                </p>
                <p style={{ color: '#5b6678', fontSize: 12, margin: 0 }}>Then road to basecamp: {trek.route[0]}</p>
              </div>
            )}

            {/* Route breakdown */}
            <div>
              <h3 className="tw-display" style={{ color: '#fff', fontSize: 14, fontWeight: 700, margin: '0 0 10px' }}>Day-by-Day Route</h3>
              {trek.route.map((stop, i) => (
                <div key={i} style={{ display: 'flex', gap: 12, marginBottom: 2 }}>
                  <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', width: 20 }}>
                    <div style={{ width: 12, height: 12, borderRadius: '50%', background: i === 0 ? '#4ade80' : i === trek.route.length - 1 ? trek.color : '#1a2533', border: `2px solid ${i === 0 ? '#4ade80' : i === trek.route.length - 1 ? trek.color : '#2a3645'}`, flexShrink: 0 }} />
                    {i < trek.route.length - 1 && <div style={{ width: 2, flex: 1, background: '#1a2533', minHeight: 24 }} />}
                  </div>
                  <div style={{ paddingBottom: 16 }}>
                    <p style={{ color: '#5b6678', fontSize: 10, fontWeight: 600, margin: '0 0 2px' }}>DAY {i + 1}</p>
                    <p style={{ color: '#dbe6f5', fontSize: 13, fontWeight: 500, margin: 0 }}>{stop}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {tab === 'gear' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div style={{ background: 'rgba(56,142,255,0.08)', border: '1px solid rgba(56,142,255,0.2)', borderRadius: 14, padding: 14, display: 'flex', gap: 10 }}>
              <span style={{ width: 18, height: 18, display: 'flex', flexShrink: 0, marginTop: 1 }}>{ic(P.cpu, '#5fa0ff')}</span>
              <p style={{ color: '#9fc6ff', fontSize: 13, margin: 0, lineHeight: 1.5 }}>
                Gear list curated for <strong>{trek.name}</strong> ({trek.difficulty} · {trek.maxAltitude.toLocaleString()}m). Items marked for {trek.bestSeason} conditions.
              </p>
            </div>

            <h3 className="tw-display" style={{ color: '#fff', fontSize: 14, fontWeight: 700, margin: '0' }}>Essential Gear ({trek.essentialGear.length} items)</h3>
            <div style={{ background: '#0d131d', border: '1px solid #1a2533', borderRadius: 16, overflow: 'hidden' }}>
              {trek.essentialGear.map((item, i) => (
                <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '12px 16px', borderBottom: i < trek.essentialGear.length - 1 ? '1px solid #141d29' : 'none' }}>
                  <div style={{ width: 22, height: 22, borderRadius: 6, background: 'rgba(56,142,255,0.1)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                    <span style={{ fontSize: 10, fontWeight: 700, color: '#5fa0ff' }}>{i + 1}</span>
                  </div>
                  <span style={{ color: '#dbe6f5', fontSize: 13, flex: 1 }}>{item}</span>
                </div>
              ))}
            </div>

            <div style={{ background: 'rgba(245,158,11,0.08)', border: '1px solid rgba(245,158,11,0.2)', borderRadius: 14, padding: 14 }}>
              <p style={{ color: '#f5b53f', fontSize: 12, fontWeight: 700, margin: '0 0 4px' }}>Permits Required</p>
              <p style={{ color: '#caa15a', fontSize: 13, margin: 0, lineHeight: 1.5 }}>{trek.permits}</p>
            </div>
          </div>
        )}

        {tab === 'weather' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 2 }}>
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#7c8799" strokeWidth={2}><path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0z" /><circle cx="12" cy="10" r="3" /></svg>
              <span style={{ color: '#7c8799', fontSize: 13 }}>Weather at {trek.route[0]} basecamp</span>
            </div>

            {wxLoading ? (
              <div style={{ textAlign: 'center', padding: 40 }}>
                <span style={{ width: 24, height: 24, border: '3px solid #1a2533', borderTopColor: '#388eff', borderRadius: '50%', display: 'inline-block', animation: 'mSpin 1s linear infinite' }} />
                <p style={{ color: '#5b6678', fontSize: 13, marginTop: 10 }}>Loading forecast...</p>
              </div>
            ) : (
              <>
                <h3 className="tw-display" style={{ color: '#fff', fontSize: 14, fontWeight: 700, margin: '0' }}>7-Day Forecast</h3>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                  {forecast.map((d, i) => (
                    <div key={i} style={{ background: '#0d131d', border: '1px solid #1a2533', borderRadius: 14, padding: '12px 16px', display: 'flex', alignItems: 'center' }}>
                      <span style={{ width: 52, color: i === 0 ? '#5fa0ff' : '#aeb9c9', fontSize: 13, fontWeight: i === 0 ? 700 : 500 }}>{d.day}</span>
                      <span style={{ width: 22, height: 22, display: 'flex', margin: '0 10px' }}>{ic(wxIcon(d.code), wxColor(d.code))}</span>
                      <span style={{ flex: 1, fontSize: 12, color: '#7c8799' }}>{WMO[d.code] || '—'}</span>
                      <div style={{ textAlign: 'right' }}>
                        <span className="tw-display" style={{ color: '#fff', fontSize: 14, fontWeight: 700 }}>{d.high}°</span>
                        <span style={{ color: '#5b6678', fontSize: 12 }}>/{d.low}°</span>
                      </div>
                    </div>
                  ))}
                </div>

                {/* Conditions summary */}
                <h3 className="tw-display" style={{ color: '#fff', fontSize: 14, fontWeight: 700, margin: '4px 0 0' }}>Conditions</h3>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2,1fr)', gap: 10 }}>
                  {forecast.slice(0, 4).map((d, i) => (
                    <div key={i} style={{ background: '#0d131d', border: '1px solid #1a2533', borderRadius: 14, padding: 13 }}>
                      <p style={{ fontSize: 11, color: '#5b6678', margin: '0 0 6px', fontWeight: 600 }}>{d.day}</p>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <div>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 4, marginBottom: 4 }}>
                            <span style={{ width: 12, height: 12, display: 'flex' }}>{ic(P.drop, '#5fa0ff')}</span>
                            <span style={{ fontSize: 11, color: '#aeb9c9' }}>{d.rainProb}%</span>
                          </div>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                            <span style={{ width: 12, height: 12, display: 'flex' }}>{ic(P.wind, '#5fa0ff')}</span>
                            <span style={{ fontSize: 11, color: '#aeb9c9' }}>{d.wind} km/h</span>
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>

                {/* Trek-ready assessment */}
                {forecast.length > 0 && (() => {
                  const avgRain = forecast.slice(0, 3).reduce((s, d) => s + d.rainProb, 0) / 3;
                  const maxWind = Math.max(...forecast.slice(0, 3).map((d) => d.wind));
                  const good = avgRain < 40 && maxWind < 40;
                  return (
                    <div style={{ background: good ? 'rgba(34,197,94,0.08)' : 'rgba(245,158,11,0.08)', border: `1px solid ${good ? 'rgba(34,197,94,0.3)' : 'rgba(245,158,11,0.3)'}`, borderRadius: 15, padding: 14, display: 'flex', gap: 10 }}>
                      <span style={{ width: 20, height: 20, display: 'flex', flexShrink: 0, marginTop: 1 }}>{ic(good ? P.shield : P.alert, good ? '#4ade80' : '#f5b53f')}</span>
                      <div>
                        <p style={{ color: good ? '#4ade80' : '#f5b53f', fontSize: 14, fontWeight: 700, margin: '0 0 4px' }}>
                          {good ? 'Good window to trek' : 'Caution advised'}
                        </p>
                        <p style={{ color: '#aeb9c9', fontSize: 12, margin: 0, lineHeight: 1.5 }}>
                          {good
                            ? `Next 3 days look favorable for ${trek.name}. Low rain probability and manageable winds.`
                            : `High ${avgRain >= 40 ? 'rain probability' : 'wind speeds'} expected. Consider delaying or taking extra precautions.`}
                        </p>
                      </div>
                    </div>
                  );
                })()}
              </>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
