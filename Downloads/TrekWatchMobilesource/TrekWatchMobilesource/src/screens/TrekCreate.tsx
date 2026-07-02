import { Field } from '../components/Field';
import { ic, P } from '../icons';
import { DIFFICULTY_CHIPS } from '../data';
import { useApp } from '../state';

/** New-trek form: name, destination, dates, difficulty chips, route, AI gear tip. */
export function TrekCreate() {
  const { go, selectedDifficulty, setSelectedDifficulty, showToast } = useApp();
  return (
    <div className="m-screen" style={{ padding: '6px 20px 20px', position: 'relative' }}>
      {/* Decorative glow */}
      <div style={{ position: 'absolute', top: -20, left: -40, width: 200, height: 200, borderRadius: '50%', background: 'radial-gradient(circle, rgba(56,142,255,0.07) 0%, transparent 70%)', pointerEvents: 'none' }} />

      {/* Mountain silhouette */}
      <svg viewBox="0 0 390 700" preserveAspectRatio="xMidYMax slice" style={{ position: 'absolute', bottom: 0, left: 0, width: '100%', height: 200, opacity: 0.06, pointerEvents: 'none' }}>
        <path d="M0 700 L70 580 L150 640 L230 520 L310 600 L390 530 L390 700 Z" fill="#5fa0ff" />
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

        <h1 className="tw-display" style={{ color: '#fff', fontSize: 23, fontWeight: 700, margin: '0 0 18px' }}>
          Plan a New Trek
        </h1>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <Field label="Trek name" value="Roopkund Lake Trek" />
          <Field label="Destination" value="Uttarakhand · Mystery Lake" />
          <div style={{ display: 'flex', gap: 11 }}>
            <Field label="Start date" value="18 Sep 2026" wrapperStyle={{ flex: 1 }} />
            <Field label="End date" value="26 Sep 2026" wrapperStyle={{ flex: 1 }} />
          </div>
          <div>
            <label style={{ display: 'block', fontSize: 12, fontWeight: 600, color: '#9fb0c6', marginBottom: 9 }}>
              Difficulty
            </label>
            <div style={{ display: 'flex', gap: 8 }}>
              {DIFFICULTY_CHIPS.map((c) => {
                const active = selectedDifficulty === c.label;
                return (
                  <button
                    key={c.label}
                    className="m-tap"
                    onClick={() => setSelectedDifficulty(c.label)}
                    style={{
                      flex: 1,
                      textAlign: 'center',
                      fontSize: 13,
                      fontWeight: 600,
                      padding: '10px 0',
                      borderRadius: 11,
                      cursor: 'pointer',
                      background: active ? 'rgba(56,142,255,0.18)' : '#0f1620',
                      border: `1px solid ${active ? 'rgba(56,142,255,0.5)' : '#223047'}`,
                      color: active ? '#5fa0ff' : '#aeb9c9',
                      transition: 'background .15s, border-color .15s, color .15s',
                      fontFamily: 'inherit',
                    }}
                  >
                    {c.label}
                  </button>
                );
              })}
            </div>
          </div>
          <Field label="Route / trail" value="Lohajung → Bedni Bugyal → Bhagwabasa" />

          {/* AI suggestion */}
          <div style={{ background: 'linear-gradient(135deg, rgba(56,142,255,0.08), rgba(56,142,255,0.02))', border: '1px solid rgba(56,142,255,0.25)', borderRadius: 13, padding: 13, display: 'flex', gap: 10, position: 'relative', overflow: 'hidden' }}>
            <div style={{ position: 'absolute', top: -20, right: -20, width: 60, height: 60, borderRadius: '50%', background: 'radial-gradient(circle, rgba(56,142,255,0.1) 0%, transparent 70%)' }} />
            <span style={{ width: 18, height: 18, flexShrink: 0, marginTop: 1 }}>{ic(P.cpu, '#5fa0ff')}</span>
            <p style={{ fontSize: 12, color: '#9fc6ff', margin: 0, lineHeight: 1.5 }}>
              AI suggests carrying crampons — snow expected above 4,800 m on the summit push.
            </p>
          </div>

          <button
            className="m-tap"
            onClick={() => { showToast('Trek created!'); go('home'); }}
            style={{
              width: '100%',
              background: 'linear-gradient(135deg,#388eff,#1f63d6)',
              color: '#fff',
              border: 'none',
              borderRadius: 15,
              padding: 16,
              fontSize: 16,
              fontWeight: 700,
              cursor: 'pointer',
              fontFamily: 'inherit',
            }}
          >
            Create Trek
          </button>
        </div>
      </div>
    </div>
  );
}
