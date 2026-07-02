import { ADMIN_ALERTS, ADMIN_BARS, ADMIN_STATS } from '../data';
import { useApp } from '../state';

/** Admin overview: stat cards, weekly active-trek bar chart, emergency alerts. */
export function Admin() {
  const { go } = useApp();
  return (
    <div className="m-screen" style={{ padding: '6px 20px 20px', position: 'relative' }}>
      {/* Background glow */}
      <div style={{ position: 'absolute', top: -30, right: -40, width: 200, height: 200, borderRadius: '50%', background: 'radial-gradient(circle, rgba(56,142,255,0.06) 0%, transparent 70%)', pointerEvents: 'none' }} />

      {/* Topo lines */}
      <svg viewBox="0 0 390 700" style={{ position: 'absolute', top: 0, left: 0, width: '100%', height: '100%', opacity: 0.05, pointerEvents: 'none' }}>
        <g fill="none" stroke="#5fa0ff" strokeWidth="0.8">
          <path d="M-20 250 Q100 220 200 260 T420 240" />
          <path d="M-20 450 Q80 420 180 460 T420 440" />
        </g>
      </svg>

      <div style={{ position: 'relative' }}>
        {/* Back */}
        <button
          onClick={() => go('profile')}
          style={{ background: 'none', border: 'none', color: '#5fa0ff', cursor: 'pointer', fontSize: 14, fontWeight: 600, padding: '6px 0 10px', display: 'flex', alignItems: 'center', gap: 5, fontFamily: 'inherit' }}
        >
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round"><path d="m15 18-6-6 6-6" /></svg>
          Profile
        </button>

        <h1 className="tw-display" style={{ color: '#fff', fontSize: 23, fontWeight: 700, margin: '0 0 18px' }}>
          Admin Dashboard
        </h1>

        {/* Stats grid */}
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, marginBottom: 18 }}>
          {ADMIN_STATS.map((s) => (
            <div key={s.label} style={{ background: 'linear-gradient(180deg,#0d131d,#0b111a)', border: '1px solid #1a2533', borderRadius: 16, padding: 16, position: 'relative', overflow: 'hidden' }}>
              <div style={{ position: 'absolute', top: -15, right: -15, width: 50, height: 50, borderRadius: '50%', background: `radial-gradient(circle, ${s.color}12 0%, transparent 70%)` }} />
              <p style={{ fontSize: 12, color: '#7c8799', margin: '0 0 6px' }}>{s.label}</p>
              <div style={{ display: 'flex', alignItems: 'baseline', gap: 8 }}>
                <p className="tw-display" style={{ fontSize: 26, fontWeight: 800, margin: 0, color: s.color }}>
                  {s.value}
                </p>
                <span style={{ fontSize: 11, fontWeight: 700, color: s.trend === 'up' ? '#4ade80' : s.trend === 'down' ? '#f87171' : '#7c8799' }}>
                  {s.trendPct}
                </span>
              </div>
            </div>
          ))}
        </div>

        {/* Bar chart */}
        <div style={{ background: 'linear-gradient(180deg,#0d131d,#0b111a)', border: '1px solid #1a2533', borderRadius: 16, padding: 18, marginBottom: 18 }}>
          <p className="tw-display" style={{ color: '#fff', fontSize: 14, fontWeight: 700, margin: '0 0 16px' }}>
            Active Treks · This Week
          </p>
          <div style={{ display: 'flex', alignItems: 'flex-end', gap: 9, height: 110 }}>
            {ADMIN_BARS.map((b, i) => (
              <div
                key={i}
                style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 7, height: '100%', justifyContent: 'flex-end' }}
              >
                <div style={{ width: '100%', height: b.h, background: b.fill, borderRadius: '6px 6px 0 0', transition: 'height .3s' }} />
                <span style={{ fontSize: 10, color: '#6b7689' }}>{b.day}</span>
              </div>
            ))}
          </div>
        </div>

        <p className="tw-display" style={{ color: '#fff', fontSize: 15, fontWeight: 700, margin: '0 0 12px' }}>
          Emergency Alerts
        </p>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 11 }}>
          {ADMIN_ALERTS.map((a) => (
            <div key={a.user} style={{ background: a.bg, border: `1px solid ${a.border}`, borderRadius: 14, padding: 13, position: 'relative', overflow: 'hidden' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4 }}>
                <span style={{ width: 8, height: 8, borderRadius: '50%', background: a.dot, animation: a.dot === '#ef4444' ? 'mGlow 1.5s infinite' : 'none' }} />
                <span style={{ color: '#fff', fontSize: 13, fontWeight: 700 }}>{a.user}</span>
                <span style={{ marginLeft: 'auto', fontSize: 11, color: '#6b7689' }}>{a.time}</span>
              </div>
              <p style={{ color: '#aeb9c9', fontSize: 12, margin: 0, lineHeight: 1.5 }}>{a.text}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
