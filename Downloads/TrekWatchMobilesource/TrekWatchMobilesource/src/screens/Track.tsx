import { useEffect, useRef, useState, useCallback } from 'react';
import maplibregl from 'maplibre-gl';
import 'maplibre-gl/dist/maplibre-gl.css';
import { useApp } from '../state';
import { API, auth as authStore } from '../api';
import { INDIAN_TREKS } from '../treks';

const FALLBACK: [number, number] = [77.5946, 12.9716];

function fmt(n: number, d: number) {
  return Math.abs(n).toFixed(d);
}

function createPulseMarker() {
  const wrap = document.createElement('div');
  wrap.style.cssText = 'width:44px;height:44px;position:relative';
  const ring = document.createElement('div');
  ring.style.cssText = 'position:absolute;inset:0;border-radius:50%;background:rgba(56,142,255,0.25);animation:mPing 2s ease-out infinite';
  const dot = document.createElement('div');
  dot.style.cssText = 'position:absolute;top:50%;left:50%;transform:translate(-50%,-50%);width:18px;height:18px;border-radius:50%;background:#388eff;border:3px solid #fff;box-shadow:0 2px 12px rgba(56,142,255,0.5)';
  const arrow = document.createElement('div');
  arrow.className = 'heading-arrow';
  arrow.style.cssText = 'position:absolute;top:-6px;left:50%;transform:translateX(-50%);width:0;height:0;border-left:5px solid transparent;border-right:5px solid transparent;border-bottom:8px solid #388eff;display:none';
  wrap.appendChild(ring);
  wrap.appendChild(dot);
  wrap.appendChild(arrow);
  return wrap;
}

function buildMap(
  container: HTMLElement,
  center: [number, number],
  styleKey: 'dark' | 'light',
) {
  const map = new maplibregl.Map({
    container,
    style: styleKey === 'dark'
      ? 'https://basemaps.cartocdn.com/gl/dark-matter-gl-style/style.json'
      : 'https://basemaps.cartocdn.com/gl/voyager-gl-style/style.json',
    center,
    zoom: 15,
    pitch: 40,
    bearing: 0,
    attributionControl: false,
  });
  map.addControl(
    new maplibregl.NavigationControl({ showCompass: true, showZoom: true }),
    'top-right',
  );
  return map;
}

