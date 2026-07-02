import { useEffect, useState } from 'react';
import { ic, P } from '../icons';
import { QUICK_ACTIONS } from '../data';
import { useApp } from '../state';
import { INDIAN_TREKS } from '../treks';

const WMO_TEXT: Record<number, string> = {
  0: 'Clear sky', 1: 'Mostly clear', 2: 'Partly cloudy', 3: 'Overcast',
  45: 'Foggy', 48: 'Icy fog', 51: 'Light drizzle', 53: 'Drizzle', 55: 'Heavy drizzle',
  61: 'Light rain', 63: 'Rain', 65: 'Heavy rain',
  71: 'Light snow', 73: 'Snow', 75: 'Heavy snow',
  80: 'Showers', 81: 'Heavy showers', 95: 'Thunderstorm', 96: 'Storm + hail',
};

interface LiveWeather { temp: number; cond: string; windKmh: number; }

/** Greeting, active-trek hero, weather + AI risk cards, safety score, quick actions. */
export function Home() {
  const { go, user, hasActiveTrek, selectedTrekId } = useApp();
  const firstName = user?.name.split(' ')[0] ?? 'Trekker';
  const initials = user?.initials ?? '??';
  const activeTrek = hasActiveTrek && selectedTrekId
    ? INDIAN_TREKS.find((t) => t.id === selectedTrekId)
    : null;

  const [wx, setWx] = useState<LiveWeather | null>(null);
  useEffect(() => {
    const fetchWx = (lat: number, lng: number) => {
      fetch(`https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lng}&current=temperature_2m,weather_code,wind_speed_10m&timezone=auto`)
        .then((r) => r.json())
        .then((d) => {
          const c = d.current;
          setWx({
            temp: Math.round(c.temperature_2m),
            cond: WMO_TEXT[c.weather_code] ?? 'Unknown',
            windKmh: Math.round(c.wind_speed_10m),
          });
        })
        .catch(() => {});
    };
    if (!navigator.geolocation) { fetchWx(12.9716, 77.5946); return; }
    navigator.geolocation.getCurrentPosition(
      (p) => fetchWx(p.coords.latitude, p.coords.longitude),
      () => fetchWx(12.9716, 77.5946),
      { enableHighAccuracy: false, timeout: 6000 },
    );
  }, []);

  // Live safety score derived from the active trek's difficulty, altitude and
  // current weather. Only meaningful while a trek is active.
  const safety = (() => {
    if (!activeTrek) return null;
    let score = 100;
    const diffPenalty: Record<string, number> = { Easy: 5, Moderate: 15, Hard: 28, Expert: 40 };
    score -= diffPenalty[activeTrek.difficulty] ?? 15;
    if (activeTrek.maxAltitude >= 4800) score -= 22;
    else if (activeTrek.maxAltitude >= 4000) score -= 14;
    else if (activeTrek.maxAltitude >= 3500) score -= 7;
    if (wx) {
      if (wx.windKmh > 40) score -= 12;
      else if (wx.windKmh > 25) score -= 6;
      if (wx.temp <= -5) score -= 8;
      else if (wx.temp <= 2) score -= 4;
      const c = wx.cond.toLowerCase();
      if (c.includes('storm') || c.includes('heavy')) score -= 12;
      else if (c.includes('snow') || c.includes('rain')) score -= 6;
    }
    score = Math.max(15, Math.min(100, Math.round(score)));
    const band = score >= 75 ? 'Low risk' : score >= 55 ? 'Moderate risk' : score >= 35 ? 'High risk' : 'Severe risk';
    const barColor = score >= 75 ? '#22c55e' : score >= 55 ? '#f59e0b' : '#ef4444';
    const scoreColor = score >= 75 ? '#4ade80' : score >= 55 ? '#f5b53f' : '#fca5a5';
    const tip =
      score >= 75
        ? 'Conditions look favourable — keep the group within sight.'
        : score >= 55
        ? 'Stay roped near exposed sections; recheck weather before the pass.'
        : score >= 35
        ? 'Elevated risk — consider delaying the summit push.'
        : 'Severe risk — do not proceed without a guide; consider turning back.';
    return { score, band, barColor, scoreColor, tip };
  })();

  return (
    <div className="m-screen" style={{ padding: '6px 20px 20px', position: 'relative' }}>
      {/* Decorative background glow */}
      <div style={{ position: 'absolute', top: -60, right: -40, width: 220, height: 220, borderRadius: '50%', background: 'radial-gradient(circle, rgba(56,142,255,0.08) 0%, transparent 70%)', pointerEvents: 'none' }} />
      <div style={{ position: 'absolute', top: 200, left: -80, width: 200, height: 200, borderRadius: '50%', background: 'radial-gradient(circle, rgba(34,197,94,0.06) 0%, transparent 70%)', pointerEvents: 'none' }} />

      {/* Topographic lines */}
      <svg viewBox="0 0 390 700" style={{ position: 'absolute', top: 0, left: 0, width: '100%', height: '100%', opacity: 0.08, pointerEvents: 'none' }}>
        <g fill="none" stroke="#5fa0ff" strokeWidth="0.8">
          <path d="M-20 120 Q80 90 180 130 T390 100" />
          <path d="M-20 180 Q100 150 200 190 T420 160" />
          <path d="M-20 320 Q120 280 220 330 T420 300" />
          <path d="M-20 480 Q90 450 200 490 T420 460" />
        </g>
      </svg>

      <div style={{ position: 'relative' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 22 }}>
          <div>
            <p style={{ color: '#7c8799', fontSize: 13, margin: 0 }}>Good morning,</p>
            <h1
              className="tw-display"
              style={{ color: '#fff', fontSize: 23, fontWeight: 700, margin: '2px 0 0', letterSpacing: '-0.02em' }}
            >
              {firstName}
            </h1>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            {/* Notification bell */}
            <button
              className="m-tap"
              onClick={() => go('notifs')}
              style={{ background: 'rgba(255,255,255,0.06)', border: '1px solid rgba(255,255,255,0.1)', borderRadius: 12, width: 40, height: 40, display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', position: 'relative', padding: 0 }}
            >
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#9fb0c6" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
                <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9" />
                <path d="M13.73 21a2 2 0 0 1-3.46 0" />
              </svg>
              <span style={{ position: 'absolute', top: 6, right: 7, width: 8, height: 8, borderRadius: '50%', background: '#ef4444', border: '2px solid #0a0e14' }} />
            </button>
            {/* Avatar */}
            <div
              className="m-tap"
              onClick={() => go('profile')}
              style={{
                width: 44,
                height: 44,
                borderRadius: '50%',
                background: 'linear-gradient(135deg,#2b6,#194)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: '#fff',
                fontWeight: 700,
                fontSize: 15,
                cursor: 'pointer',
                border: '2px solid rgba(56,142,255,0.3)',
              }}
            >
              {initials}
            </div>
          </div>
        </div>

        {/* active trek hero — only shown if user has actually started a trek */}
        {activeTrek ? (
          <div
            className="m-tap"
            onClick={() => go('activeTrek')}
            style={{
              background: 'linear-gradient(135deg,#0e2742,#0c1422)',
              border: '1px solid #1d3a5c',
              borderRadius: 22,
              padding: 20,
              position: 'relative',
              overflow: 'hidden',
              marginBottom: 16,
              cursor: 'pointer',
            }}
          >
            <svg viewBox="0 0 350 120" style={{ position: 'absolute', bottom: 0, left: 0, width: '100%', height: 80, opacity: 0.12, pointerEvents: 'none' }}>
              <path d="M0 120 L60 70 L120 95 L180 40 L240 75 L300 30 L350 65 L350 120 Z" fill={activeTrek.color} />
            </svg>
            <div style={{ position: 'absolute', right: -30, top: -30, width: 170, height: 170, background: `radial-gradient(circle, ${activeTrek.color}33, transparent 70%)` }} />
            <div style={{ display: 'flex', alignItems: 'center', gap: 7, marginBottom: 8, position: 'relative' }}>
              <span style={{ width: 7, height: 7, borderRadius: '50%', background: '#34d36b', animation: 'mGlow 2s infinite' }} />
              <span style={{ fontSize: 11, fontWeight: 700, letterSpacing: '0.08em', color: '#7fe0a0' }}>
                ACTIVE TREK
              </span>
            </div>
            <h2 className="tw-display" style={{ color: '#fff', fontSize: 21, fontWeight: 700, margin: '0 0 14px', position: 'relative' }}>
              {activeTrek.name}
            </h2>
            <div style={{ display: 'flex', gap: 22, position: 'relative' }}>
              {[
                { label: 'ALTITUDE', value: `${activeTrek.maxAltitude.toLocaleString()} m` },
                { label: 'DISTANCE', value: activeTrek.distance },
                { label: 'DIFFICULTY', value: activeTrek.difficulty },
              ].map((s) => (
                <div key={s.label}>
                  <p style={{ fontSize: 11, color: '#7c8799', margin: 0 }}>{s.label}</p>
                  <p className="tw-display" style={{ color: '#fff', fontSize: 16, fontWeight: 700, margin: '2px 0 0' }}>
                    {s.value}
                  </p>
                </div>
              ))}
            </div>
          </div>
        ) : (
          <div
            className="m-tap"
            onClick={() => go('trekBrowse')}
            style={{
              background: 'linear-gradient(135deg,rgba(56,142,255,0.08),rgba(74,222,128,0.04))',
              border: '1px dashed rgba(56,142,255,0.35)',
              borderRadius: 22,
              padding: 22,
              position: 'relative',
              overflow: 'hidden',
              marginBottom: 16,
              cursor: 'pointer',
              textAlign: 'center',
            }}
          >
            <svg viewBox="0 0 350 120" style={{ position: 'absolute', bottom: 0, left: 0, width: '100%', height: 80, opacity: 0.08, pointerEvents: 'none' }}>
              <path d="M0 120 L60 70 L120 95 L180 40 L240 75 L300 30 L350 65 L350 120 Z" fill="#5fa0ff" />
            </svg>
            <div style={{ position: 'relative' }}>
              <div style={{ fontSize: 32, marginBottom: 6 }}>🏔️</div>
              <p className="tw-display" style={{ color: '#fff', fontSize: 17, fontWeight: 700, margin: '0 0 4px' }}>
                No active trek
              </p>
              <p style={{ color: '#8a97ab', fontSize: 13, margin: '0 0 12px' }}>
                Pick a trek from the 8 Himalayan routes to start your journey.
              </p>
              <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6, background: 'rgba(56,142,255,0.16)', border: '1px solid rgba(56,142,255,0.35)', color: '#7fb4ff', borderRadius: 999, padding: '7px 14px', fontSize: 12, fontWeight: 700 }}>
                Explore treks
                <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.5}><path d="m9 18 6-6-6-6" /></svg>
              </div>
            </div>
          </div>
        )}

        {/* AI risk + weather row */}
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, marginBottom: 16 }}>
          <div
            className="m-tap"
            onClick={() => go('weather')}
            style={{
              background: 'linear-gradient(160deg,#3d1a3a 0%,#7a2540 35%,#c1442a 75%,#f59e0b 100%)',
              border: '1px solid rgba(245,158,11,0.45)',
              borderRadius: 18,
              padding: 16,
              cursor: 'pointer',
              position: 'relative',
              overflow: 'hidden',
              minHeight: 120,
              boxShadow: '0 6px 24px rgba(122,37,64,0.35)',
            }}
          >
            {/* Sunset peaks scene */}
            <svg viewBox="0 0 160 120" preserveAspectRatio="xMidYMax slice" style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', pointerEvents: 'none' }}>
              <defs>
                <radialGradient id="hSun1" cx="78%" cy="62%" r="22%">
                  <stop offset="0%" stopColor="#fef3c7" stopOpacity="1" />
                  <stop offset="60%" stopColor="#f59e0b" stopOpacity="0.6" />
                  <stop offset="100%" stopColor="#f59e0b" stopOpacity="0" />
                </radialGradient>
                <radialGradient id="hSunHalo1" cx="78%" cy="62%" r="40%">
                  <stop offset="0%" stopColor="#fef3c7" stopOpacity="0.25" />
                  <stop offset="100%" stopColor="#f59e0b" stopOpacity="0" />
                </radialGradient>
              </defs>
              {/* Big diffuse halo behind the sun */}
              <circle cx="125" cy="74" r="44" fill="url(#hSunHalo1)" />
              {/* Sun core with breathing animation */}
              <circle cx="125" cy="74" r="22" fill="url(#hSun1)">
                <animate attributeName="r" values="22;25;22" dur="4s" repeatCount="indefinite" />
              </circle>
              {/* Wispy horizon cloud lines drifting */}
              <g fill="none" stroke="rgba(254,243,199,0.28)" strokeWidth="1" strokeLinecap="round">
                <path d="M5 50 Q40 47 80 50 T155 50">
                  <animate attributeName="d" dur="10s" repeatCount="indefinite"
                    values="M5 50 Q40 47 80 50 T155 50;M5 50 Q40 43 80 50 T155 50;M5 50 Q40 47 80 50 T155 50" />
                </path>
                <path d="M-5 60 Q35 56 80 60 T160 60">
                  <animate attributeName="d" dur="12s" repeatCount="indefinite"
                    values="M-5 60 Q35 56 80 60 T160 60;M-5 60 Q35 65 80 60 T160 60;M-5 60 Q35 56 80 60 T160 60" />
                </path>
              </g>
              {/* Far mountain range */}
              <path d="M0 105 L18 88 L38 96 L60 80 L82 92 L108 78 L132 88 L160 82 L160 120 L0 120 Z" fill="rgba(20,8,30,0.6)" />
              {/* Near mountain range */}
              <path d="M0 120 L25 100 L52 110 L80 92 L115 105 L145 95 L160 102 L160 120 Z" fill="rgba(8,3,15,0.85)" />
            </svg>

            <div style={{ position: 'relative', display: 'flex', alignItems: 'center', gap: 7, marginBottom: 10 }}>
              <span style={{ display: 'flex', width: 18, height: 18 }}>{ic(P.sun, '#fef3c7')}</span>
              <span style={{ fontSize: 12, color: '#fef3c7', fontWeight: 600 }}>Weather</span>
            </div>
            <p className="tw-display" style={{ position: 'relative', color: '#fff', fontSize: 26, fontWeight: 800, margin: 0, textShadow: '0 2px 12px rgba(0,0,0,0.5)' }}>
              {wx ? `${wx.temp}°C` : '— °C'}
            </p>
            <p style={{ position: 'relative', fontSize: 12, color: 'rgba(255,255,255,0.88)', margin: '3px 0 0', textShadow: '0 1px 4px rgba(0,0,0,0.4)' }}>
              {wx ? `${wx.cond} · ${wx.windKmh} km/h` : 'Loading…'}
            </p>
          </div>
          <div
            className="m-tap"
            onClick={() => go('ai')}
            style={{
              background: 'linear-gradient(180deg,#1f1408 0%,#3a1f02 50%,#1a0e02 100%)',
              border: '1px solid rgba(245,158,11,0.45)',
              borderRadius: 18,
              padding: 16,
              cursor: 'pointer',
              position: 'relative',
              overflow: 'hidden',
              minHeight: 120,
              boxShadow: '0 6px 24px rgba(58,31,2,0.4)',
            }}
          >
            {/* Storm alert scene */}
            <svg viewBox="0 0 160 120" preserveAspectRatio="xMidYMid slice" style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', pointerEvents: 'none' }}>
              <defs>
                <radialGradient id="riskGlow" cx="80%" cy="35%" r="40%">
                  <stop offset="0%" stopColor="#fbbf24" stopOpacity="0.35" />
                  <stop offset="100%" stopColor="#fbbf24" stopOpacity="0" />
                </radialGradient>
              </defs>
              {/* Background glow behind clouds */}
              <ellipse cx="125" cy="35" rx="55" ry="30" fill="url(#riskGlow)">
                <animate attributeName="opacity" values="0.8;1;0.8" dur="3s" repeatCount="indefinite" />
              </ellipse>
              {/* Upper cloud layer */}
              <path d="M0 35 Q25 28 50 33 Q75 22 105 30 Q135 25 160 32 L160 52 Q130 58 100 52 Q70 60 40 52 Q15 56 0 52 Z" fill="rgba(120,75,15,0.4)" />
              {/* Lower cloud layer */}
              <path d="M0 52 Q30 47 60 52 Q90 44 120 50 Q140 46 160 50 L160 65 Q120 70 90 65 Q60 70 30 65 Q15 67 0 64 Z" fill="rgba(80,50,8,0.55)" />
              {/* Rain streaks */}
              <g stroke="rgba(252,211,77,0.55)" strokeWidth="0.7" strokeLinecap="round" opacity="0.7">
                <line x1="25" y1="72" x2="22" y2="84">
                  <animate attributeName="opacity" values="0.7;0.2;0.7" dur="1.5s" repeatCount="indefinite" />
                </line>
                <line x1="45" y1="74" x2="42" y2="86">
                  <animate attributeName="opacity" values="0.4;0.8;0.4" dur="1.8s" repeatCount="indefinite" />
                </line>
                <line x1="68" y1="73" x2="65" y2="85">
                  <animate attributeName="opacity" values="0.7;0.3;0.7" dur="1.6s" repeatCount="indefinite" />
                </line>
                <line x1="92" y1="72" x2="89" y2="84">
                  <animate attributeName="opacity" values="0.5;0.8;0.5" dur="1.7s" repeatCount="indefinite" />
                </line>
                <line x1="115" y1="74" x2="112" y2="86">
                  <animate attributeName="opacity" values="0.7;0.2;0.7" dur="1.5s" repeatCount="indefinite" />
                </line>
                <line x1="138" y1="73" x2="135" y2="85">
                  <animate attributeName="opacity" values="0.4;0.7;0.4" dur="1.9s" repeatCount="indefinite" />
                </line>
              </g>
              {/* Lightning bolt */}
              <path d="M82 52 L74 75 L82 75 L76 92 L92 68 L84 68 Z" fill="#fcd34d" opacity="0.95">
                <animate attributeName="opacity" values="0.95;0.4;0.95;1;0.95" dur="3.5s" repeatCount="indefinite" />
              </path>
              <path d="M82 52 L74 75 L82 75 L76 92 L92 68 L84 68 Z" fill="none" stroke="#fef3c7" strokeWidth="0.6" opacity="0.6" />
              {/* Stars in dark sky */}
              <g fill="rgba(252,211,77,0.55)">
                <circle cx="20" cy="20" r="1" />
                <circle cx="50" cy="14" r="0.7" />
                <circle cx="140" cy="10" r="0.9" />
              </g>
            </svg>

            <div style={{ position: 'relative', display: 'flex', alignItems: 'center', gap: 7, marginBottom: 10 }}>
              <span style={{ display: 'flex', width: 18, height: 18 }}>{ic(P.alert, '#fbbf24')}</span>
              <span style={{ fontSize: 12, color: '#fbbf24', fontWeight: 600 }}>AI Risk</span>
            </div>
            <p className="tw-display" style={{ position: 'relative', color: '#fcd34d', fontSize: 22, fontWeight: 800, margin: 0, textShadow: '0 2px 12px rgba(0,0,0,0.5)' }}>
              Medium
            </p>
            <p style={{ position: 'relative', fontSize: 12, color: '#e5b87d', margin: '3px 0 0', textShadow: '0 1px 4px rgba(0,0,0,0.4)' }}>
              Wind + altitude flagged
            </p>
          </div>
        </div>

        {/* safety score bar — only meaningful with an active trek */}
        {safety && (
          <div
            style={{
              background: 'linear-gradient(180deg,#0d131d,#0b111a)',
              border: '1px solid #1a2533',
              borderRadius: 18,
              padding: 18,
              marginBottom: 16,
              position: 'relative',
              overflow: 'hidden',
            }}
          >
            <div style={{ position: 'absolute', bottom: -30, left: -30, width: 120, height: 120, borderRadius: '50%', background: `radial-gradient(circle, ${safety.barColor}22 0%, transparent 70%)` }} />
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 4 }}>
              <span className="tw-display" style={{ color: '#fff', fontSize: 15, fontWeight: 700 }}>
                Safety Score
              </span>
              <span className="tw-display" style={{ color: safety.scoreColor, fontSize: 18, fontWeight: 800 }}>
                {safety.score}<span style={{ color: '#5b6678', fontSize: 13, fontWeight: 600 }}>/100</span>
              </span>
            </div>
            <p style={{ color: safety.scoreColor, fontSize: 11, fontWeight: 700, margin: '0 0 10px' }}>{safety.band}</p>
            <div style={{ height: 9, background: '#16202e', borderRadius: 999, overflow: 'hidden', display: 'flex' }}>
              <div style={{ width: `${safety.score}%`, height: '100%', background: `linear-gradient(90deg,#22c55e,${safety.barColor})`, transition: 'width .4s' }} />
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 8 }}>
              <span style={{ fontSize: 11, color: '#6b7689' }}>{safety.tip}</span>
            </div>
          </div>
        )}

        {/* quick actions */}
        <p className="tw-display" style={{ color: '#fff', fontSize: 15, fontWeight: 700, margin: '0 0 12px' }}>
          Quick Actions
        </p>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4,1fr)', gap: 10 }}>
          {QUICK_ACTIONS.map((q) => (
            <div
              key={q.label}
              className="m-tap"
              onClick={() => go(q.to)}
              style={{
                background: 'linear-gradient(180deg,#0d131d,#0b111a)',
                border: '1px solid #1a2533',
                borderRadius: 16,
                padding: '14px 8px',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                gap: 8,
                cursor: 'pointer',
              }}
            >
              <span
                style={{
                  width: 38,
                  height: 38,
                  borderRadius: 12,
                  background: q.bg,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  padding: 9,
                }}
              >
                {q.icon}
              </span>
              <span style={{ fontSize: 11, color: '#aeb9c9', fontWeight: 500 }}>{q.label}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
