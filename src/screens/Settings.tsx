import { SETTINGS_GROUPS } from '../data';
import { useApp } from '../state';

function Toggle({ on }: { on: boolean }) {
  return (
    <span style={{ width: 44, height: 26, borderRadius: 999, background: on ? '#388eff' : '#2a3645', position: 'relative', display: 'inline-block', flexShrink: 0, transition: 'background .2s' }}>
      <span style={{ position: 'absolute', top: 3, left: on ? 21 : 3, width: 20, height: 20, borderRadius: '50%', background: '#fff', transition: 'left .2s' }} />
    </span>
  );
}

function ChevronRight() {
  return (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="#3a4d62" strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round">
      <path d="m9 18 6-6-6-6" />
    </svg>
  );
}

/** Grouped settings toggles, account management, and logout. */
export function Settings() {
  const { go, settings, toggleSetting, showToast, logout } = useApp();

  const accountRows = [
    { label: 'Edit Profile', onTap: () => go('profile') },
    { label: 'Change Password', onTap: () => showToast('Password reset link sent to your email') },
    { label: 'Emergency Contacts', onTap: () => go('contacts') },
    { label: 'Units & Language', onTap: () => showToast('Units & Language — coming soon') },
  ];

  return (
    <div className="m-screen" style={{ padding: '6px 20px 28px', position: 'relative' }}>
      {/* Background */}
      <div style={{ position: 'absolute', top: -40, right: -40, width: 200, height: 200, borderRadius: '50%', background: 'radial-gradient(circle, rgba(56,142,255,0.05) 0%, transparent 70%)', pointerEvents: 'none' }} />
      <svg viewBox="0 0 390 700" style={{ position: 'absolute', top: 0, left: 0, width: '100%', height: '100%', opacity: 0.04, pointerEvents: 'none' }}>
        <g fill="none" stroke="#5fa0ff" strokeWidth="0.8">
          <path d="M-20 180 Q100 150 200 190 T420 170" />
          <path d="M-20 400 Q80 370 180 410 T420 390" />
        </g>
      </svg>

      {/* Header */}
      <button
        onClick={() => go('profile')}
        style={{ background: 'none', border: 'none', color: '#5fa0ff', cursor: 'pointer', fontSize: 14, fontWeight: 600, padding: '6px 0 10px', display: 'flex', alignItems: 'center', gap: 5, fontFamily: 'inherit' }}
      >
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round"><path d="m15 18-6-6 6-6" /></svg>
        Profile
      </button>
      <h1 className="tw-display" style={{ color: '#fff', fontSize: 23, fontWeight: 700, margin: '0 0 20px' }}>Settings</h1>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
        {/* Toggle groups */}
        {SETTINGS_GROUPS.map((g) => (
          <div key={g.title}>
            <p style={{ fontSize: 11, fontWeight: 700, letterSpacing: '0.1em', color: '#5b6678', margin: '0 0 10px' }}>{g.title}</p>
            <div style={{ background: '#0d131d', border: '1px solid #1a2533', borderRadius: 16, overflow: 'hidden' }}>
              {g.rows.map((r, idx) => {
                const on = !!settings[r.key];
                return (
                  <button
                    key={r.key}
                    className="m-tap"
                    onClick={() => toggleSetting(r.key)}
                    style={{
                      width: '100%',
                      display: 'flex',
                      alignItems: 'center',
                      padding: '14px 15px',
                      borderBottom: idx < g.rows.length - 1 ? '1px solid #141d29' : 'none',
                      background: 'none',
                      border: 'none',
                      cursor: 'pointer',
                      fontFamily: 'inherit',
                    }}
                  >
                    <span style={{ flex: 1, color: '#dbe6f5', fontSize: 14, textAlign: 'left' }}>{r.label}</span>
                    <Toggle on={on} />
                  </button>
                );
              })}
            </div>
          </div>
        ))}

        {/* Account section */}
        <div>
          <p style={{ fontSize: 11, fontWeight: 700, letterSpacing: '0.1em', color: '#5b6678', margin: '0 0 10px' }}>ACCOUNT</p>
          <div style={{ background: '#0d131d', border: '1px solid #1a2533', borderRadius: 16, overflow: 'hidden' }}>
            {accountRows.map((r, idx) => (
              <button
                key={r.label}
                className="m-tap"
                onClick={r.onTap}
                style={{
                  width: '100%',
                  display: 'flex',
                  alignItems: 'center',
                  padding: '14px 15px',
                  borderBottom: idx < accountRows.length - 1 ? '1px solid #141d29' : 'none',
                  background: 'none',
                  border: 'none',
                  cursor: 'pointer',
                  fontFamily: 'inherit',
                }}
              >
                <span style={{ flex: 1, color: '#dbe6f5', fontSize: 14, textAlign: 'left' }}>{r.label}</span>
                <ChevronRight />
              </button>
            ))}
          </div>
        </div>

        {/* App version */}
        <div style={{ background: '#0d131d', border: '1px solid #1a2533', borderRadius: 16, overflow: 'hidden' }}>
          <div style={{ display: 'flex', alignItems: 'center', padding: '14px 15px', borderBottom: '1px solid #141d29' }}>
            <span style={{ flex: 1, color: '#dbe6f5', fontSize: 14 }}>App Version</span>
            <span style={{ color: '#5b6678', fontSize: 13 }}>2.4.1 (build 312)</span>
          </div>
          <button
            className="m-tap"
            onClick={() => showToast('TrekWatch Pro is up to date')}
            style={{ width: '100%', display: 'flex', alignItems: 'center', padding: '14px 15px', background: 'none', border: 'none', cursor: 'pointer', fontFamily: 'inherit' }}
          >
            <span style={{ flex: 1, color: '#dbe6f5', fontSize: 14, textAlign: 'left' }}>Check for Updates</span>
            <ChevronRight />
          </button>
        </div>

        {/* Logout */}
        <button
          className="m-tap"
          onClick={logout}
          style={{
            width: '100%',
            background: 'rgba(239,68,68,0.1)',
            border: '1px solid rgba(239,68,68,0.25)',
            borderRadius: 15,
            padding: 15,
            color: '#f87171',
            fontSize: 15,
            fontWeight: 700,
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 8,
            fontFamily: 'inherit',
          }}
        >
          <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
            <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
            <polyline points="16 17 21 12 16 7" />
            <line x1="21" y1="12" x2="9" y2="12" />
          </svg>
          Sign Out
        </button>

        <p style={{ textAlign: 'center', color: '#3a4d62', fontSize: 11, margin: 0 }}>
          TrekWatch Pro · © 2026 · All rights reserved
        </p>
      </div>
    </div>
  );
}
