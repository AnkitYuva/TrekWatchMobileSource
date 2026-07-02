import { useEffect, useState } from 'react';
import { INDIAN_TREKS } from '../treks';
import { useApp } from '../state';
import { API } from '../api';

const FILTERS = ['All', 'Easy', 'Moderate', 'Hard', 'Expert'] as const;

const DIFF_COLORS: Record<string, { text: string; bg: string }> = {
  Easy: { text: '#4ade80', bg: 'rgba(34,197,94,0.15)' },
  Moderate: { text: '#5fa0ff', bg: 'rgba(56,142,255,0.15)' },
  Hard: { text: '#f5b53f', bg: 'rgba(245,158,11,0.15)' },
  Expert: { text: '#f87171', bg: 'rgba(239,68,68,0.15)' },
};

function normalizeApiTrek(t: any): typeof INDIAN_TREKS[number] {
  const diffMap: Record<string, typeof INDIAN_TREKS[number]['difficulty']> = {
    EASY: 'Easy', MODERATE: 'Moderate', HARD: 'Hard', EXPERT: 'Expert',
  };
  return {
    id: t.slug ?? t.id,
    name: t.name,
    region: t.region,
    state: t.state,
    difficulty: diffMap[t.difficulty] ?? t.difficulty,
    maxAltitude: t.maxAltitude,
    distance: typeof t.distanceKm === 'number' ? `${t.distanceKm} km` : (t.distance ?? ''),
    duration: t.durationDays ?? t.duration ?? '',
    bestSeason: t.bestSeason,
    basecampLat: t.basecampLat,
    basecampLng: t.basecampLng,
    summitLat: t.summitLat,
    summitLng: t.summitLng,
    emoji: t.emoji,
    color: t.color,
    gradient: t.gradient,
    overview: t.overview,
    route: t.route ?? [],
    prerequisites: t.prerequisites ?? [],
    essentialGear: t.essentialGear ?? [],
    fitnessLevel: t.fitnessLevel,
    permits: t.permits,
    nearestCity: t.nearestCity,
    nearestCityLat: t.nearestCityLat,
    nearestCityLng: t.nearestCityLng,
    highlights: t.highlights ?? [],
    warnings: t.warnings ?? [],
  };
}