export function Track() {
  const { trackingPaused, setTrackingPaused, selectedTrekId, showToast } = useApp();
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<maplibregl.Map | null>(null);
  const markerRef = useRef<maplibregl.Marker | null>(null);
  const trailRef = useRef<[number, number][]>([]);
  const watchIdRef = useRef<number | null>(null);

  const [ready, setReady] = useState(false);
  const [pos, setPos] = useState<{ lng: number; lat: number } | null>(null);
  const [accuracy, setAccuracy] = useState<number | null>(null);
  const [speed, setSpeed] = useState<number | null>(null);
  const [altitude, setAltitude] = useState<number | null>(null);
  const [heading, setHeading] = useState<number | null>(null);
  const [geoError, setGeoError] = useState<string | null>(null);
  const [styleKey, setStyleKey] = useState<'dark' | 'light'>('dark');
  const [distance, setDistance] = useState(0);
  const [elapsed, setElapsed] = useState(0);
  const startTime = useRef(Date.now());
  const sessionIdRef = useRef<string | null>(null);
  const lastSyncRef = useRef<number>(0);
  const [showTransport, setShowTransport] = useState(false);
  const [currentWaypointIndex, setCurrentWaypointIndex] = useState(0);
  const [waypointNotification, setWaypointNotification] = useState<string | null>(null);
  
  const selectedTrek = INDIAN_TREKS.find(t => t.id === selectedTrekId);

  const haversine = (a: [number, number], b: [number, number]) => {
    const R = 6371000;
    const toR = (d: number) => (d * Math.PI) / 180;
    const dLat = toR(b[1] - a[1]);
    const dLon = toR(b[0] - a[0]);
    const x =
      Math.sin(dLat / 2) ** 2 +
      Math.cos(toR(a[1])) * Math.cos(toR(b[1])) * Math.sin(dLon / 2) ** 2;
    return R * 2 * Math.atan2(Math.sqrt(x), Math.sqrt(1 - x));
  };

  const initMap = useCallback(
    (center: [number, number]) => {
      if (!containerRef.current) return;
      if (mapRef.current) { mapRef.current.remove(); mapRef.current = null; }

      const map = buildMap(containerRef.current, center, styleKey);

      map.on('load', () => {
        // User trail
        map.addSource('trail', {
          type: 'geojson',
          data: { type: 'Feature', geometry: { type: 'LineString', coordinates: trailRef.current }, properties: {} },
        });
        map.addLayer({
          id: 'trail-line',
          type: 'line',
          source: 'trail',
          paint: { 'line-color': '#388eff', 'line-width': 4, 'line-opacity': 0.85 },
        });

        // Trek route if selected
        if (selectedTrek) {
          // Create route coordinates with intermediate waypoints
          // Since we only have basecamp and summit coordinates, we'll interpolate waypoints
          const routeCoords: [number, number][] = [];
          const numWaypoints = selectedTrek.route.length;
          
          for (let i = 0; i < numWaypoints; i++) {
            const progress = i / (numWaypoints - 1);
            const lat = selectedTrek.basecampLat + (selectedTrek.summitLat - selectedTrek.basecampLat) * progress;
            const lng = selectedTrek.basecampLng + (selectedTrek.summitLng - selectedTrek.basecampLng) * progress;
            routeCoords.push([lng, lat]);
          }
          
          map.addSource('trek-route', {
            type: 'geojson',
            data: { type: 'Feature', geometry: { type: 'LineString', coordinates: routeCoords }, properties: {} },
          });
          map.addLayer({
            id: 'trek-route-line',
            type: 'line',
            source: 'trek-route',
            paint: { 'line-color': selectedTrek.color, 'line-width': 3, 'line-dasharray': [6, 3], 'line-opacity': 0.7 },
          });

          // Add markers for each waypoint
          selectedTrek.route.forEach((stop, i) => {
            const progress = i / (selectedTrek.route.length - 1);
            const lat = selectedTrek.basecampLat + (selectedTrek.summitLat - selectedTrek.basecampLat) * progress;
            const lng = selectedTrek.basecampLng + (selectedTrek.summitLng - selectedTrek.basecampLng) * progress;
            
            const isStart = i === 0;
            const isEnd = i === selectedTrek.route.length - 1;
            
            const el = document.createElement('div');
            if (isStart) {
              el.style.cssText = 'width:16px;height:16px;border-radius:50%;background:#4ade80;border:3px solid #fff;box-shadow:0 2px 8px rgba(0,0,0,0.4)';
            } else if (isEnd) {
              el.style.cssText = `width:18px;height:18px;border-radius:50%;background:${selectedTrek.color};border:3px solid #fff;box-shadow:0 2px 10px rgba(0,0,0,0.5)`;
            } else {
              el.style.cssText = 'width:12px;height:12px;border-radius:50%;background:#5b6678;border:2px solid #fff;box-shadow:0 2px 6px rgba(0,0,0,0.3)';
            }
            
            new maplibregl.Marker({ element: el, anchor: 'center' })
              .setLngLat([lng, lat])
              .setPopup(new maplibregl.Popup({ offset: 14, closeButton: false }).setHTML(`<div style="font-size:11px;font-weight:600;color:#111">${i + 1}. ${stop}</div>`))
              .addTo(map);
          });
        }

        const el = createPulseMarker();
        const marker = new maplibregl.Marker({ element: el, anchor: 'center' })
          .setLngLat(center)
          .addTo(map);
        markerRef.current = marker;
        setReady(true);
      });

      mapRef.current = map;
    },
    [styleKey, selectedTrek],
  );

  useEffect(() => {
    // Start backend session (best-effort, ignore if not logged in / offline)
    if (authStore.access) {
      API.startSession().then((s) => { sessionIdRef.current = s.id; }).catch(() => {});
    }

    if (!navigator.geolocation) {
      setGeoError('Geolocation not supported');
      initMap(FALLBACK);
      return;
    }

    navigator.geolocation.getCurrentPosition(
      (p) => {
        const c: [number, number] = [p.coords.longitude, p.coords.latitude];
        trailRef.current = [c];
        setPos({ lng: c[0], lat: c[1] });
        setAltitude(p.coords.altitude);
        setAccuracy(p.coords.accuracy);
        initMap(c);
      },
      () => {
        setGeoError('Location access denied');
        initMap(FALLBACK);
      },
      { enableHighAccuracy: true, timeout: 10000 },
    );

    const id = navigator.geolocation.watchPosition(
      (p) => {
        const c: [number, number] = [p.coords.longitude, p.coords.latitude];
        setPos({ lng: c[0], lat: c[1] });
        setAccuracy(p.coords.accuracy);
        setSpeed(p.coords.speed);
        setAltitude(p.coords.altitude);
        setHeading(p.coords.heading);

        if (markerRef.current) {
          markerRef.current.setLngLat(c);
          if (p.coords.heading != null) {
            const arrow = markerRef.current.getElement().querySelector('.heading-arrow') as HTMLElement | null;
            if (arrow) {
              arrow.style.display = 'block';
              arrow.style.transform = `translateX(-50%) rotate(${p.coords.heading}deg)`;
            }
          }
        }

        const trail = trailRef.current;
        if (trail.length > 0) {
          const last = trail[trail.length - 1];
          const d = haversine(last, c);
          if (d > 2) {
            trail.push(c);
            setDistance((prev) => prev + d);
            const src = mapRef.current?.getSource('trail') as maplibregl.GeoJSONSource | undefined;
            src?.setData({ type: 'Feature', geometry: { type: 'LineString', coordinates: trail }, properties: {} });
          }
        }

        // Sync to backend every 10s
        const now = Date.now();
        if (sessionIdRef.current && now - lastSyncRef.current > 10000) {
          lastSyncRef.current = now;
          API.appendPoint(sessionIdRef.current, {
            lat: c[1], lng: c[0],
            altitude: p.coords.altitude ?? undefined,
            speed: p.coords.speed ?? undefined,
            heading: p.coords.heading ?? undefined,
            accuracy: p.coords.accuracy ?? undefined,
          }).catch(() => {});
        }

        // Check waypoint proximity
        if (selectedTrek && pos) {
          const waypoints = [
            { name: selectedTrek.route[0], lat: selectedTrek.basecampLat, lng: selectedTrek.basecampLng },
            { name: selectedTrek.route[selectedTrek.route.length - 1], lat: selectedTrek.summitLat, lng: selectedTrek.summitLng },
          ];
          const currentWp = waypoints[currentWaypointIndex];
          if (currentWp) {
            const dist = haversine([pos.lng, pos.lat], [currentWp.lng, currentWp.lat]);
            if (dist < 100 && currentWaypointIndex < waypoints.length - 1) {
              setCurrentWaypointIndex(currentWaypointIndex + 1);
              setWaypointNotification(`Approaching ${currentWp.name}`);
              setTimeout(() => setWaypointNotification(null), 5000);
            }
          }
        }
      },
      () => {},
      { enableHighAccuracy: true, maximumAge: 3000 },
    );
    watchIdRef.current = id;

    return () => {
      navigator.geolocation.clearWatch(id);
      if (sessionIdRef.current) {
        API.stopSession(sessionIdRef.current).catch(() => {});
      }
      mapRef.current?.remove();
      mapRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const iv = setInterval(() => setElapsed(Math.floor((Date.now() - startTime.current) / 1000)), 1000);
    return () => clearInterval(iv);
  }, []);

  const toggleStyle = () => {
    const next = styleKey === 'dark' ? 'light' : 'dark';
    setStyleKey(next);
    if (!containerRef.current) return;
    const oldMap = mapRef.current;
    const center: [number, number] = oldMap
      ? [oldMap.getCenter().lng, oldMap.getCenter().lat]
      : pos ? [pos.lng, pos.lat] : FALLBACK;
    if (oldMap) { oldMap.remove(); mapRef.current = null; }
    setReady(false);

    setTimeout(() => {
      if (!containerRef.current) return;
      const map = buildMap(containerRef.current, center, next);
      map.on('load', () => {
        map.addSource('trail', {
          type: 'geojson',
          data: { type: 'Feature', geometry: { type: 'LineString', coordinates: trailRef.current }, properties: {} },
        });
        map.addLayer({ id: 'trail-line', type: 'line', source: 'trail', paint: { 'line-color': '#388eff', 'line-width': 4, 'line-opacity': 0.85 } });
        const el = createPulseMarker();
        markerRef.current = new maplibregl.Marker({ element: el, anchor: 'center' }).setLngLat(center).addTo(map);
        setReady(true);
      });
      mapRef.current = map;
    }, 50);
  };

  const recenter = () => {
    if (!pos || !mapRef.current) return;
    mapRef.current.flyTo({ center: [pos.lng, pos.lat], zoom: 16, pitch: 40, bearing: 0, duration: 800 });
  };

  const fmtTime = (s: number) => {
    const m = Math.floor(s / 60);
    const h = Math.floor(m / 60);
    const rm = m % 60;
    return h > 0 ? `${h}h ${rm}m` : `${rm}m ${s % 60}s`;
  };

  const fmtDist = (m: number) => m >= 1000 ? `${(m / 1000).toFixed(2)} km` : `${Math.round(m)} m`;
  const fmtSpeed = (ms: number | null) => ms != null && ms > 0 ? `${(ms * 3.6).toFixed(1)} km/h` : '0.0 km/h';
  const fmtAlt = (a: number | null) => a != null ? `${Math.round(a)} m` : '—';

  const stats = [
    { label: 'DISTANCE', value: fmtDist(distance) },
    { label: 'SPEED', value: fmtSpeed(speed) },
    { label: 'TIME', value: fmtTime(elapsed) },
    { label: 'ALTITUDE', value: fmtAlt(altitude) },
    { label: 'ACCURACY', value: accuracy != null ? `±${Math.round(accuracy)}m` : '—' },
    { label: 'HEADING', value: heading != null ? `${Math.round(heading)}°` : '—' },
  ];

  const latStr = pos ? `${fmt(pos.lat, 4)}°${pos.lat >= 0 ? 'N' : 'S'}` : '—';
  const lngStr = pos ? `${fmt(pos.lng, 4)}°${pos.lng >= 0 ? 'E' : 'W'}` : '—';

  return (
    <div className="m-screen" style={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
      <div style={{ position: 'relative', flex: 1, minHeight: 0, background: '#0b141f' }}>
        <div ref={containerRef} style={{ width: '100%', height: '100%' }} />

        {!ready && (
          <div style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#0b141f', zIndex: 10 }}>
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 12 }}>
              <span style={{ width: 24, height: 24, border: '3px solid #1a2533', borderTopColor: '#388eff', borderRadius: '50%', display: 'inline-block', animation: 'mSpin 1s linear infinite' }} />
              <span style={{ color: '#5b6678', fontSize: 13 }}>
                {geoError ? geoError : 'Getting your location...'}
              </span>
            </div>
          </div>
        )}

        {/* GPS badge */}
        <div style={{ position: 'absolute', top: 12, left: 14, background: 'rgba(10,14,20,0.88)', backdropFilter: 'blur(8px)', border: '1px solid #1a2533', borderRadius: 12, padding: '8px 13px', zIndex: 5 }}>
          <p style={{ fontSize: 10, color: '#6b7689', margin: 0, letterSpacing: '0.05em' }}>LIVE GPS</p>
          <p className="tw-display" style={{ color: '#fff', fontSize: 12, fontWeight: 700, margin: '2px 0 0' }}>
            {latStr} {lngStr}
          </p>
        </div>

        {/* Tracking status */}
        <div style={{ position: 'absolute', top: 12, right: 54, background: trackingPaused ? 'rgba(245,158,11,0.16)' : 'rgba(34,211,107,0.16)', border: `1px solid ${trackingPaused ? '#6b4d1a' : '#1d6b3a'}`, borderRadius: 999, padding: '6px 12px', display: 'flex', alignItems: 'center', gap: 6, zIndex: 5 }}>
          <span style={{ width: 6, height: 6, borderRadius: '50%', background: trackingPaused ? '#f59e0b' : '#34d36b', animation: trackingPaused ? 'none' : 'mGlow 2s infinite' }} />
          <span style={{ fontSize: 11, fontWeight: 600, color: trackingPaused ? '#f5b53f' : '#7fe0a0' }}>
            {trackingPaused ? 'Paused' : 'Live'}
          </span>
        </div>

        {/* Waypoint notification */}
        {waypointNotification && (
          <div style={{ position: 'absolute', top: 70, left: 14, right: 14, background: 'rgba(56,142,255,0.16)', border: '1px solid rgba(56,142,255,0.3)', borderRadius: 12, padding: '10px 14px', zIndex: 5, display: 'flex', alignItems: 'center', gap: 8 }}>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#7fb4ff" strokeWidth={2}><path d="M12 2L2 7l10 5 10-5-10-5zM2 17l10 5 10-5M2 12l10 5 10-5" /></svg>
            <span style={{ color: '#7fb4ff', fontSize: 13, fontWeight: 600 }}>{waypointNotification}</span>
          </div>
        )}

        {/* Transport info button */}
        {selectedTrek && (
          <button 
            onClick={() => setShowTransport(!showTransport)}
            style={{ position: 'absolute', top: 12, right: 14, background: 'rgba(10,14,20,0.88)', backdropFilter: 'blur(8px)', border: '1px solid #1a2533', borderRadius: 10, padding: '8px 12px', display: 'flex', alignItems: 'center', gap: 6, zIndex: 5, cursor: 'pointer' }}
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#9fb0c6" strokeWidth={2}><rect x="3" y="3" width="18" height="18" rx="2" /><path d="M3 9h18M9 21V9" /></svg>
            <span style={{ fontSize: 11, fontWeight: 600, color: '#9fb0c6' }}>Transport</span>
          </button>
        )}

        {/* Transport info panel */}
        {showTransport && selectedTrek && (
          <div style={{ position: 'absolute', top: 54, right: 14, width: 220, background: 'rgba(10,14,20,0.95)', backdropFilter: 'blur(12px)', border: '1px solid #1a2533', borderRadius: 14, padding: 14, zIndex: 5, boxShadow: '0 8px 32px rgba(0,0,0,0.4)' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10 }}>
              <span style={{ fontSize: 12, fontWeight: 700, color: '#fff' }}>How to Reach</span>
              <button onClick={() => setShowTransport(false)} style={{ background: 'none', border: 'none', color: '#5b6678', cursor: 'pointer', padding: 0 }}>
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}><line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" /></svg>
              </button>
            </div>
            <div style={{ marginBottom: 8 }}>
              <p style={{ fontSize: 10, color: '#5b6678', margin: '0 0 4px' }}>NEAREST CITY</p>
              <p style={{ fontSize: 13, fontWeight: 600, color: '#fff', margin: 0 }}>{selectedTrek.nearestCity}</p>
            </div>
            <div style={{ marginBottom: 8 }}>
              <p style={{ fontSize: 10, color: '#5b6678', margin: '0 0 4px' }}>START POINT</p>
              <p style={{ fontSize: 13, fontWeight: 600, color: '#fff', margin: 0 }}>{selectedTrek.route[0]}</p>
            </div>
            <div style={{ marginBottom: 8 }}>
              <p style={{ fontSize: 10, color: '#5b6678', margin: '0 0 4px' }}>VEHICLE</p>
              <p style={{ fontSize: 12, color: '#aeb9c9', margin: 0 }}>Taxi/Shared cab from {selectedTrek.nearestCity}</p>
            </div>
            <div>
              <p style={{ fontSize: 10, color: '#5b6678', margin: '0 0 4px' }}>EST. TIME</p>
              <p style={{ fontSize: 12, color: '#aeb9c9', margin: 0 }}>4-6 hours drive</p>
            </div>
          </div>
        )}

        {geoError && (
          <div style={{ position: 'absolute', top: 50, left: 14, right: 14, background: 'rgba(239,68,68,0.14)', border: '1px solid rgba(239,68,68,0.3)', borderRadius: 10, padding: '8px 12px', zIndex: 5, display: 'flex', alignItems: 'center', gap: 8 }}>
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#fca5a5" strokeWidth={2}><circle cx="12" cy="12" r="10" /><line x1="15" y1="9" x2="9" y2="15" /><line x1="9" y1="9" x2="15" y2="15" /></svg>
            <span style={{ color: '#fca5a5', fontSize: 12 }}>
              {geoError} — allow location in your browser to see your real position
            </span>
          </div>
        )}

        {/* Style toggle */}
        <button onClick={toggleStyle} style={{ position: 'absolute', bottom: 14, left: 14, width: 40, height: 40, borderRadius: 10, background: 'rgba(10,14,20,0.88)', backdropFilter: 'blur(8px)', border: '1px solid #1a2533', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', zIndex: 5 }}>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#9fb0c6" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
            <polygon points="1 6 1 22 8 18 16 22 23 18 23 2 16 6 8 2 1 6" />
            <line x1="8" y1="2" x2="8" y2="18" /><line x1="16" y1="6" x2="16" y2="22" />
          </svg>
        </button>

        {/* Recenter */}
        <button onClick={recenter} style={{ position: 'absolute', bottom: 14, left: 62, width: 40, height: 40, borderRadius: 10, background: 'rgba(10,14,20,0.88)', backdropFilter: 'blur(8px)', border: '1px solid #1a2533', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', zIndex: 5 }}>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#9fb0c6" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
            <circle cx="12" cy="12" r="3" /><path d="M12 2v4M12 18v4M2 12h4M18 12h4" />
          </svg>
        </button>
      </div>

      {/* Bottom sheet */}
      <div style={{ background: '#0a0e14', borderRadius: '24px 24px 0 0', marginTop: -22, position: 'relative', padding: '14px 20px 10px', zIndex: 6, boxShadow: '0 -8px 30px rgba(0,0,0,0.4)' }}>
        <div style={{ width: 40, height: 4, background: '#2a3645', borderRadius: 999, margin: '0 auto  12px' }} />
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 }}>
          <h2 className="tw-display" style={{ color: '#fff', fontSize: 17, fontWeight: 700, margin: 0 }}>
            {selectedTrek ? selectedTrek.name : 'Live Tracking'}
          </h2>
          <span style={{ fontSize: 11, color: '#5b6678', fontWeight: 600 }}>{fmtDist(distance)} covered</span>
        </div>
        {selectedTrek && (
          <div style={{ background: 'rgba(56,142,255,0.08)', border: '1px solid rgba(56,142,255,0.2)', borderRadius: 10, padding: '10px 12px', marginBottom: 12 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#5fa0ff" strokeWidth={2}><path d="M12 2L2 7l10 5 10-5-10-5zM2 17l10 5 10-5M2 12l10 5 10-5" /></svg>
              <span style={{ fontSize: 12, color: '#7fb4ff', fontWeight: 600 }}>Route: {selectedTrek.route[0]} → {selectedTrek.route[selectedTrek.route.length - 1]}</span>
            </div>
          </div>
        )}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3,1fr)', gap: 8, marginBottom: 12 }}>
          {stats.map((t) => (
            <div key={t.label} style={{ background: '#0d131d', border: '1px solid #1a2533', borderRadius: 12, padding: '10px 11px' }}>
              <p style={{ fontSize: 9, color: '#5b6678', margin: 0, letterSpacing: '0.06em' }}>{t.label}</p>
              <p className="tw-display" style={{ color: '#fff', fontSize: 14, fontWeight: 700, margin: '2px 0 0' }}>{t.value}</p>
            </div>
          ))}
        </div>
        <div style={{ display: 'flex', gap: 10 }}>
          <button
            className="m-tap"
            onClick={() => setTrackingPaused(!trackingPaused)}
            style={{
              flex: 1,
              background: trackingPaused ? 'linear-gradient(135deg,#388eff,#1f63d6)' : '#0f1620',
              border: trackingPaused ? 'none' : '1px solid #223047',
              color: trackingPaused ? '#fff' : '#cdd8e8',
              borderRadius: 14,
              padding: 12,
              fontSize: 14,
              fontWeight: 600,
              cursor: 'pointer',
              fontFamily: 'inherit',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 8,
            }}
          >
            {trackingPaused ? (
              <><svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor"><polygon points="5 3 19 12 5 21 5 3" /></svg>Resume</>
            ) : (
              <><svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.5}><rect x="6" y="4" width="4" height="16" rx="1" /><rect x="14" y="4" width="4" height="16" rx="1" /></svg>Pause</>
            )}
          </button>
          <button
            className="m-tap"
            onClick={() => {
              if (sessionIdRef.current) {
                API.stopSession(sessionIdRef.current).catch(() => {});
                sessionIdRef.current = null;
              }
              showToast('Tracking stopped');
              setDistance(0);
              setElapsed(0);
              trailRef.current = [];
              setCurrentWaypointIndex(0);
            }}
            style={{
              flex: 1,
              background: 'linear-gradient(135deg,#ef4444,#b91c1c)',
              color: '#fff',
              border: 'none',
              borderRadius: 14,
              padding: 12,
              fontSize: 14,
              fontWeight: 600,
              cursor: 'pointer',
              fontFamily: 'inherit',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 8,
            }}
          >
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.5}><rect x="4" y="4" width="16" height="16" rx="2" /></svg>
            Stop
          </button>
        </div>
      </div>
    </div>
  );
}
