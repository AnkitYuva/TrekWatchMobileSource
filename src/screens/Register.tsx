import { useState } from 'react';
import { ic, P } from '../icons';
import { useApp } from '../state';

const BLOOD_GROUPS = ['A+', 'A−', 'B+', 'B−', 'AB+', 'AB−', 'O+', 'O−'];

interface FormState {
  name: string;
  email: string;
  phone: string;
  blood: string;
  password: string;
  confirm: string;
  agreed: boolean;
}

interface FormErrors {
  name?: string;
  email?: string;
  phone?: string;
  password?: string;
  confirm?: string;
  agreed?: string;
}

const inputStyle: React.CSSProperties = {
  width: '100%',
  background: '#0f1620',
  border: '1px solid #223047',
  borderRadius: 13,
  padding: '13px 14px',
  color: '#e7edf6',
  fontSize: 14,
  outline: 'none',
  boxSizing: 'border-box',
  fontFamily: 'inherit',
};

const labelStyle: React.CSSProperties = {
  display: 'block',
  fontSize: 11,
  fontWeight: 700,
  color: '#9fb0c6',
  marginBottom: 6,
  letterSpacing: '0.06em',
  textTransform: 'uppercase',
};

function ErrMsg({ msg }: { msg?: string }) {
  if (!msg) return null;
  return <p style={{ color: '#f87171', fontSize: 12, margin: '5px 0 0 2px' }}>{msg}</p>;
}

