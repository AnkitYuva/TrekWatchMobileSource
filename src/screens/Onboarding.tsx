import { ic } from '../icons';
import { ONBOARDING } from '../data';
import { useApp } from '../state';

/** Three swipeable intro slides with progress dots; Skip jumps to Login. */
export function Onboarding() {
  const { go, onboardIdx, setOnboardIdx } = useApp();
  const current = ONBOARDING[onboardIdx];
  const isLast = onboardIdx === ONBOARDING.length - 1;

  const next = () => {
    if (isLast) go('login');
    else setOnboardIdx(onboardIdx + 1);
  };

  return (
    <div
      className="m-screen"
      style={{ flex: 1, position: 'relative', overflow: 'hidden', display: 'flex', flexDirection: 'column' }}
    >
      {/* Purple gradient background */}
      <div
        style={{
          position: 'absolute',
          inset: 0,
          background: 'radial-gradient(120% 70% at 50% 20%, #2d1b4e 0%, #120a24 60%, #0a0710 100%)',
        }}
      />
      {/* Decorative glow */}
      <div style={{ position: 'absolute', top: '25%', left: '50%', transform: 'translateX(-50%)', width: 240, height: 240, borderRadius: '50%', background: 'radial-gradient(circle, rgba(168,85,247,0.1) 0%, transparent 70%)', pointerEvents: 'none' }} />

      <div
        style={{
          position: 'relative',
          flex: 1,
          display: 'flex',
          flexDirection: 'column',
          padding: '20px 28px 30px',
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
          <span
            className="m-tap"
            onClick={() => go('login')}
            style={{ color: '#b8a3d4', fontSize: 14, fontWeight: 600, cursor: 'pointer' }}
          >
            Skip
          </span>
        </div>
        <div
          style={{
            flex: 1,
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            textAlign: 'center',
            gap: 22,
          }}
        >
          <div
            style={{
              width: 120,
              height: 120,
              borderRadius: 34,
              background: 'rgba(168,85,247,0.08)',
              border: '1px solid rgba(168,85,247,0.2)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              padding: 32,
              boxShadow: '0 8px 32px rgba(168,85,247,0.12)',
            }}
          >
            {ic(current.icon, current.color)}
          </div>
          <h1
            className="tw-display"
            style={{ color: '#fff', fontSize: 27, fontWeight: 800, margin: 0, letterSpacing: '-0.02em' }}
          >
            {current.title}
          </h1>
          <p style={{ color: '#b8a3d4', fontSize: 15, lineHeight: 1.6, margin: 0, maxWidth: 300 }}>{current.text}</p>
        </div>
        <div style={{ display: 'flex', justifyContent: 'center', gap: 7, marginBottom: 24 }}>
          {ONBOARDING.map((_, i) => (
            <span
              key={i}
              style={{
                width: i === onboardIdx ? 22 : 7,
                height: 7,
                borderRadius: 999,
                background: i === onboardIdx ? '#a855f7' : '#3a2a55',
                transition: 'all .25s',
              }}
            />
          ))}
        </div>
        <button
          className="m-tap"
          onClick={next}
          style={{
            width: '100%',
            background: 'linear-gradient(135deg, #a855f7, #7c3aed)',
            color: '#fff',
            border: 'none',
            borderRadius: 15,
            padding: 16,
            fontSize: 16,
            fontWeight: 700,
            cursor: 'pointer',
            fontFamily: 'inherit',
            boxShadow: '0 4px 24px rgba(168,85,247,0.35)',
          }}
        >
          Continue
        </button>
      </div>
    </div>
  );
}
