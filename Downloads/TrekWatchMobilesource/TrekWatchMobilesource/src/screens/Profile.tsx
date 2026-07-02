import { PROFILE_ROWS } from '../data';
import { useApp } from '../state';

/** User profile with gradient header, stats, navigation menu and log-out. */
export function Profile() {
  const { go, user, logout } = useApp();
  const name = user?.name ?? 'Trekker';
  const email = user?.email ?? 'user@trekwatch.in';
  const initials = user?.initials ?? '??';
  const provider = user?.provider ?? 'email';
  return (
    <div className="m-screen" style={{ padding: 0, position: 'relative' }}>
      {/* Gradient header background */}
      <div style={{ position: 'relative', overflow: 'hidden' }}>
        <div style={{ position: 'absolute', inset: 0, background: 'linear-gradient(180deg, #132a4a 0%, #0a0e14 100%)' }} />
        {/* Mountain silhouette */}
        <svg viewBox="0 0 390 160" preserveAspectRatio="xMidYMax slice" style={{ position: 'absolute', bottom: 0, left: 0, width: '100%', height: 80, opacity: 0.15 }}>
          <path d="M0 160 L70 90 L140 130 L210 60 L280 110 L350 50 L390 85 L390 160 Z" fill="#5fa0ff" />
        </svg>
        {/* Glow */}
        <div style={{ position: 'absolute', top: -40, left: '50%', transform: 'translateX(-50%)', width: 200, height: 200, borderRadius: '50%', background: 'radial-gradient(circle, rgba(56,142,255,0.12) 0%, transparent 70%)' }} />

        <div style={{ position: 'relative', display: 'flex', flexDirection: 'column', alignItems: 'center', textAlign: 'center', padding: '20px 20px 28px' }}>
          <div
            style={{
              width: 84,
              height: 84,
              borderRadius: '50%',
              background: 'linear-gradient(135deg,#2b6,#194)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: '#fff',
              fontWeight: 800,
              fontSize: 26,
              border: '3px solid rgba(56,142,255,0.3)',
              boxShadow: '0 4px 24px rgba(56,142,255,0.15)',
            }}
          >
            {initials}
          </div>
          <h1 className="tw-display" style={{ color: '#fff', fontSize: 20, fontWeight: 700, margin: '14px 0 2px' }}>
            {name}
          </h1>
          <p style={{ color: '#8a97ab', fontSize: 13, margin: 0 }}>{email}</p>
          {provider !== 'email' && (
            <span style={{ marginTop: 4, fontSize: 10, color: '#7a6894', display: 'flex', alignItems: 'center', gap: 4 }}>
              {provider === 'google' ? (
                <svg width="12" height="12" viewBox="0 0 24 24"><path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.77h3.57c2.08-1.92 3.27-4.74 3.27-8.1z" /><path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84A11 11 0 0 0 12 23z" /><path fill="#FBBC05" d="M5.84 14.1a6.6 6.6 0 0 1 0-4.2V7.06H2.18a11 11 0 0 0 0 9.88l3.66-2.84z" /><path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84C6.71 7.31 9.14 5.38 12 5.38z" /></svg>
              ) : (
                <svg width="12" height="12" viewBox="0 0 24 24" fill="#8a97ab"><path d="M17.05 12.04c-.03-2.6 2.12-3.85 2.22-3.91-1.21-1.77-3.09-2.01-3.76-2.04-1.6-.16-3.12.94-3.93.94-.81 0-2.06-.92-3.39-.89-1.74.03-3.35 1.01-4.25 2.57-1.81 3.15-.46 7.81 1.3 10.37.86 1.25 1.88 2.66 3.22 2.61 1.29-.05 1.78-.84 3.34-.84 1.56 0 2 .84 3.37.81 1.39-.02 2.27-1.28 3.12-2.54.98-1.46 1.39-2.87 1.41-2.94-.03-.01-2.71-1.04-2.74-4.11M14.53 4.6c.71-.86 1.19-2.06 1.06-3.25-1.02.04-2.26.68-3 1.54-.66.76-1.24 1.97-1.08 3.14 1.14.09 2.3-.58 3.02-1.43" /></svg>
              )}
              Signed in via {provider === 'google' ? 'Google' : 'Apple'}
            </span>
          )}
          <span
            style={{
              marginTop: 10,
              fontSize: 11,
              fontWeight: 700,
              padding: '4px 13px',
              borderRadius: 999,
              background: 'rgba(56,142,255,0.14)',
              color: '#7fb4ff',
            }}
          >
            Experienced · Trekker
          </span>
        </div>
      </div>

      <div style={{ padding: '0 20px 20px' }}>
        {/* Stats */}
        <div style={{ display: 'flex', gap: 10, marginBottom: 18 }}>
          {[
            { value: '18', label: 'Treks', color: '#5fa0ff' },
            { value: '342', label: 'km', color: '#4ade80' },
            { value: 'O+', label: 'Blood', color: '#f87171' },
          ].map((s) => (
            <div
              key={s.label}
              style={{ flex: 1, background: 'linear-gradient(180deg,#0d131d,#0b111a)', border: '1px solid #1a2533', borderRadius: 15, padding: 14, textAlign: 'center', position: 'relative', overflow: 'hidden' }}
            >
              <div style={{ position: 'absolute', top: -15, right: -15, width: 50, height: 50, borderRadius: '50%', background: `radial-gradient(circle, ${s.color}11 0%, transparent 70%)` }} />
              <p className="tw-display" style={{ color: s.color, fontSize: 20, fontWeight: 700, margin: 0 }}>
                {s.value}
              </p>
              <p style={{ fontSize: 11, color: '#7c8799', margin: '2px 0 0' }}>{s.label}</p>
            </div>
          ))}
        </div>

        {/* Menu */}
        <div style={{ background: 'linear-gradient(180deg,#0d131d,#0b111a)', border: '1px solid #1a2533', borderRadius: 18, padding: '6px 4px', marginBottom: 16 }}>
          {PROFILE_ROWS.map((r, idx) => (
            <div
              key={r.label}
              className="m-tap"
              onClick={() => go(r.to)}
              style={{ display: 'flex', alignItems: 'center', gap: 13, padding: '13px 14px', cursor: 'pointer', borderBottom: idx < PROFILE_ROWS.length - 1 ? '1px solid #141d29' : 'none' }}
            >
              <span
                style={{
                  width: 34,
                  height: 34,
                  borderRadius: 10,
                  background: r.bg,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  padding: 8,
                }}
              >
                {r.icon}
              </span>
              <span style={{ flex: 1, color: '#dbe6f5', fontSize: 14, fontWeight: 500 }}>{r.label}</span>
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#3a4d62" strokeWidth={2.5}>
                <path d="m9 18 6-6-6-6" />
              </svg>
            </div>
          ))}
        </div>

        {/* Log out */}
        <button
          className="m-tap"
          onClick={logout}
          style={{
            width: '100%',
            background: 'rgba(239,68,68,0.08)',
            border: '1px solid rgba(239,68,68,0.25)',
            color: '#f87171',
            borderRadius: 15,
            padding: 14,
            fontSize: 14,
            fontWeight: 700,
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 8,
            fontFamily: 'inherit',
          }}
        >
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
            <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
            <polyline points="16 17 21 12 16 7" />
            <line x1="21" y1="12" x2="9" y2="12" />
          </svg>
          Log Out
        </button>
      </div>
    </div>
  );
}
