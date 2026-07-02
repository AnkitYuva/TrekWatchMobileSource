import { useApp } from '../state';

/** Branded splash screen — tap anywhere to advance to onboarding. */
export function Splash() {
  const { go } = useApp();
  return (
    <div
      className="m-screen m-tap"
      onClick={() => go('onboarding')}
      style={{ flex: 1, position: 'relative', cursor: 'pointer', overflow: 'hidden' }}
    >
      {/* Purple gradient background */}
      <div
        style={{
          position: 'absolute',
          inset: 0,
          background: 'radial-gradient(120% 80% at 50% 35%, #2d1b4e 0%, #120a24 55%, #0a0710 100%)',
        }}
      />

      {/* Decorative glows */}
      <div style={{ position: 'absolute', top: '20%', left: '50%', transform: 'translateX(-50%)', width: 280, height: 280, borderRadius: '50%', background: 'radial-gradient(circle, rgba(168,85,247,0.12) 0%, transparent 70%)', pointerEvents: 'none' }} />
      <div style={{ position: 'absolute', bottom: '25%', left: '-10%', width: 200, height: 200, borderRadius: '50%', background: 'radial-gradient(circle, rgba(251,191,36,0.06) 0%, transparent 70%)', pointerEvents: 'none' }} />

      <svg
        viewBox="0 0 390 800"
        preserveAspectRatio="xMidYMid slice"
        style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', opacity: 0.45 }}
      >
        {/* Topo lines */}
        <g fill="none" stroke="rgba(168,85,247,0.18)" strokeWidth="1">
          <path d="M-20 500 Q80 460 180 500 T420 480" />
          <path d="M-20 550 Q100 510 200 550 T420 530" />
          <path d="M-20 600 Q120 560 240 600 T420 580" />
        </g>
        <g fill="none" stroke="rgba(251,191,36,0.1)" strokeWidth="0.8">
          <path d="M-20 530 Q140 490 260 530 T420 510" />
        </g>
        {/* Mountain back */}
        <path
          d="M-20 640 L90 440 L170 520 L250 370 L330 480 L420 410 L440 800 L-20 800 Z"
          fill="rgba(30,15,55,0.7)"
          stroke="rgba(168,85,247,0.25)"
          strokeWidth="1.4"
        />
        {/* Mountain front */}
        <path
          d="M-20 700 L80 560 L180 640 L280 500 L380 600 L440 540 L440 800 L-20 800 Z"
          fill="rgba(15,8,32,0.9)"
          stroke="rgba(251,191,36,0.16)"
          strokeWidth="1.2"
        />
        {/* Golden peak highlights */}
        <g fill="none" stroke="rgba(251,191,36,0.35)" strokeWidth="1.5" strokeLinecap="round">
          <path d="M247 370 L257 385" />
          <path d="M252 370 L262 390" />
          <path d="M88 440 L96 455" />
        </g>
      </svg>

      <div
        style={{
          position: 'relative',
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 18,
        }}
      >
        <div
          style={{
            width: 78,
            height: 78,
            borderRadius: 22,
            background: 'linear-gradient(135deg, #a855f7, #7c3aed)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            boxShadow: '0 16px 40px rgba(168,85,247,0.4)',
          }}
        >
          <svg width="44" height="44" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth={2.2} strokeLinejoin="round">
            <path d="m3 20 6-11 4 6 2-3 6 8z" />
          </svg>
        </div>
        <span className="tw-display" style={{ color: '#fff', fontWeight: 800, fontSize: 28, letterSpacing: '-0.02em' }}>
          TrekWatch <span style={{ color: '#fbbf24' }}>Pro</span>
        </span>
        <span style={{ color: '#b8a3d4', fontSize: 13 }}>AI-Powered Trekker Safety</span>
        <div style={{ position: 'absolute', bottom: 44, display: 'flex', alignItems: 'center', gap: 9 }}>
          <span
            style={{
              width: 18,
              height: 18,
              border: '2.5px solid #3a2a55',
              borderTopColor: '#a855f7',
              borderRadius: '50%',
              display: 'inline-block',
              animation: 'mSpin 1s linear infinite',
            }}
          />
          <span style={{ color: '#7a6894', fontSize: 12 }}>Tap to continue</span>
        </div>
      </div>
    </div>
  );
}