/** Account creation form with validation, blood group selector, and password confirmation. */
export function Register() {
  const { go, showToast, login } = useApp();

  const [form, setForm] = useState<FormState>({
    name: '', email: '', phone: '', blood: 'O+', password: '', confirm: '', agreed: false,
  });
  const [errors, setErrors] = useState<FormErrors>({});
  const [showPwd, setShowPwd] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [loading, setLoading] = useState(false);
  const [bloodOpen, setBloodOpen] = useState(false);

  const set = (key: keyof FormState) => (val: string | boolean) =>
    setForm((f) => ({ ...f, [key]: val }));

  const clearErr = (key: keyof FormErrors) =>
    setErrors((e) => ({ ...e, [key]: undefined }));

  const validate = (): FormErrors => {
    const e: FormErrors = {};
    if (!form.name.trim()) e.name = 'Full name is required';
    if (!form.email.trim()) e.email = 'Email is required';
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) e.email = 'Enter a valid email';
    if (!form.phone.trim()) e.phone = 'Phone number is required';
    else if (!/^\+?[0-9\s\-]{7,15}$/.test(form.phone)) e.phone = 'Enter a valid phone number';
    if (!form.password) e.password = 'Password is required';
    else if (form.password.length < 8) e.password = 'Password must be at least 8 characters';
    if (!form.confirm) e.confirm = 'Please confirm your password';
    else if (form.confirm !== form.password) e.confirm = 'Passwords do not match';
    if (!form.agreed) e.agreed = 'You must agree to the terms';
    return e;
  };

  const handleSubmit = () => {
    const e = validate();
    if (Object.keys(e).length) { setErrors(e); return; }
    setErrors({});
    setLoading(true);
    setTimeout(() => {
      setLoading(false);
      showToast('Account created! Welcome to TrekWatch.');
      const initials = form.name.split(' ').map(w => w[0]).join('').toUpperCase().slice(0, 2);
      login({ name: form.name, email: form.email, initials, avatar: '', provider: 'email' });
    }, 1600);
  };

  const EyeBtn = ({ show, onToggle }: { show: boolean; onToggle: () => void }) => (
    <button
      onClick={onToggle}
      style={{ position: 'absolute', right: 13, top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', cursor: 'pointer', color: '#5b6678', padding: 0, display: 'flex' }}
    >
      {show ? (
        <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
          <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94" />
          <path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19" />
          <line x1="1" y1="1" x2="23" y2="23" />
        </svg>
      ) : (
        <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
          <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
          <circle cx="12" cy="12" r="3" />
        </svg>
      )}
    </button>
  );

  const pwdStrength = (() => {
    const p = form.password;
    if (!p) return null;
    let score = 0;
    if (p.length >= 8) score++;
    if (/[A-Z]/.test(p)) score++;
    if (/[0-9]/.test(p)) score++;
    if (/[^A-Za-z0-9]/.test(p)) score++;
    const labels = ['', 'Weak', 'Fair', 'Good', 'Strong'];
    const colors = ['', '#f87171', '#f5b53f', '#60d394', '#22c55e'];
    return { score, label: labels[score] || 'Weak', color: colors[score] || '#f87171' };
  })();

  return (
    <div className="m-screen" style={{ flex: 1, overflowY: 'auto', position: 'relative' }}>
      {/* Background */}
      <div style={{ position: 'absolute', inset: 0, background: 'radial-gradient(120% 80% at 50% 0%, #16304f 0%, #0b1320 55%, #0a0e14 100%)' }} />
      <svg viewBox="0 0 390 844" preserveAspectRatio="xMidYMid slice" style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', opacity: 0.3 }}>
        <path d="M-20 700 L90 500 L170 580 L250 430 L330 540 L420 470 L440 700 Z" fill="rgba(18,38,66,0.7)" stroke="rgba(120,170,230,0.3)" strokeWidth="1.4" />
        <path d="M-20 740 L80 600 L180 680 L280 540 L380 640 L440 580 L440 740 Z" fill="rgba(11,24,43,0.85)" stroke="rgba(120,170,230,0.22)" strokeWidth="1.2" />
      </svg>

      <div style={{ position: 'relative', padding: '10px 24px 32px' }}>
        {/* Back */}
        <button
          onClick={() => go('login')}
          style={{ background: 'none', border: 'none', color: '#5fa0ff', cursor: 'pointer', fontSize: 14, fontWeight: 600, padding: '6px 0 14px', display: 'flex', alignItems: 'center', gap: 5, fontFamily: 'inherit' }}
        >
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round">
            <path d="m15 18-6-6 6-6" />
          </svg>
          Back to Login
        </button>

        <h1 className="tw-display" style={{ color: '#fff', fontSize: 26, fontWeight: 800, margin: '0 0 4px', letterSpacing: '-0.02em' }}>
          Create account
        </h1>
        <p style={{ color: '#8a97ab', fontSize: 14, margin: '0 0 22px' }}>Join thousands of trekkers staying safe.</p>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          {/* Full name */}
          <div>
            <label style={labelStyle}>Full Name</label>
            <input
              type="text"
              placeholder="Aarav Mehta"
              value={form.name}
              onChange={(e) => { set('name')(e.target.value); clearErr('name'); }}
              style={{ ...inputStyle, borderColor: errors.name ? '#f87171' : '#223047' }}
            />
            <ErrMsg msg={errors.name} />
          </div>

          {/* Email */}
          <div>
            <label style={labelStyle}>Email</label>
            <input
              type="email"
              placeholder="you@example.com"
              value={form.email}
              onChange={(e) => { set('email')(e.target.value); clearErr('email'); }}
              style={{ ...inputStyle, borderColor: errors.email ? '#f87171' : '#223047' }}
            />
            <ErrMsg msg={errors.email} />
          </div>

          {/* Phone + Blood group */}
          <div style={{ display: 'flex', gap: 11 }}>
            <div style={{ flex: 1 }}>
              <label style={labelStyle}>Phone</label>
              <input
                type="tel"
                placeholder="+91 98220 14502"
                value={form.phone}
                onChange={(e) => { set('phone')(e.target.value); clearErr('phone'); }}
                style={{ ...inputStyle, borderColor: errors.phone ? '#f87171' : '#223047' }}
              />
              <ErrMsg msg={errors.phone} />
            </div>
            <div style={{ width: 90, position: 'relative' }}>
              <label style={labelStyle}>Blood</label>
              <button
                onClick={() => setBloodOpen((o) => !o)}
                style={{
                  width: '100%',
                  background: '#0f1620',
                  border: `1px solid #223047`,
                  borderRadius: 13,
                  padding: '13px 10px',
                  color: '#e7edf6',
                  fontSize: 14,
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  fontFamily: 'inherit',
                }}
              >
                <span>{form.blood}</span>
                <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="#5b6678" strokeWidth={2.5}><path d="m6 9 6 6 6-6" /></svg>
              </button>
              {bloodOpen && (
                <div style={{ position: 'absolute', top: '100%', left: 0, right: 0, background: '#13202f', border: '1px solid #223047', borderRadius: 12, overflow: 'hidden', zIndex: 50, marginTop: 4 }}>
                  {BLOOD_GROUPS.map((bg) => (
                    <button
                      key={bg}
                      onClick={() => { set('blood')(bg); setBloodOpen(false); }}
                      style={{ width: '100%', background: form.blood === bg ? 'rgba(56,142,255,0.15)' : 'none', border: 'none', padding: '10px 12px', color: form.blood === bg ? '#5fa0ff' : '#dbe6f5', fontSize: 13, cursor: 'pointer', textAlign: 'left', fontFamily: 'inherit' }}
                    >
                      {bg}
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Password */}
          <div>
            <label style={labelStyle}>Password</label>
            <div style={{ position: 'relative' }}>
              <input
                type={showPwd ? 'text' : 'password'}
                placeholder="Min. 8 characters"
                value={form.password}
                onChange={(e) => { set('password')(e.target.value); clearErr('password'); }}
                style={{ ...inputStyle, paddingRight: 44, borderColor: errors.password ? '#f87171' : '#223047' }}
              />
              <EyeBtn show={showPwd} onToggle={() => setShowPwd((p) => !p)} />
            </div>
            {/* Strength meter */}
            {pwdStrength && (
              <div style={{ marginTop: 7 }}>
                <div style={{ display: 'flex', gap: 4 }}>
                  {[1, 2, 3, 4].map((i) => (
                    <div key={i} style={{ flex: 1, height: 3, borderRadius: 999, background: i <= pwdStrength.score ? pwdStrength.color : '#1e2d3d', transition: 'background .2s' }} />
                  ))}
                </div>
                <p style={{ color: pwdStrength.color, fontSize: 11, margin: '4px 0 0', fontWeight: 600 }}>{pwdStrength.label}</p>
              </div>
            )}
            <ErrMsg msg={errors.password} />
          </div>

          {/* Confirm password */}
          <div>
            <label style={labelStyle}>Confirm Password</label>
            <div style={{ position: 'relative' }}>
              <input
                type={showConfirm ? 'text' : 'password'}
                placeholder="Re-enter password"
                value={form.confirm}
                onChange={(e) => { set('confirm')(e.target.value); clearErr('confirm'); }}
                onKeyDown={(e) => e.key === 'Enter' && handleSubmit()}
                style={{ ...inputStyle, paddingRight: 44, borderColor: errors.confirm ? '#f87171' : '#223047' }}
              />
              <EyeBtn show={showConfirm} onToggle={() => setShowConfirm((p) => !p)} />
            </div>
            <ErrMsg msg={errors.confirm} />
          </div>

          {/* Security notice */}
          <div style={{ background: '#0c1622', border: '1px solid #1d3a5c', borderRadius: 12, padding: 12, display: 'flex', gap: 9, alignItems: 'center' }}>
            <span style={{ width: 18, height: 18, flexShrink: 0 }}>{ic(P.shield, '#5fa0ff')}</span>
            <span style={{ fontSize: 12, color: '#9fc6ff' }}>Secured with Firebase Auth · JWT sessions · End-to-end encrypted</span>
          </div>

          {/* Terms */}
          <button
            onClick={() => { set('agreed')(!form.agreed); clearErr('agreed'); }}
            style={{ display: 'flex', alignItems: 'flex-start', gap: 10, background: 'none', border: 'none', cursor: 'pointer', padding: 0, fontFamily: 'inherit', textAlign: 'left' }}
          >
            <div style={{ width: 20, height: 20, borderRadius: 6, border: form.agreed ? 'none' : '1.5px solid #2a3645', background: form.agreed ? 'linear-gradient(135deg,#388eff,#1e5fd0)' : 'transparent', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0, marginTop: 1, transition: 'background .15s' }}>
              {form.agreed && (
                <svg width="12" height="12" viewBox="0 0 12 12" fill="none" stroke="#fff" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round">
                  <polyline points="2,6 5,9 10,3" />
                </svg>
              )}
            </div>
            <span style={{ fontSize: 13, color: errors.agreed ? '#f87171' : '#8a97ab', lineHeight: 1.5 }}>
              I agree to the{' '}
              <span style={{ color: '#5fa0ff', fontWeight: 600 }}>Terms of Service</span>
              {' '}and{' '}
              <span style={{ color: '#5fa0ff', fontWeight: 600 }}>Privacy Policy</span>
            </span>
          </button>
          {errors.agreed && <p style={{ color: '#f87171', fontSize: 12, margin: '-6px 0 0 30px' }}>{errors.agreed}</p>}

          {/* Submit */}
          <button
            className="m-tap"
            onClick={handleSubmit}
            disabled={loading}
            style={{
              width: '100%',
              background: loading ? 'rgba(56,142,255,0.5)' : 'linear-gradient(135deg,#388eff,#1f63d6)',
              color: '#fff',
              border: 'none',
              borderRadius: 15,
              padding: 16,
              fontSize: 16,
              fontWeight: 700,
              cursor: loading ? 'default' : 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 8,
              marginTop: 4,
              fontFamily: 'inherit',
              transition: 'background .2s',
            }}
          >
            {loading ? (
              <>
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth={2.5} strokeLinecap="round">
                  <path d="M12 2v4M12 18v4M4.93 4.93l2.83 2.83M16.24 16.24l2.83 2.83M2 12h4M18 12h4M4.93 19.07l2.83-2.83M16.24 7.76l2.83-2.83">
                    <animateTransform attributeName="transform" type="rotate" from="0 12 12" to="360 12 12" dur="0.8s" repeatCount="indefinite" />
                  </path>
                </svg>
                Creating account…
              </>
            ) : 'Create Account'}
          </button>

          <p style={{ textAlign: 'center', color: '#8a97ab', fontSize: 13, margin: '4px 0 0' }}>
            Already have an account?{' '}
            <span className="m-tap" onClick={() => go('login')} style={{ color: '#5fa0ff', fontWeight: 600, cursor: 'pointer' }}>
              Sign in
            </span>
          </p>
        </div>
      </div>
    </div>
  );
}
