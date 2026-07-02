import { AI_FACTORS, AI_RECS } from '../data';
import { useApp } from '../state';

/** Model output: CAUTION verdict on a Safe→Critical scale, factors, recommendations. */
export function AiRisk() {
  const { go } = useApp();
  return (
    <div className="m-screen" style={{ padding: '6px 20px 20px', position: 'relative' }}>
      {/* Decorative amber glow */}
      <div style={{ position: 'absolute', top: 60, right: -40, width: 200, height: 200, borderRadius: '50%', background: 'radial-gradient(circle, rgba(245,158,11,0.08) 0%, transparent 70%)', pointerEvents: 'none' }} />
      <div style={{ position: 'absolute', bottom: 100, left: -60, width: 180, height: 180, borderRadius: '50%', background: 'radial-gradient(circle, rgba(245,158,11,0.05) 0%, transparent 70%)', pointerEvents: 'none' }} />

      {/* Topo lines */}
      <svg viewBox="0 0 390 700" style={{ position: 'absolute', top: 0, left: 0, width: '100%', height: '100%', opacity: 0.06, pointerEvents: 'none' }}>
        <g fill="none" stroke="#f5b53f" strokeWidth="0.8">
          <path d="M-20 200 Q100 170 200 210 T420 190" />
          <path d="M-20 350 Q80 320 180 360 T420 340" />
          <path d="M-20 500 Q120 470 220 510 T420 490" />
        </g>
      </svg>

      <div style={{ position: 'relative' }}>
        {/* Back */}
        <button
          onClick={() => go('home')}
          style={{ background: 'none', border: 'none', color: '#5fa0ff', cursor: 'pointer', fontSize: 14, fontWeight: 600, padding: '6px 0 10px', display: 'flex', alignItems: 'center', gap: 5, fontFamily: 'inherit' }}
        >
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round"><path d="m15 18-6-6 6-6" /></svg>
          Home
        </button>

        <h1 className="tw-display" style={{ color: '#fff', fontSize: 23, fontWeight: 700, margin: '0 0 4px' }}>
          AI Risk Prediction
        </h1>
        <p style={{ color: '#7c8799', fontSize: 13, margin: '0 0 18px' }}>Hampta Pass · live model output</p>

        {/* Risk verdict card */}
        <div
          style={{
            background: 'linear-gradient(135deg,rgba(245,158,11,0.16),rgba(245,158,11,0.03))',
            border: '1px solid rgba(245,158,11,0.35)',
            borderRadius: 20,
            padding: 22,
            textAlign: 'center',
            marginBottom: 18,
            position: 'relative',
            overflow: 'hidden',
          }}
        >
          {/* Radial glow inside card */}
          <div style={{ position: 'absolute', top: '50%', left: '50%', transform: 'translate(-50%, -50%)', width: 160, height: 160, borderRadius: '50%', background: 'radial-gradient(circle, rgba(245,158,11,0.12) 0%, transparent 70%)' }} />
          <p style={{ fontSize: 12, fontWeight: 700, letterSpacing: '0.1em', color: '#caa15a', margin: '0 0 8px', position: 'relative' }}>
            PREDICTED RISK
          </p>
          <p className="tw-display" style={{ color: '#f5b53f', fontSize: 38, fontWeight: 800, margin: 0, letterSpacing: '-0.02em', position: 'relative' }}>
            CAUTION
          </p>
          <div style={{ display: 'flex', gap: 5, justifyContent: 'center', marginTop: 14, position: 'relative' }}>
            <span style={{ flex: 1, maxWidth: 60, height: 6, borderRadius: 999, background: '#22c55e' }} />
            <span style={{ flex: 1, maxWidth: 60, height: 6, borderRadius: 999, background: '#f59e0b' }} />
            <span style={{ flex: 1, maxWidth: 60, height: 6, borderRadius: 999, background: '#3b4658' }} />
            <span style={{ flex: 1, maxWidth: 60, height: 6, borderRadius: 999, background: '#3b4658' }} />
          </div>
          <div style={{ display: 'flex', gap: 5, justifyContent: 'center', marginTop: 6, fontSize: 10, color: '#7c8799', position: 'relative' }}>
            <span style={{ flex: 1, maxWidth: 60 }}>Safe</span>
            <span style={{ flex: 1, maxWidth: 60, color: '#f5b53f', fontWeight: 700 }}>Caution</span>
            <span style={{ flex: 1, maxWidth: 60 }}>High</span>
            <span style={{ flex: 1, maxWidth: 60 }}>Critical</span>
          </div>
        </div>

        <p className="tw-display" style={{ color: '#fff', fontSize: 15, fontWeight: 700, margin: '0 0 12px' }}>
          Contributing Factors
        </p>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10, marginBottom: 20 }}>
          {AI_FACTORS.map((f) => (
            <div
              key={f.label}
              style={{
                background: 'linear-gradient(180deg,#0d131d,#0b111a)',
                border: '1px solid #1a2533',
                borderRadius: 14,
                padding: '13px 15px',
                display: 'flex',
                alignItems: 'center',
                gap: 12,
              }}
            >
              <span style={{ width: 18, height: 18, flexShrink: 0 }}>{f.icon}</span>
              <div style={{ flex: 1 }}>
                <p style={{ color: '#dbe6f5', fontSize: 13, fontWeight: 600, margin: 0 }}>{f.label}</p>
                <p style={{ color: '#7c8799', fontSize: 11, margin: '1px 0 0' }}>{f.value}</p>
              </div>
              <span style={{ fontSize: 12, fontWeight: 700, color: f.color, padding: '3px 10px', borderRadius: 8, background: `${f.color}18` }}>{f.score}</span>
            </div>
          ))}
        </div>

        <p className="tw-display" style={{ color: '#fff', fontSize: 15, fontWeight: 700, margin: '0 0 12px' }}>
          Recommendations
        </p>
        <div style={{ background: 'linear-gradient(180deg,#0d131d,#0b111a)', border: '1px solid #1a2533', borderRadius: 16, padding: '6px 4px' }}>
          {AI_RECS.map((r, idx) => (
            <div key={r} style={{ display: 'flex', gap: 11, padding: '12px 14px', borderBottom: idx < AI_RECS.length - 1 ? '1px solid #141d29' : 'none' }}>
              <span style={{ width: 20, height: 20, borderRadius: 6, background: 'rgba(74,222,128,0.12)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0, marginTop: 1 }}>
                <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="#4ade80" strokeWidth={3}><path d="M20 6 9 17l-5-5" /></svg>
              </span>
              <span style={{ color: '#aeb9c9', fontSize: 13, lineHeight: 1.5 }}>{r}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
