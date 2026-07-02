import { BackLink } from '../components/BackLink';
import { useApp } from '../state';
import { INDIAN_TREKS } from '../treks';

const W = 330;
const H = 160;
const PAD_L = 36;
const PAD_R = 12;
const PAD_T = 16;
const PAD_B = 28;

const CHART_W = W - PAD_L - PAD_R;
const CHART_H = H - PAD_T - PAD_B;

function parseAltitude(label: string): number | null {
  const m = label.match(/(\d[\d,]*)\s*m\)?/);
  if (!m) return null;
  return parseInt(m[1].replace(/,/g, ''), 10);
}

function trimLabel(label: string): string {
  return label.replace(/\s*\([^)]*\)\s*$/, '').trim();
}

function parseDistanceKm(distance: string): number {
  const m = distance.match(/([\d.]+)/);
  return m ? parseFloat(m[1]) : 20;
}

/** Elevation profile chart derived from the ACTIVE trek's route. */
export function Elevation() {
  const { go, hasActiveTrek, selectedTrekId } = useApp();

  const trek = hasActiveTrek && selectedTrekId
    ? INDIAN_TREKS.find((t) => t.id === selectedTrekId)
    : null;

  // ---------- Empty state — no active trek ----------
  if (!trek) {
    return (
      <div className="m-screen" style={{ padding: '6px 20px 20px' }}>
        <BackLink label="Home" onClick={() => go('home')} />
        <h1 className="tw-display" style={{ color: '#fff', fontSize: 23, fontWeight: 700, margin: '0 0 4px' }}>
          Elevation Profile
        </h1>
        <p style={{ color: '#7c8799', fontSize: 13, margin: '0 0 24px' }}>
          Shows the altitude curve of your active trek.
        </p>
        <div
          className="m-tap"
          onClick={() => go('trekBrowse')}
          style={{ background: 'linear-gradient(135deg,rgba(56,142,255,0.08),rgba(74,222,128,0.04))', border: '1px dashed rgba(56,142,255,0.35)', borderRadius: 20, padding: 28, textAlign: 'center', cursor: 'pointer' }}
        >
          <div style={{ fontSize: 34, marginBottom: 8 }}>📈</div>
          <p className="tw-display" style={{ color: '#fff', fontSize: 16, fontWeight: 700, margin: '0 0 6px' }}>
            No active trek
          </p>
          <p style={{ color: '#8a97ab', fontSize: 13, margin: '0 0 14px', lineHeight: 1.5 }}>
            Start a trek to see its full elevation curve, total ascent and stage-by-stage waypoints.
          </p>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, background: 'rgba(56,142,255,0.16)', border: '1px solid rgba(56,142,255,0.35)', color: '#7fb4ff', borderRadius: 999, padding: '7px 14px', fontSize: 12, fontWeight: 700 }}>
            Explore treks
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.5}><path d="m9 18 6-6-6-6" /></svg>
          </span>
        </div>
      </div>
    );
  }

  // ---------- Build waypoints from the trek route ----------
  const totalKm = parseDistanceKm(trek.distance);
  const waypoints = trek.route
    .map((raw, i) => ({
      name: trimLabel(raw),
      alt: parseAltitude(raw),
      isEnd: i === trek.route.length - 1,
      isStart: i === 0,
    }))
    .filter((w): w is { name: string; alt: number; isEnd: boolean; isStart: boolean } => w.alt != null)
    .map((w, i, arr) => ({
      ...w,
      km: Math.round((i / Math.max(1, arr.length - 1)) * totalKm * 10) / 10,
    }));

  // Not enough altitude data for a chart — waypoint list only
  const chartable = waypoints.length >= 2;

  const alts = waypoints.map((w) => w.alt);
  const minAlt = chartable ? Math.min(...alts) : 0;
  const maxAlt = chartable ? Math.max(...alts) : 0;
  // Pad the vertical scale ~10% so the line doesn't kiss the frame.
  const altSpan = Math.max(200, maxAlt - minAlt);
  const yMin = minAlt - altSpan * 0.08;
  const yMax = maxAlt + altSpan * 0.12;

  const xFor = (km: number) => PAD_L + (km / totalKm) * CHART_W;
  const yFor = (alt: number) => PAD_T + CHART_H - ((alt - yMin) / (yMax - yMin)) * CHART_H;

  const peak = chartable ? waypoints.reduce((a, b) => (b.alt > a.alt ? b : a)) : null;

  const totalAscent = waypoints.reduce((acc, w, i) => {
    if (i === 0) return acc;
    const d = w.alt - waypoints[i - 1].alt;
    return acc + (d > 0 ? d : 0);
  }, 0);
  const totalDescent = waypoints.reduce((acc, w, i) => {
    if (i === 0) return acc;
    const d = w.alt - waypoints[i - 1].alt;
    return acc + (d < 0 ? -d : 0);
  }, 0);

  // Y-axis grid: 4 evenly spaced altitude labels
  const gridAlts = [0, 1, 2, 3].map((i) => Math.round((yMin + ((yMax - yMin) * (i + 0.5)) / 4) / 50) * 50);

  const line = waypoints.map((w) => `${xFor(w.km)},${yFor(w.alt)}`).join(' ');
  const area =
    `M ${xFor(waypoints[0]?.km ?? 0)} ${yFor(waypoints[0]?.alt ?? 0)} ` +
    waypoints.slice(1).map((w) => `L ${xFor(w.km)} ${yFor(w.alt)}`).join(' ') +
    ` L ${xFor(waypoints[waypoints.length - 1]?.km ?? totalKm)} ${PAD_T + CHART_H} L ${PAD_L} ${PAD_T + CHART_H} Z`;

  return (
    <div className="m-screen" style={{ padding: '6px 20px 20px' }}>
      <BackLink label="Home" onClick={() => go('home')} />
      <h1 className="tw-display" style={{ color: '#fff', fontSize: 23, fontWeight: 700, margin: '0 0 4px' }}>
        Elevation Profile
      </h1>
      <p style={{ color: '#7c8799', fontSize: 13, margin: '0 0 18px' }}>
        {trek.emoji} {trek.name} · {trek.distance} total
      </p>

      {/* Chart card */}
      {chartable ? (
        <div style={{ background: '#0d131d', border: '1px solid #1a2533', borderRadius: 20, padding: '18px 16px 16px', marginBottom: 18 }}>
          <svg width="100%" viewBox={`0 0 ${W} ${H}`} style={{ overflow: 'visible' }}>
            <defs>
              <linearGradient id="elevGradDyn" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor={trek.color} stopOpacity="0.4" />
                <stop offset="100%" stopColor={trek.color} stopOpacity="0.03" />
              </linearGradient>
            </defs>

            {/* Y-axis grid lines + labels */}
            {gridAlts.map((alt) => {
              const y = yFor(alt);
              if (y < PAD_T - 4 || y > PAD_T + CHART_H + 4) return null;
              return (
                <g key={alt}>
                  <line x1={PAD_L} y1={y} x2={W - PAD_R} y2={y} stroke="#1a2533" strokeWidth={1} />
                  <text x={PAD_L - 4} y={y + 4} textAnchor="end" fontSize={8} fill="#4a5568">
                    {alt >= 1000 ? `${(alt / 1000).toFixed(1)}k` : alt}
                  </text>
                </g>
              );
            })}

            {/* X-axis labels — start, middle, end */}
            {[0, totalKm / 2, totalKm].map((km) => (
              <text key={km} x={xFor(km)} y={PAD_T + CHART_H + 14} textAnchor="middle" fontSize={8} fill="#4a5568">
                {Math.round(km)}km
              </text>
            ))}

            {/* Filled profile + line */}
            <path d={area} fill="url(#elevGradDyn)" />
            <polyline points={line} fill="none" stroke={trek.color} strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round" />

            {/* Waypoint dots */}
            {waypoints.map((w) => (
              <circle key={w.name} cx={xFor(w.km)} cy={yFor(w.alt)} r={3} fill="#0d131d" stroke={trek.color} strokeWidth={2} />
            ))}

            {/* Peak marker */}
            {peak && (
              <>
                <circle cx={xFor(peak.km)} cy={yFor(peak.alt)} r={5} fill="#f5b53f" stroke="#0d131d" strokeWidth={2} />
                <text x={xFor(peak.km)} y={yFor(peak.alt) - 9} textAnchor="middle" fontSize={8} fill="#f5b53f" fontWeight="700">
                  {peak.alt.toLocaleString()}m
                </text>
              </>
            )}

            {/* Trail start marker */}
            <circle cx={xFor(waypoints[0].km)} cy={yFor(waypoints[0].alt)} r={6} fill="#4ade80" stroke="#fff" strokeWidth={2} />
            <text x={xFor(waypoints[0].km) + 2} y={yFor(waypoints[0].alt) - 10} textAnchor="start" fontSize={7.5} fill="#4ade80" fontWeight="700">
              START
            </text>
          </svg>
        </div>
      ) : (
        <div style={{ background: '#0d131d', border: '1px solid #1a2533', borderRadius: 16, padding: 18, marginBottom: 18 }}>
          <p style={{ color: '#7c8799', fontSize: 13, margin: 0, lineHeight: 1.5 }}>
            This trek's route doesn't include enough altitude data for a chart — the stage list below still shows every waypoint.
          </p>
        </div>
      )}

      {/* Stats */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2,1fr)', gap: 12, marginBottom: 16 }}>
        {[
          { label: 'START ALT', value: chartable ? `${waypoints[0].alt.toLocaleString()} m` : '—', color: '#4ade80' },
          { label: 'PEAK ALT', value: `${trek.maxAltitude.toLocaleString()} m`, color: '#f5b53f' },
          { label: 'TOTAL ASCENT', value: chartable ? `+${totalAscent.toLocaleString()} m` : '—', color: '#4ade80' },
          { label: 'TOTAL DESCENT', value: chartable ? `-${totalDescent.toLocaleString()} m` : '—', color: '#fca5a5' },
        ].map((s) => (
          <div key={s.label} style={{ background: '#0d131d', border: '1px solid #1a2533', borderRadius: 14, padding: 14 }}>
            <p style={{ fontSize: 10, color: '#7c8799', margin: 0 }}>{s.label}</p>
            <p className="tw-display" style={{ color: s.color, fontSize: 18, fontWeight: 800, margin: '4px 0 0' }}>{s.value}</p>
          </div>
        ))}
      </div>

      {/* Waypoints — every route stage, altitude when known */}
      <p className="tw-display" style={{ color: '#fff', fontSize: 15, fontWeight: 700, margin: '0 0 12px' }}>Key Waypoints</p>
      <div style={{ background: '#0d131d', border: '1px solid #1a2533', borderRadius: 16, padding: '4px 0' }}>
        {trek.route.map((raw, i) => {
          const alt = parseAltitude(raw);
          const label = trimLabel(raw);
          const isPeakStop = alt != null && alt === trek.maxAltitude;
          const km = waypoints.find((w) => w.name === label)?.km;
          return (
            <div key={`${label}-${i}`} style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '11px 15px', borderBottom: i < trek.route.length - 1 ? '1px solid #141d29' : 'none' }}>
              <span style={{
                width: 9, height: 9, borderRadius: '50%', flexShrink: 0,
                background: i === 0 ? '#4ade80' : isPeakStop ? '#f5b53f' : trek.color,
                opacity: i === 0 || isPeakStop ? 1 : 0.6,
              }} />
              <span style={{ flex: 1, color: '#dbe6f5', fontSize: 13 }}>
                {label}{isPeakStop ? ' ⛰️' : ''}
              </span>
              {km != null && <span style={{ fontSize: 11, color: '#5b6678' }}>{km} km</span>}
              <span className="tw-display" style={{ fontSize: 12, color: '#7c8799', minWidth: 54, textAlign: 'right' }}>
                {alt != null ? `${alt.toLocaleString()} m` : '—'}
              </span>
            </div>
          );
        })}
      </div>

      {/* AMS advisory when the trek goes high */}
      {trek.maxAltitude >= 3500 && (
        <div style={{ background: 'rgba(245,158,11,0.08)', border: '1px solid rgba(245,158,11,0.25)', borderRadius: 14, padding: 13, marginTop: 14, display: 'flex', gap: 10 }}>
          <span style={{ fontSize: 16, flexShrink: 0 }}>⚠️</span>
          <p style={{ color: '#caa15a', fontSize: 12, margin: 0, lineHeight: 1.5 }}>
            This trek reaches {trek.maxAltitude.toLocaleString()} m. Ascend gradually, hydrate every 30 minutes, and watch for AMS symptoms above 3,500 m.
          </p>
        </div>
      )}
    </div>
  );
}
