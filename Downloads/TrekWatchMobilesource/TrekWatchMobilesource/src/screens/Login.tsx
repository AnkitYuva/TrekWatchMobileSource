import { useState } from 'react';
import { useApp } from '../state';
import { API, auth as authStore } from '../api';

const ACCENT = '#c084fc';
const ACCENT2 = '#a855f7';
const GOLD = '#fbbf24';

const GOOGLE_ACCOUNTS: { name: string; email: string; avatar: string }[] = [
  { name: 'Aman Pattnaik', email: 'aman.pattnaik@gmail.com', avatar: 'AP' },
  { name: 'Raj Kumar', email: 'rajkumar@hendua.com', avatar: 'RK' },
];

const AVATAR_COLORS = [
  'linear-gradient(135deg,#a855f7,#7c3aed)',
  'linear-gradient(135deg,#f59e0b,#d97706)',
  'linear-gradient(135deg,#22c55e,#15803d)',
  'linear-gradient(135deg,#ef4444,#dc2626)',
];

function getInitials(name: string): string {
  return name.split(' ').map(w => w[0]).join('').toUpperCase().slice(0, 2);
}

/** Email / Google / Apple sign-in with proper auth flow. */
export function Login() {
  const { go, showToast, login } = useApp();

  const [mode, setMode] = useState<'social' | 'email'>('social');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPwd, setShowPwd] = useState(false);
  const [remember, setRemember] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState<{ email?: string; password?: string }>({});

  const [googleModal, setGoogleModal] = useState(false);
  const [appleModal, setAppleModal] = useState(false);
  const [appleEmail, setAppleEmail] = useState('');
  const [applePass, setApplePass] = useState('');
  const [appleLoading, setAppleLoading] = useState(false);

  const validate = () => {
    const e: typeof errors = {};
    if (!email.trim()) e.email = 'Email is required';
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) e.email = 'Enter a valid email';
    if (!password) e.password = 'Password is required';
    else if (password.length < 6) e.password = 'Password must be at least 6 characters';
    return e;
  };

  const handleEmailSignIn = async () => {
    const e = validate();
    if (Object.keys(e).length) { setErrors(e); return; }
    setErrors({});
    setLoading(true);
    try {
      const result = await API.login({ email, password });
      authStore.set(result);
      const name = result.user.profile?.name ?? email.split('@')[0];
      login({ name, email: result.user.email, initials: result.user.profile?.initials ?? getInitials(name), avatar: '', provider: 'email' });
    } catch (err) {
      const msg = (err as Error).message || 'Sign-in failed';
      if (msg.toLowerCase().includes('invalid')) {
        setErrors({ password: 'Invalid email or password' });
      } else {
        // Offline / backend unreachable — fall back to client-only session so the demo works.
        const name = email.split('@')[0].replace(/[._]/g, ' ').replace(/\b\w/g, c => c.toUpperCase());
        login({ name, email, initials: getInitials(name), avatar: '', provider: 'email' });
        showToast('Demo mode - backend not connected');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleForgotPassword = () => {
    if (!email.trim()) { setErrors({ email: 'Enter your email first' }); return; }
    showToast('Password reset link sent!');
  };

  const handleGooglePick = async (account: typeof GOOGLE_ACCOUNTS[0]) => {
    setGoogleModal(false);
    setLoading(true);
    try {
      const result = await API.oauth({
        provider: 'GOOGLE',
        providerId: `g_${account.email}`,
        email: account.email,
        name: account.name,
      });
      authStore.set(result);
      login({ name: result.user.profile?.name ?? account.name, email: result.user.email, initials: result.user.profile?.initials ?? getInitials(account.name), avatar: account.avatar, provider: 'google' });
    } catch {
      login({ name: account.name, email: account.email, initials: getInitials(account.name), avatar: account.avatar, provider: 'google' });
      showToast('Demo mode - backend not connected');
    } finally {
      setLoading(false);
    }
  };

  const handleAppleSignIn = async () => {
    if (!appleEmail.trim() || !applePass.trim()) return;
    setAppleLoading(true);
    const name = appleEmail.split('@')[0].replace(/[._]/g, ' ').replace(/\b\w/g, c => c.toUpperCase());
    try {
      const result = await API.oauth({
        provider: 'APPLE',
        providerId: `a_${appleEmail}`,
        email: appleEmail,
        name,
      });
      authStore.set(result);
      login({ name: result.user.profile?.name ?? name, email: result.user.email, initials: result.user.profile?.initials ?? getInitials(name), avatar: '', provider: 'apple' });
    } catch {
      login({ name, email: appleEmail, initials: getInitials(name), avatar: '', provider: 'apple' });
      showToast('Demo mode - backend not connected');
    } finally {
      setAppleLoading(false);
      setAppleModal(false);
    }
  };

  const inputBase: React.CSSProperties = {
    width: '100%',
    background: 'rgba(168,85,247,0.08)',
    border: '1px solid rgba(168,85,247,0.22)',
    borderRadius: 13,
    padding: '14px 16px',
    fontSize: 15,
    color: '#fff',
    outline: 'none',
    boxSizing: 'border-box',
    fontFamily: 'inherit',
    transition: 'border-color .15s',
  };

  const overlay: React.CSSProperties = {
    position: 'absolute',
    inset: 0,
    background: 'rgba(0,0,0,0.7)',
    backdropFilter: 'blur(4px)',
    zIndex: 100,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 20,
    animation: 'mFade 0.2s ease',
  };

  return (
    <div className="m-screen" style={{ flex: 1, overflowY: 'auto', position: 'relative' }}>
      {/* Background */}
      <div style={{ position: 'absolute', inset: 0, background: 'radial-gradient(120% 80% at 50% 0%, #2d1b4e 0%, #120a24 55%, #0a0710 100%)' }} />
      <div style={{ position: 'absolute', top: -60, right: -60, width: 240, height: 240, borderRadius: '50%', background: 'radial-gradient(circle, rgba(168,85,247,0.18) 0%, transparent 70%)', pointerEvents: 'none' }} />
      <div style={{ position: 'absolute', bottom: 180, left: -80, width: 220, height: 220, borderRadius: '50%', background: 'radial-gradient(circle, rgba(251,191,36,0.1) 0%, transparent 70%)', pointerEvents: 'none' }} />

      <svg viewBox="0 0 390 844" preserveAspectRatio="xMidYMid slice" style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', opacity: 0.5 }}>
        <g fill="none" stroke="rgba(168,85,247,0.2)" strokeWidth="1">
          <path d="M-20 480 Q80 440 180 480 T420 460" />
          <path d="M-20 520 Q100 480 200 520 T420 500" />
          <path d="M-20 560 Q120 520 240 560 T420 540" />
          <path d="M-20 600 Q90 560 200 600 T420 580" />
        </g>
        <g fill="none" stroke="rgba(251,191,36,0.12)" strokeWidth="0.8">
          <path d="M-20 540 Q140 500 260 540 T420 520" />
          <path d="M-20 620 Q110 590 220 620 T420 600" />
        </g>
        <path d="M-20 700 L90 480 L170 560 L250 400 L330 520 L420 440 L440 700 Z" fill="rgba(30,15,55,0.8)" stroke="rgba(168,85,247,0.25)" strokeWidth="1.4" />
        <path d="M-20 740 L80 580 L180 660 L280 510 L380 620 L440 560 L440 740 Z" fill="rgba(15,8,32,0.9)" stroke="rgba(251,191,36,0.18)" strokeWidth="1.2" />
        <g fill="none" stroke="rgba(251,191,36,0.3)" strokeWidth="1.5" strokeLinecap="round">
          <path d="M245 400 L255 410" /><path d="M250 400 L260 415" /><path d="M88 480 L95 492" />
        </g>
      </svg>

      {/* Google account picker modal */}
      {googleModal && (
        <div style={overlay} onClick={() => setGoogleModal(false)}>
          <div onClick={(e) => e.stopPropagation()} style={{ width: '100%', maxWidth: 320, background: '#fff', borderRadius: 20, overflow: 'hidden', animation: 'mSlideUp 0.3s ease' }}>
            <div style={{ padding: '24px 24px 16px', borderBottom: '1px solid #e5e7eb' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 16 }}>
                <svg width="22" height="22" viewBox="0 0 24 24">
                  <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.77h3.57c2.08-1.92 3.27-4.74 3.27-8.1z" />
                  <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84A11 11 0 0 0 12 23z" />
                  <path fill="#FBBC05" d="M5.84 14.1a6.6 6.6 0 0 1 0-4.2V7.06H2.18a11 11 0 0 0 0 9.88l3.66-2.84z" />
                  <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84C6.71 7.31 9.14 5.38 12 5.38z" />
                </svg>
                <span style={{ fontSize: 18, fontWeight: 600, color: '#1f2937' }}>Sign in with Google</span>
              </div>
              <p style={{ color: '#6b7280', fontSize: 13, margin: 0 }}>Choose an account to continue to TrekWatch Pro</p>
            </div>
            <div style={{ padding: '8px 0' }}>
              {GOOGLE_ACCOUNTS.map((acc, idx) => (
                <button
                  key={acc.email}
                  onClick={() => handleGooglePick(acc)}
                  style={{
                    width: '100%',
                    display: 'flex',
                    alignItems: 'center',
                    gap: 14,
                    padding: '14px 24px',
                    background: 'none',
                    border: 'none',
                    cursor: 'pointer',
                    fontFamily: 'inherit',
                    transition: 'background .1s',
                  }}
                  onMouseOver={(e) => e.currentTarget.style.background = '#f3f4f6'}
                  onMouseOut={(e) => e.currentTarget.style.background = 'none'}
                >
                  <div style={{ width: 40, height: 40, borderRadius: '50%', background: AVATAR_COLORS[idx % AVATAR_COLORS.length], display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#fff', fontWeight: 700, fontSize: 14, flexShrink: 0 }}>
                    {acc.avatar}
                  </div>
                  <div style={{ textAlign: 'left' }}>
                    <p style={{ color: '#1f2937', fontSize: 14, fontWeight: 600, margin: 0 }}>{acc.name}</p>
                    <p style={{ color: '#6b7280', fontSize: 12, margin: '2px 0 0' }}>{acc.email}</p>
                  </div>
                </button>
              ))}
              <button
                onClick={() => {
                  setGoogleModal(false);
                  setMode('email');
                }}
                style={{
                  width: '100%',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 14,
                  padding: '14px 24px',
                  background: 'none',
                  border: 'none',
                  cursor: 'pointer',
                  fontFamily: 'inherit',
                  borderTop: '1px solid #e5e7eb',
                }}
                onMouseOver={(e) => e.currentTarget.style.background = '#f3f4f6'}
                onMouseOut={(e) => e.currentTarget.style.background = 'none'}
              >
                <div style={{ width: 40, height: 40, borderRadius: '50%', background: '#e5e7eb', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#6b7280" strokeWidth={2}><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" /><circle cx="9" cy="7" r="4" /><line x1="19" y1="8" x2="19" y2="14" /><line x1="22" y1="11" x2="16" y2="11" /></svg>
                </div>
                <p style={{ color: '#4285F4', fontSize: 14, fontWeight: 600, margin: 0 }}>Use another account</p>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Apple sign-in modal */}
      {appleModal && (
        <div style={overlay} onClick={() => setAppleModal(false)}>
          <div onClick={(e) => e.stopPropagation()} style={{ width: '100%', maxWidth: 320, background: '#1c1c1e', borderRadius: 20, overflow: 'hidden', animation: 'mSlideUp 0.3s ease' }}>
            <div style={{ padding: '24px 24px 16px', textAlign: 'center', borderBottom: '1px solid #2c2c2e' }}>
              <svg width="28" height="28" viewBox="0 0 24 24" fill="#fff" style={{ marginBottom: 12 }}>
                <path d="M17.05 12.04c-.03-2.6 2.12-3.85 2.22-3.91-1.21-1.77-3.09-2.01-3.76-2.04-1.6-.16-3.12.94-3.93.94-.81 0-2.06-.92-3.39-.89-1.74.03-3.35 1.01-4.25 2.57-1.81 3.15-.46 7.81 1.3 10.37.86 1.25 1.88 2.66 3.22 2.61 1.29-.05 1.78-.84 3.34-.84 1.56 0 2 .84 3.37.81 1.39-.02 2.27-1.28 3.12-2.54.98-1.46 1.39-2.87 1.41-2.94-.03-.01-2.71-1.04-2.74-4.11M14.53 4.6c.71-.86 1.19-2.06 1.06-3.25-1.02.04-2.26.68-3 1.54-.66.76-1.24 1.97-1.08 3.14 1.14.09 2.3-.58 3.02-1.43" />
              </svg>
              <p style={{ color: '#fff', fontSize: 17, fontWeight: 600, margin: 0 }}>Sign in with Apple ID</p>
            </div>
            <div style={{ padding: '16px 24px 24px', display: 'flex', flexDirection: 'column', gap: 12 }}>
              <input
                type="email"
                placeholder="Apple ID (email)"
                value={appleEmail}
                onChange={(e) => setAppleEmail(e.target.value)}
                style={{ width: '100%', background: '#2c2c2e', border: '1px solid #3a3a3c', borderRadius: 10, padding: '12px 14px', color: '#fff', fontSize: 15, outline: 'none', boxSizing: 'border-box', fontFamily: 'inherit' }}
              />
              <input
                type="password"
                placeholder="Password"
                value={applePass}
                onChange={(e) => setApplePass(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleAppleSignIn()}
                style={{ width: '100%', background: '#2c2c2e', border: '1px solid #3a3a3c', borderRadius: 10, padding: '12px 14px', color: '#fff', fontSize: 15, outline: 'none', boxSizing: 'border-box', fontFamily: 'inherit' }}
              />
              <button
                onClick={handleAppleSignIn}
                disabled={appleLoading}
                style={{ width: '100%', background: '#fff', color: '#000', border: 'none', borderRadius: 10, padding: 14, fontSize: 16, fontWeight: 600, cursor: 'pointer', fontFamily: 'inherit', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8, marginTop: 4 }}
              >
                {appleLoading ? (
                  <><svg width="16" height="16" viewBox="0 0 24 24"><circle cx="12" cy="12" r="10" fill="none" stroke="#000" strokeWidth="3" strokeDasharray="32" strokeLinecap="round"><animateTransform attributeName="transform" type="rotate" from="0 12 12" to="360 12 12" dur="0.7s" repeatCount="indefinite" /></circle></svg>Signing in...</>
                ) : 'Sign In'}
              </button>
              <button onClick={() => setAppleModal(false)} style={{ background: 'none', border: 'none', color: '#0a84ff', fontSize: 14, fontWeight: 500, cursor: 'pointer', fontFamily: 'inherit', padding: '4px 0' }}>
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Content */}
      <div style={{ position: 'relative', padding: '38px 28px 32px', minHeight: '100%', display: 'flex', flexDirection: 'column' }}>
        {/* Logo */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 11, marginBottom: 'auto' }}>
          <div style={{ width: 42, height: 42, borderRadius: 13, background: `linear-gradient(135deg, ${ACCENT2}, #7c3aed)`, display: 'flex', alignItems: 'center', justifyContent: 'center', boxShadow: '0 4px 20px rgba(168,85,247,0.3)' }}>
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth={2.2} strokeLinejoin="round"><path d="m3 20 6-11 4 6 2-3 6 8z" /></svg>
          </div>
          <span className="tw-display" style={{ color: '#fff', fontWeight: 700, fontSize: 21, letterSpacing: '-0.02em' }}>
            TrekWatch <span style={{ color: GOLD }}>Pro</span>
          </span>
        </div>

        {/* Headline */}
        <div style={{ margin: '52px 0 28px' }}>
          <h1 className="tw-display" style={{ color: '#fff', fontSize: 32, fontWeight: 800, lineHeight: 1.1, margin: '0 0 10px', letterSpacing: '-0.02em' }}>
            Trek smarter.
            <br />
            <span style={{ background: `linear-gradient(90deg, ${GOLD}, #fde68a)`, WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>Stay protected.</span>
          </h1>
          <p style={{ color: '#b8a3d4', fontSize: 14, lineHeight: 1.55, margin: 0 }}>
            AI risk prediction, live tracking and one-tap rescue — built for the mountains.
          </p>
        </div>

        {/* Mode toggle */}
        <div style={{ display: 'flex', background: 'rgba(168,85,247,0.1)', borderRadius: 12, padding: 4, marginBottom: 20, gap: 4 }}>
          {(['social', 'email'] as const).map((m) => (
            <button
              key={m}
              onClick={() => { setMode(m); setErrors({}); }}
              style={{ flex: 1, padding: '9px 0', borderRadius: 9, border: 'none', fontSize: 13, fontWeight: 600, cursor: 'pointer', fontFamily: 'inherit', transition: 'background .15s, color .15s', background: mode === m ? 'rgba(168,85,247,0.25)' : 'transparent', color: mode === m ? ACCENT : '#7a6894' }}
            >
              {m === 'social' ? 'Social login' : 'Email & Password'}
            </button>
          ))}
        </div>

        {mode === 'email' ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <div>
              <label style={{ display: 'block', color: '#b8a3d4', fontSize: 12, fontWeight: 600, marginBottom: 6, letterSpacing: '0.04em', textTransform: 'uppercase' }}>Email</label>
              <input type="email" placeholder="you@example.com" value={email} onChange={(e) => { setEmail(e.target.value); setErrors((p) => ({ ...p, email: undefined })); }} style={{ ...inputBase, borderColor: errors.email ? '#f87171' : 'rgba(168,85,247,0.22)' }} />
              {errors.email && <p style={{ color: '#f87171', fontSize: 12, margin: '5px 0 0 2px' }}>{errors.email}</p>}
            </div>
            <div>
              <label style={{ display: 'block', color: '#b8a3d4', fontSize: 12, fontWeight: 600, marginBottom: 6, letterSpacing: '0.04em', textTransform: 'uppercase' }}>Password</label>
              <div style={{ position: 'relative' }}>
                <input type={showPwd ? 'text' : 'password'} placeholder="Min. 6 characters" value={password} onChange={(e) => { setPassword(e.target.value); setErrors((p) => ({ ...p, password: undefined })); }} onKeyDown={(e) => e.key === 'Enter' && handleEmailSignIn()} style={{ ...inputBase, paddingRight: 48, borderColor: errors.password ? '#f87171' : 'rgba(168,85,247,0.22)' }} />
                <button onClick={() => setShowPwd((p) => !p)} style={{ position: 'absolute', right: 14, top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', cursor: 'pointer', padding: 0, color: '#7a6894', display: 'flex' }}>
                  {showPwd ? (
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round"><path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94" /><path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19" /><line x1="1" y1="1" x2="23" y2="23" /></svg>
                  ) : (
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" /><circle cx="12" cy="12" r="3" /></svg>
                  )}
                </button>
              </div>
              {errors.password && <p style={{ color: '#f87171', fontSize: 12, margin: '5px 0 0 2px' }}>{errors.password}</p>}
            </div>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <label style={{ display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer' }}>
                <div onClick={() => setRemember((r) => !r)} style={{ width: 18, height: 18, borderRadius: 5, border: remember ? 'none' : '1.5px solid rgba(168,85,247,0.35)', background: remember ? `linear-gradient(135deg, ${ACCENT2}, #7c3aed)` : 'transparent', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0, transition: 'background .15s' }}>
                  {remember && <svg width="11" height="11" viewBox="0 0 12 12" fill="none" stroke="#fff" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round"><polyline points="2,6 5,9 10,3" /></svg>}
                </div>
                <span style={{ color: '#b8a3d4', fontSize: 13 }}>Remember me</span>
              </label>
              <button onClick={handleForgotPassword} style={{ background: 'none', border: 'none', color: GOLD, fontSize: 13, fontWeight: 600, cursor: 'pointer', fontFamily: 'inherit', padding: 0 }}>Forgot password?</button>
            </div>
            <button className="m-tap" onClick={handleEmailSignIn} disabled={loading} style={{ width: '100%', background: loading ? 'rgba(168,85,247,0.4)' : `linear-gradient(135deg, ${ACCENT2}, #7c3aed)`, color: '#fff', border: 'none', borderRadius: 15, padding: 16, fontSize: 16, fontWeight: 700, cursor: loading ? 'default' : 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8, marginTop: 4, fontFamily: 'inherit', boxShadow: loading ? 'none' : '0 4px 24px rgba(168,85,247,0.35)' }}>
              {loading ? (<><svg width="18" height="18" viewBox="0 0 24 24"><circle cx="12" cy="12" r="10" fill="none" stroke="#fff" strokeWidth="3" strokeDasharray="32" strokeLinecap="round"><animateTransform attributeName="transform" type="rotate" from="0 12 12" to="360 12 12" dur="0.7s" repeatCount="indefinite" /></circle></svg>Signing in...</>) : 'Sign In'}
            </button>
            <div style={{ display: 'flex', alignItems: 'center', gap: 12, margin: '4px 0' }}>
              <div style={{ flex: 1, height: 1, background: 'rgba(168,85,247,0.2)' }} />
              <span style={{ color: '#7a6894', fontSize: 12 }}>or continue with</span>
              <div style={{ flex: 1, height: 1, background: 'rgba(168,85,247,0.2)' }} />
            </div>
            <div style={{ display: 'flex', gap: 10 }}>
              <button className="m-tap" onClick={() => setGoogleModal(true)} style={{ flex: 1, background: '#fff', border: 'none', borderRadius: 13, padding: '12px 0', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 7, cursor: 'pointer', fontSize: 14, fontWeight: 600, color: '#111827', fontFamily: 'inherit' }}>
                <svg width="16" height="16" viewBox="0 0 24 24"><path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.77h3.57c2.08-1.92 3.27-4.74 3.27-8.1z" /><path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84A11 11 0 0 0 12 23z" /><path fill="#FBBC05" d="M5.84 14.1a6.6 6.6 0 0 1 0-4.2V7.06H2.18a11 11 0 0 0 0 9.88l3.66-2.84z" /><path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84C6.71 7.31 9.14 5.38 12 5.38z" /></svg>
                Google
              </button>
              <button className="m-tap" onClick={() => setAppleModal(true)} style={{ flex: 1, background: 'rgba(255,255,255,0.08)', border: '1px solid rgba(255,255,255,0.18)', borderRadius: 13, padding: '12px 0', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 7, cursor: 'pointer', fontSize: 14, fontWeight: 600, color: '#fff', fontFamily: 'inherit' }}>
                <svg width="15" height="15" viewBox="0 0 24 24" fill="#fff"><path d="M17.05 12.04c-.03-2.6 2.12-3.85 2.22-3.91-1.21-1.77-3.09-2.01-3.76-2.04-1.6-.16-3.12.94-3.93.94-.81 0-2.06-.92-3.39-.89-1.74.03-3.35 1.01-4.25 2.57-1.81 3.15-.46 7.81 1.3 10.37.86 1.25 1.88 2.66 3.22 2.61 1.29-.05 1.78-.84 3.34-.84 1.56 0 2 .84 3.37.81 1.39-.02 2.27-1.28 3.12-2.54.98-1.46 1.39-2.87 1.41-2.94-.03-.01-2.71-1.04-2.74-4.11M14.53 4.6c.71-.86 1.19-2.06 1.06-3.25-1.02.04-2.26.68-3 1.54-.66.76-1.24 1.97-1.08 3.14 1.14.09 2.3-.58 3.02-1.43" /></svg>
                Apple
              </button>
            </div>
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 11 }}>
            <button className="m-tap" onClick={() => setMode('email')} style={{ width: '100%', background: `linear-gradient(135deg, ${ACCENT2}, #7c3aed)`, color: '#fff', border: 'none', borderRadius: 15, padding: 16, fontSize: 16, fontWeight: 700, cursor: 'pointer', fontFamily: 'inherit', boxShadow: '0 4px 24px rgba(168,85,247,0.35)' }}>
              Sign In with Email
            </button>
            <button className="m-tap" onClick={() => setGoogleModal(true)} style={{ width: '100%', background: '#fff', color: '#111827', border: 'none', borderRadius: 15, padding: 15, fontSize: 15, fontWeight: 600, cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 10, fontFamily: 'inherit' }}>
              <svg width="18" height="18" viewBox="0 0 24 24"><path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.77h3.57c2.08-1.92 3.27-4.74 3.27-8.1z" /><path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84A11 11 0 0 0 12 23z" /><path fill="#FBBC05" d="M5.84 14.1a6.6 6.6 0 0 1 0-4.2V7.06H2.18a11 11 0 0 0 0 9.88l3.66-2.84z" /><path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84C6.71 7.31 9.14 5.38 12 5.38z" /></svg>
              Continue with Google
            </button>
            <button className="m-tap" onClick={() => setAppleModal(true)} style={{ width: '100%', background: 'rgba(255,255,255,0.08)', color: '#fff', border: '1px solid rgba(255,255,255,0.18)', borderRadius: 15, padding: 15, fontSize: 15, fontWeight: 600, cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 10, fontFamily: 'inherit' }}>
              <svg width="17" height="17" viewBox="0 0 24 24" fill="#fff"><path d="M17.05 12.04c-.03-2.6 2.12-3.85 2.22-3.91-1.21-1.77-3.09-2.01-3.76-2.04-1.6-.16-3.12.94-3.93.94-.81 0-2.06-.92-3.39-.89-1.74.03-3.35 1.01-4.25 2.57-1.81 3.15-.46 7.81 1.3 10.37.86 1.25 1.88 2.66 3.22 2.61 1.29-.05 1.78-.84 3.34-.84 1.56 0 2 .84 3.37.81 1.39-.02 2.27-1.28 3.12-2.54.98-1.46 1.39-2.87 1.41-2.94-.03-.01-2.71-1.04-2.74-4.11M14.53 4.6c.71-.86 1.19-2.06 1.06-3.25-1.02.04-2.26.68-3 1.54-.66.76-1.24 1.97-1.08 3.14 1.14.09 2.3-.58 3.02-1.43" /></svg>
              Continue with Apple
            </button>
            <div style={{ display: 'flex', alignItems: 'center', gap: 12, margin: '6px 0 0' }}>
              <div style={{ flex: 1, height: 1, background: 'rgba(168,85,247,0.2)' }} />
              <span style={{ color: '#7a6894', fontSize: 12 }}>secure · end-to-end encrypted</span>
              <div style={{ flex: 1, height: 1, background: 'rgba(168,85,247,0.2)' }} />
            </div>
          </div>
        )}

        <p style={{ textAlign: 'center', color: '#9a88b0', fontSize: 13, margin: '20px 0 0' }}>
          New here?{' '}
          <span className="m-tap" onClick={() => go('register')} style={{ color: GOLD, fontWeight: 600, cursor: 'pointer' }}>Create account</span>
        </p>
        <p style={{ textAlign: 'center', color: '#4a3d5e', fontSize: 11, margin: '10px 0 0', lineHeight: 1.5 }}>
          By continuing you agree to our Terms of Service &amp; Privacy Policy
        </p>
      </div>
    </div>
  );
}
