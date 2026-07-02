import { BackLink } from '../components/BackLink';
import { ELEVATION_POINTS, CURRENT_KM } from '../data';
import { useApp } from '../state';

const W = 330;
const H = 160;
const PAD_L = 36;
const PAD_R = 12;
const PAD_T = 12;
const PAD_B = 28;

const CHART_W = W - PAD_L - PAD_R;
const CHART_H = H - PAD_T - PAD_B;

const MIN_ALT = 1800;
const MAX_ALT = 4600;

function xFor(km: number) {
  const maxKm = ELEVATION_POINTS[ELEVATION_POINTS.length - 1].km;
  return PAD_L + (km / maxKm) * CHART_W;
}

function yFor(alt: number) {
  return PAD_T + CHART_H - ((alt - MIN_ALT) / (MAX_ALT - MIN_ALT)) * CHART_H;
}

/** SVG elevation profile chart with current position marker. */
export function Elevation() {
  const { go } = useApp();

  const area =
    `M ${xFor(ELEVATION_POINTS[0].km)} ${yFor(ELEVATION_POINTS[0].alt)} ` +
    ELEVATION_POINTS.slice(1).map((p) => `L ${xFor(p.km)} ${yFor(p.alt)}`).join(' ') +
    ` L ${xFor(ELEVATION_POINTS[ELEVATION_POINTS.length - 1].km)} ${PAD_T + CHART_H} L ${PAD_L} ${PAD_T + CHART_H} Z`;

  const curX = xFor(CURRENT_KM);
  const curAlt = ELEVATION_POINTS.find((p) => p.km === CURRENT_KM)?.alt ?? 4270;
  const curY = yFor(curAlt);

  const maxAlt = Math.max(...ELEVATION_POINTS.map((p) => p.alt));
  const peakPt = ELEVATION_POINTS.find((p) => p.alt === maxAlt)!;
  const peakX = xFor(peakPt.km);
  const peakY = yFor(peakPt.alt);

  const totalAscent = ELEVATION_POINTS.reduce((acc, p, i) => {
    if (i === 0) return acc;
    const diff = p.alt - ELEVATION_POINTS[i - 1].alt;
    return acc + (diff > 0 ? diff : 0);
  }, 0);
  const totalDescent = ELEVATION_POINTS.reduce((acc, p, i) => {
    if (i === 0) return acc;
    const diff = p.alt - ELEVATION_POINTS[i - 1].alt;
    return acc + (diff < 0 ? -diff : 0);
  }, 0);

  const altLabels = [2000, 2500, 3000, 3500, 4000, 4500];

  return (
    <div className="m-screen" style={{ padding: '6px 20px 20px' }}>
      <BackLink label="Home" onClick={() => go('home')} />
      <h1 className="tw-display" style={{ color: '#fff', fontSize: 23, fontWeight: 700, margin: '0 0 4px' }}>
        Elevation Profile
      </h1>
      <p style={{ color: '#7c8799', fontSize: 13, margin: '0 0 18px' }}>Hampta Pass Crossing · 26 km total</p>

      {/* Chart card */}
      <div style={{ background: '#0d131d', border: '1px solid #1a2533', borderRadius: 20, padding: '18px 16px 16px', marginBottom: 18 }}>
        <svg width="100%" viewBox={`0 0 ${W} ${H}`} style={{ overflow: 'visible' }}>
          {/* Y-axis grid lines + labels */}
          {altLabels.map((alt) => {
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

          {/* X-axis labels */}
          {ELEVATION_POINTS.filter((_, i) => i % 4 === 0).map((p) => (
            <text key={p.km} x={xFor(p.km)} y={PAD_T + CHART_H + 14} textAnchor="middle" fontSize={8} fill="#4a5568">
              {p.km}km
            </text>
          ))}

          {/* Completed portion fill */}
          {(() => {
            const completedPts = ELEVATION_POINTS.filter((p) => p.km <= CURRENT_KM);
            const cp = completedPts.map((p) => `${xFor(p.km)},${yFor(p.alt)}`).join(' ');
            const ca =
              `M ${xFor(completedPts[0].km)} ${yFor(completedPts[0].alt)} ` +
              completedPts.slice(1).map((p) => `L ${xFor(p.km)} ${yFor(p.alt)}`).join(' ') +
              ` L ${xFor(CURRENT_KM)} ${PAD_T + CHART_H} L ${PAD_L} ${PAD_T + CHART_H} Z`;
            return (
              <>
                <defs>
                  <linearGradient id="elevGradCompleted" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="rgba(56,142,255,0.45)" />
                    <stop offset="100%" stopColor="rgba(56,142,255,0.04)" />
                  </linearGradient>
                  <linearGradient id="elevGradAhead" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="rgba(56,142,255,0.15)" />
                    <stop offset="100%" stopColor="rgba(56,142,255,0.02)" />
                  </linearGradient>
                </defs>
                <path d={area} fill="url(#elevGradAhead)" />
                <path d={ca} fill="url(#elevGradCompleted)" />
                <polyline points={cp} fill="none" stroke="#388eff" strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round" />
              </>
            );
          })()}

          {/* Remaining route */}
          {(() => {
            const ahead = ELEVATION_POINTS.filter((p) => p.km >= CURRENT_KM);
            const ap = ahead.map((p) => `${xFor(p.km)},${yFor(p.alt)}`).join(' ');
            return (
              <polyline points={ap} fill="none" stroke="#2a3a5c" strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round" strokeDasharray="5 4" />
            );
          })()}

          {/* Peak label */}
          <circle cx={peakX} cy={peakY} r={4} fill="#f5b53f" stroke="#0d131d" strokeWidth={2} />
          <text x={peakX} y={peakY - 9} textAnchor="middle" fontSize={8} fill="#f5b53f" fontWeight="700">
            {maxAlt.toLocaleString()}m
          </text>

          {/* Current position */}
          <circle cx={curX} cy={curY} r={18} fill="rgba(56,142,255,0.2)" style={{ animation: 'mPing 2.4s ease-out infinite' }} />
          <circle cx={curX} cy={curY} r={7} fill="#388eff" stroke="#fff" strokeWidth={2.5} />
          <rect x={curX - 16} y={curY - 24} width={32} height={14} rx={5} fill="rgba(56,142,255,0.92)" />
          <text x={curX} y={curY - 13} textAnchor="middle" fontSize={7.5} fill="#fff" fontWeight="700">
            YOU
          </text>
        </svg>
      </div>

      {/* Stats */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2,1fr)', gap: 12, marginBottom: 16 }}>
        {[
          { label: 'CURRENT ALT', value: `${curAlt.toLocaleString()} m`, color: '#5fa0ff' },
          { label: 'PEAK ALT', value: `${maxAlt.toLocaleString()} m`, color: '#f5b53f' },
          { label: 'TOTAL ASCENT', value: `+${totalAscent.toLocaleString()} m`, color: '#4ade80' },
          { label: 'TOTAL DESCENT', value: `-${totalDescent.toLocaleString()} m`, color: '#fca5a5' },
        ].map((s) => (
          <div key={s.label} style={{ background: '#0d131d', border: '1px solid #1a2533', borderRadius: 14, padding: 14 }}>
            <p style={{ fontSize: 10, color: '#7c8799', margin: 0 }}>{s.label}</p>
            <p className="tw-display" style={{ color: s.color, fontSize: 18, fontWeight: 800, margin: '4px 0 0' }}>{s.value}</p>
          </div>
        ))}
      </div>

      {/* Waypoints */}
      <p className="tw-display" style={{ color: '#fff', fontSize: 15, fontWeight: 700, margin: '0 0 12px' }}>Key Waypoints</p>
      <div style={{ background: '#0d131d', border: '1px solid #1a2533', borderRadius: 16, padding: '4px 0' }}>
        {[
          { name: 'Jobra (trailhead)', km: 0, alt: '2,050 m', done: true },
          { name: 'Chika camp', km: 4, alt: '2,810 m', done: true },
          { name: 'Balu Ka Ghera', km: 10, alt: '3,610 m', done: true },
          { name: 'Hampta Pass ⛰️', km: 16, alt: '4,270 m', done: false },
          { name: 'Shea Goru', km: 20, alt: '3,400 m', done: false },
          { name: 'Chatru', km: 26, alt: '2,490 m', done: false },
        ].map((wp) => (
          <div key={wp.name} style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '11px 15px', borderBottom: '1px solid #141d29' }}>
            <span style={{
              width: 9, height: 9, borderRadius: '50%', flexShrink: 0,
              background: wp.done ? '#388eff' : '#2a3a5c',
              border: wp.done ? 'none' : '2px solid #2a3a5c',
            }} />
            <span style={{ flex: 1, color: wp.done ? '#dbe6f5' : '#5b6678', fontSize: 13 }}>{wp.name}</span>
            <span style={{ fontSize: 11, color: '#5b6678' }}>{wp.km} km</span>
            <span className="tw-display" style={{ fontSize: 12, color: '#7c8799', minWidth: 54, textAlign: 'right' }}>{wp.alt}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