export function TrekBrowse() {
  const { go, selectTrek } = useApp();
  const [filter, setFilter] = useState<string>('All');
  const [search, setSearch] = useState('');
  const [treks, setTreks] = useState<typeof INDIAN_TREKS>(INDIAN_TREKS);
  const [usingBackend, setUsingBackend] = useState(false);

  useEffect(() => {
    let cancelled = false;
    API.treks()
      .then((rows) => {
        if (cancelled || !rows?.length) return;
        setTreks(rows.map(normalizeApiTrek));
        setUsingBackend(true);
      })
      .catch(() => {});
    return () => { cancelled = true; };
  }, []);

  const filtered = treks.filter((t) => {
    if (filter !== 'All' && t.difficulty !== filter) return false;
    if (search && !t.name.toLowerCase().includes(search.toLowerCase()) && !t.state.toLowerCase().includes(search.toLowerCase())) return false;
    return true;
  });

  return (
    <div className="m-screen" style={{ padding: '6px 20px 20px', position: 'relative' }}>
      <div style={{ position: 'absolute', top: -40, right: -40, width: 200, height: 200, borderRadius: '50%', background: 'radial-gradient(circle, rgba(56,142,255,0.06) 0%, transparent 70%)', pointerEvents: 'none' }} />

      <button onClick={() => go('home')} style={{ background: 'none', border: 'none', color: '#5fa0ff', cursor: 'pointer', fontSize: 14, fontWeight: 600, padding: '6px 0 10px', display: 'flex', alignItems: 'center', gap: 5, fontFamily: 'inherit' }}>
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round"><path d="m15 18-6-6 6-6" /></svg>
        Home
      </button>

      <h1 className="tw-display" style={{ color: '#fff', fontSize: 23, fontWeight: 700, margin: '0 0 4px' }}>Explore Treks</h1>
      <p style={{ color: '#7c8799', fontSize: 13, margin: '0 0 16px' }}>
        {treks.length} treks across India · {usingBackend ? 'live from API' : 'offline catalog'}
      </p>

      {/* Search */}
      <div style={{ position: 'relative', marginBottom: 14 }}>
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#5b6678" strokeWidth={2} style={{ position: 'absolute', left: 14, top: '50%', transform: 'translateY(-50%)' }}><circle cx="11" cy="11" r="8" /><line x1="21" y1="21" x2="16.65" y2="16.65" /></svg>
        <input
          type="text"
          placeholder="Search by name or state..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          style={{ width: '100%', background: '#0d131d', border: '1px solid #1a2533', borderRadius: 13, padding: '12px 14px 12px 40px', fontSize: 14, color: '#fff', outline: 'none', boxSizing: 'border-box', fontFamily: 'inherit' }}
        />
      </div>

      {/* Filter chips */}
      <div style={{ display: 'flex', gap: 6, marginBottom: 18, overflowX: 'auto' }}>
        {FILTERS.map((f) => (
          <button
            key={f}
            onClick={() => setFilter(f)}
            style={{
              padding: '7px 14px',
              borderRadius: 999,
              border: 'none',
              fontSize: 12,
              fontWeight: 600,
              cursor: 'pointer',
              fontFamily: 'inherit',
              flexShrink: 0,
              background: filter === f ? 'rgba(56,142,255,0.2)' : 'rgba(255,255,255,0.04)',
              color: filter === f ? '#5fa0ff' : '#7c8799',
              transition: 'all .15s',
            }}
          >
            {f}
          </button>
        ))}
      </div>

      {/* Trek cards */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        {filtered.map((trek) => {
          const dc = DIFF_COLORS[trek.difficulty];
          return (
            <button
              key={trek.id}
              className="m-tap"
              onClick={() => selectTrek(trek.id)}
              style={{
                width: '100%',
                background: trek.gradient,
                border: `1px solid ${trek.color}22`,
                borderRadius: 18,
                padding: 16,
                cursor: 'pointer',
                fontFamily: 'inherit',
                textAlign: 'left',
                position: 'relative',
                overflow: 'hidden',
              }}
            >
              <div style={{ position: 'absolute', right: -20, top: -20, width: 100, height: 100, background: `radial-gradient(circle, ${trek.color}20, transparent 70%)` }} />

              <div style={{ display: 'flex', alignItems: 'flex-start', gap: 14 }}>
                <div style={{ fontSize: 28, lineHeight: 1, flexShrink: 0, marginTop: 2 }}>{trek.emoji}</div>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4 }}>
                    <h3 className="tw-display" style={{ color: '#fff', fontSize: 16, fontWeight: 700, margin: 0 }}>{trek.name}</h3>
                    <span style={{ fontSize: 10, fontWeight: 700, padding: '2px 8px', borderRadius: 999, background: dc.bg, color: dc.text, flexShrink: 0 }}>{trek.difficulty}</span>
                  </div>
                  <p style={{ color: '#8a97ab', fontSize: 12, margin: '0 0 8px' }}>{trek.state} · {trek.region}</p>
                  <div style={{ display: 'flex', gap: 16, flexWrap: 'wrap' }}>
                    <span style={{ fontSize: 11, color: '#aeb9c9' }}>⛰️ {trek.maxAltitude.toLocaleString()}m</span>
                    <span style={{ fontSize: 11, color: '#aeb9c9' }}>📏 {trek.distance}</span>
                    <span style={{ fontSize: 11, color: '#aeb9c9' }}>📅 {trek.duration}</span>
                  </div>
                  <p style={{ fontSize: 11, color: '#5b6678', margin: '6px 0 0' }}>Best: {trek.bestSeason}</p>
                </div>
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#3a4d62" strokeWidth={2.5} style={{ flexShrink: 0, marginTop: 6 }}><path d="m9 18 6-6-6-6" /></svg>
              </div>
            </button>
          );
        })}

        {filtered.length === 0 && (
          <div style={{ textAlign: 'center', padding: 40 }}>
            <p style={{ color: '#5b6678', fontSize: 14 }}>No treks found</p>
          </div>
        )}
      </div>
    </div>
  );
}
