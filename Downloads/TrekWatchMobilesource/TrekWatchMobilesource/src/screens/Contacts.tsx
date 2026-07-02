import { useEffect, useState } from 'react';
import { useApp } from '../state';
import { API, auth as authStore } from '../api';

interface BackendContact {
  id: string;
  name: string;
  phone: string;
  relation: string;
  isPrimary: boolean;
}

// Small initials helper
function initialsOf(name: string) {
  return name.split(/\s+/).filter(Boolean).map((p) => p[0]).join('').toUpperCase().slice(0, 2);
}

const TINTS = [
  'linear-gradient(135deg,#e8702a,#c25316)',
  'linear-gradient(135deg,#388eff,#1f63d6)',
  'linear-gradient(135deg,#22c55e,#15803d)',
  'linear-gradient(135deg,#a855f7,#7e22ce)',
  'linear-gradient(135deg,#f59e0b,#b45309)',
];

/** Emergency contacts notified automatically on SOS, with call buttons + add form. */
export function Contacts() {
  const { go, callContact, showToast } = useApp();

  const [contacts, setContacts] = useState<BackendContact[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Add form state
  const [showAdd, setShowAdd] = useState(false);
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [relation, setRelation] = useState('Family');
  const [isPrimary, setIsPrimary] = useState(false);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const load = async () => {
    if (!authStore.access) {
      setLoading(false);
      setError('Sign in to manage your emergency contacts');
      return;
    }
    setLoading(true);
    try {
      const list = await API.contacts();
      setContacts(list);
      setError(null);
    } catch (e) {
      setError('Could not load contacts - working offline');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const validatePhone = (p: string) => {
    // Accept E.164 (+countrycode + digits) or 10-digit Indian → we normalize to +91 prefix
    const trimmed = p.replace(/[\s\-()]/g, '');
    if (/^\+\d{10,15}$/.test(trimmed)) return trimmed;
    if (/^\d{10}$/.test(trimmed)) return `+91${trimmed}`;
    return null;
  };

  const submitAdd = async () => {
    setFormError(null);
    if (!name.trim()) { setFormError('Name is required'); return; }
    const normalized = validatePhone(phone);
    if (!normalized) {
      setFormError('Phone must be a valid number (E.164 like +917894385484, or 10-digit Indian)');
      return;
    }
    if (!authStore.access) {
      setFormError('You must be signed in to add a contact');
      return;
    }
    setSaving(true);
    try {
      await API.addContact({ name: name.trim(), phone: normalized, relation, isPrimary });
      showToast(`Saved: ${name.trim()} (${normalized})`);
      setName(''); setPhone(''); setIsPrimary(false); setRelation('Family');
      setShowAdd(false);
      await load();
    } catch (e) {
      setFormError((e as Error).message || 'Save failed');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="m-screen" style={{ padding: '6px 20px 24px', position: 'relative' }}>
      <div style={{ position: 'absolute', top: 40, right: -50, width: 180, height: 180, borderRadius: '50%', background: 'radial-gradient(circle, rgba(74,222,128,0.06) 0%, transparent 70%)', pointerEvents: 'none' }} />
      <svg viewBox="0 0 390 700" style={{ position: 'absolute', top: 0, left: 0, width: '100%', height: '100%', opacity: 0.06, pointerEvents: 'none' }}>
        <g fill="none" stroke="#4ade80" strokeWidth="0.8">
          <path d="M-20 180 Q100 150 200 190 T420 170" />
          <path d="M-20 400 Q80 370 180 410 T420 390" />
        </g>
      </svg>

      <div style={{ position: 'relative' }}>
        <button
          onClick={() => go('profile')}
          style={{ background: 'none', border: 'none', color: '#5fa0ff', cursor: 'pointer', fontSize: 14, fontWeight: 600, padding: '6px 0 10px', display: 'flex', alignItems: 'center', gap: 5, fontFamily: 'inherit' }}
        >
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round"><path d="m15 18-6-6 6-6" /></svg>
          Profile
        </button>

        <h1 className="tw-display" style={{ color: '#fff', fontSize: 23, fontWeight: 700, margin: '0 0 4px' }}>
          Emergency Contacts
        </h1>
        <p style={{ color: '#7c8799', fontSize: 13, margin: '0 0 18px' }}>
          Notified automatically when you trigger SOS.
        </p>

        {loading && (
          <p style={{ color: '#5b6678', fontSize: 13, padding: 14, textAlign: 'center' }}>Loading…</p>
        )}

        {error && (
          <div style={{ background: 'rgba(239,68,68,0.08)', border: '1px solid rgba(239,68,68,0.25)', borderRadius: 12, padding: 13, marginBottom: 14, color: '#fca5a5', fontSize: 13 }}>
            {error}
          </div>
        )}

        {!loading && !error && contacts.length === 0 && (
          <div style={{ background: 'rgba(56,142,255,0.08)', border: '1px dashed rgba(56,142,255,0.3)', borderRadius: 14, padding: 18, marginBottom: 14, textAlign: 'center' }}>
            <p style={{ color: '#9fc6ff', fontSize: 14, margin: '0 0 6px', fontWeight: 600 }}>No contacts yet</p>
            <p style={{ color: '#7c8799', fontSize: 12, margin: 0 }}>Add at least one so SOS can reach someone for you.</p>
          </div>
        )}

        <div style={{ display: 'flex', flexDirection: 'column', gap: 12, marginBottom: 14 }}>
          {contacts.map((c, idx) => (
            <div key={c.id} style={{ background: 'linear-gradient(180deg,#0d131d,#0b111a)', border: '1px solid #1a2533', borderRadius: 16, padding: 15, display: 'flex', alignItems: 'center', gap: 13 }}>
              <div style={{ width: 46, height: 46, borderRadius: '50%', background: TINTS[idx % TINTS.length], display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#fff', fontWeight: 700, fontSize: 15, flexShrink: 0 }}>
                {initialsOf(c.name)}
              </div>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <span style={{ color: '#fff', fontSize: 15, fontWeight: 600 }}>{c.name}</span>
                  {c.isPrimary && (
                    <span style={{ fontSize: 9, fontWeight: 700, padding: '2px 7px', borderRadius: 999, background: 'rgba(56,142,255,0.18)', color: '#7fb4ff' }}>
                      PRIMARY
                    </span>
                  )}
                </div>
                <p style={{ color: '#8a97ab', fontSize: 12, margin: '2px 0 0' }}>
                  {c.relation} · {c.phone}
                </p>
              </div>
              <button
                className="m-tap"
                onClick={() => callContact(c.name)}
                style={{ width: 38, height: 38, borderRadius: 12, background: 'rgba(74,222,128,0.12)', border: '1px solid rgba(74,222,128,0.25)', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', flexShrink: 0, padding: 0 }}
              >
                <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="#4ade80" strokeWidth={2}>
                  <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.13.96.36 1.9.7 2.81a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.91.34 1.85.57 2.81.7A2 2 0 0 1 22 16.92z" />
                </svg>
              </button>
            </div>
          ))}
        </div>

        {!showAdd && (
          <button
            className="m-tap"
            onClick={() => { setShowAdd(true); setFormError(null); }}
            style={{ width: '100%', background: 'linear-gradient(180deg,#0f1620,#0b111a)', border: '1px dashed #2a3a4f', color: '#9fc6ff', borderRadius: 15, padding: 15, fontSize: 14, fontWeight: 600, cursor: 'pointer', fontFamily: 'inherit', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8 }}
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.5} strokeLinecap="round">
              <line x1="12" y1="5" x2="12" y2="19" />
              <line x1="5" y1="12" x2="19" y2="12" />
            </svg>
            Add Emergency Contact
          </button>
        )}

        {showAdd && (
          <div style={{ background: 'linear-gradient(180deg,#0d131d,#0b111a)', border: '1px solid #1a2533', borderRadius: 16, padding: 18, marginTop: 4 }}>
            <p className="tw-display" style={{ color: '#fff', fontSize: 14, fontWeight: 700, margin: '0 0 12px' }}>
              New emergency contact
            </p>

            <label style={labelStyle}>Full name</label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Priya Mehta"
              style={inputStyle}
            />

            <label style={{ ...labelStyle, marginTop: 12 }}>Phone number</label>
            <input
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="+91 78943 85484  (or 10-digit)"
              style={inputStyle}
              inputMode="tel"
              autoComplete="tel"
            />
            <p style={{ color: '#5b6678', fontSize: 11, margin: '4px 0 0' }}>
              We send SMS + WhatsApp to this number when SOS is triggered.
            </p>

            <label style={{ ...labelStyle, marginTop: 12 }}>Relation</label>
            <select
              value={relation}
              onChange={(e) => setRelation(e.target.value)}
              style={{ ...inputStyle, appearance: 'none' }}
            >
              {['Family', 'Spouse', 'Parent', 'Sibling', 'Child', 'Friend', 'Trek Lead', 'Rescue', 'Self'].map((r) => (
                <option key={r} value={r} style={{ background: '#0d131d' }}>{r}</option>
              ))}
            </select>

            <label style={{ display: 'flex', alignItems: 'center', gap: 8, marginTop: 14, cursor: 'pointer' }}>
              <input
                type="checkbox"
                checked={isPrimary}
                onChange={(e) => setIsPrimary(e.target.checked)}
                style={{ width: 16, height: 16, accentColor: '#388eff' }}
              />
              <span style={{ color: '#aeb9c9', fontSize: 13 }}>Mark as primary contact</span>
            </label>

            {formError && (
              <p style={{ color: '#fca5a5', fontSize: 12, margin: '12px 0 0' }}>{formError}</p>
            )}

            <div style={{ display: 'flex', gap: 10, marginTop: 16 }}>
              <button
                className="m-tap"
                onClick={() => { setShowAdd(false); setFormError(null); }}
                disabled={saving}
                style={{ flex: 1, background: 'transparent', border: '1px solid #2a3a4f', color: '#aeb9c9', borderRadius: 12, padding: 12, fontSize: 14, fontWeight: 600, cursor: 'pointer', fontFamily: 'inherit' }}
              >
                Cancel
              </button>
              <button
                className="m-tap"
                onClick={submitAdd}
                disabled={saving}
                style={{ flex: 1, background: saving ? 'rgba(56,142,255,0.4)' : 'linear-gradient(135deg,#388eff,#1f63d6)', color: '#fff', border: 'none', borderRadius: 12, padding: 12, fontSize: 14, fontWeight: 700, cursor: saving ? 'default' : 'pointer', fontFamily: 'inherit' }}
              >
                {saving ? 'Saving…' : 'Save contact'}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

const labelStyle: React.CSSProperties = {
  display: 'block',
  color: '#7fb4ff',
  fontSize: 11,
  fontWeight: 700,
  letterSpacing: '0.06em',
  textTransform: 'uppercase',
  margin: '0 0 6px',
};

const inputStyle: React.CSSProperties = {
  width: '100%',
  background: 'rgba(56,142,255,0.06)',
  border: '1px solid rgba(56,142,255,0.18)',
  borderRadius: 12,
  padding: '12px 14px',
  fontSize: 14,
  color: '#fff',
  outline: 'none',
  boxSizing: 'border-box',
  fontFamily: 'inherit',
};
