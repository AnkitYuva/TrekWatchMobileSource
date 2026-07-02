import { useState } from 'react';
import { FIRST_AID_CARDS } from '../data';
import { useApp } from '../state';
import { API, auth as authStore } from '../api';

export function FirstAid() {
  const { go, showToast, startSosCountdown } = useApp();
  const [expanded, setExpanded] = useState<string | null>(null);
  const [search, setSearch] = useState('');

  // AI symptom-checker state
  const [symptomQuery, setSymptomQuery] = useState('');
  const [altitudeQuery, setAltitudeQuery] = useState('');
  const [aiLoading, setAiLoading] = useState(false);
  const [aiReply, setAiReply] = useState<string | null>(null);

  const filtered = FIRST_AID_CARDS.filter((c) => {
    if (!search) return true;
    const q = search.toLowerCase();
    return (
      c.title.toLowerCase().includes(q) ||
      c.symptoms.some((s) => s.toLowerCase().includes(q)) ||
      c.steps.some((s) => s.toLowerCase().includes(q))
    );
  });

  const askAi = async () => {
    if (!symptomQuery.trim()) {
      showToast('Describe what you feel first');
      return;
    }
    if (!authStore.access) {
      showToast('Sign in to use the AI assistant');
      return;
    }
    setAiLoading(true);
    setAiReply(null);
    try {
      const altM = altitudeQuery ? parseInt(altitudeQuery, 10) : undefined;
      const result = await API.aiFirstAid({ symptoms: symptomQuery.trim(), altitudeM: altM });
      setAiReply(result.reply || 'No reply received.');
    } catch (e) {
      setAiReply(`Could not reach the AI assistant. Use the cards below — they cover the most common trekking emergencies.\n\n(Error: ${(e as Error).message})`);
    } finally {
      setAiLoading(false);
    }
  };

  return (
    <div className="m-screen" style={{ padding: '6px 20px 100px', position: 'relative' }}>
      {/* Background — soft red wash */}
      <div style={{ position: 'absolute', top: -40, right: -40, width: 200, height: 200, borderRadius: '50%', background: 'radial-gradient(circle, rgba(239,68,68,0.08) 0%, transparent 70%)', pointerEvents: 'none' }} />
      <svg viewBox="0 0 390 700" style={{ position: 'absolute', top: 0, left: 0, width: '100%', height: '100%', opacity: 0.05, pointerEvents: 'none' }}>
        <g fill="none" stroke="#ef4444" strokeWidth="0.8">
          <path d="M-20 160 Q100 130 200 170 T420 150" />
          <path d="M-20 380 Q80 350 180 390 T420 370" />
        </g>
      </svg>

      <div style={{ position: 'relative' }}>
        {/* Header */}
        <button onClick={() => go('home')} style={{ background: 'none', border: 'none', color: '#5fa0ff', cursor: 'pointer', fontSize: 14, fontWeight: 600, padding: '6px 0 10px', display: 'flex', alignItems: 'center', gap: 5, fontFamily: 'inherit' }}>
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.5} strokeLinecap="round"><path d="m15 18-6-6 6-6" /></svg>
          Home
        </button>

        <h1 className="tw-display" style={{ color: '#fff', fontSize: 23, fontWeight: 700, margin: '0 0 4px' }}>
          First Aid Guide
        </h1>
        <p style={{ color: '#7c8799', fontSize: 13, margin: '0 0 16px' }}>
          Trail emergencies — symptoms, immediate steps, when to evacuate.
        </p>

        {/* Emergency action row */}
        <div style={{ display: 'flex', gap: 10, marginBottom: 18 }}>
          <button
            onClick={() => { startSosCountdown(); go('sos'); }}
            style={{ flex: 1, background: 'linear-gradient(135deg,#ef4444,#b91c1c)', color: '#fff', border: 'none', borderRadius: 14, padding: '14px 12px', fontSize: 14, fontWeight: 700, cursor: 'pointer', fontFamily: 'inherit', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8, boxShadow: '0 4px 16px rgba(239,68,68,0.3)' }}
          >
            <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.2}>
              <path d="M10.29 3.86 1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z" />
              <line x1="12" y1="9" x2="12" y2="13" /><line x1="12" y1="17" x2="12.01" y2="17" />
            </svg>
            Trigger SOS
          </button>
          <a
            href="tel:112"
            style={{ flex: 1, background: 'rgba(74,222,128,0.12)', color: '#4ade80', border: '1px solid rgba(74,222,128,0.35)', borderRadius: 14, padding: '14px 12px', fontSize: 14, fontWeight: 700, cursor: 'pointer', fontFamily: 'inherit', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8, textDecoration: 'none' }}
          >
            <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
              <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.13.96.36 1.9.7 2.81a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.91.34 1.85.57 2.81.7A2 2 0 0 1 22 16.92z" />
            </svg>
            Call 112
          </a>
        </div>

        {/* AI symptom checker */}
        <div style={{ background: 'linear-gradient(135deg, rgba(168,85,247,0.1), rgba(124,58,237,0.04))', border: '1px solid rgba(168,85,247,0.3)', borderRadius: 16, padding: 16, marginBottom: 18 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 10 }}>
            <span style={{ fontSize: 18 }}>🤖</span>
            <p className="tw-display" style={{ color: '#fff', fontSize: 14, fontWeight: 700, margin: 0 }}>AI Symptom Checker</p>
          </div>
          <p style={{ color: '#b8a3d4', fontSize: 12, margin: '0 0 10px', lineHeight: 1.5 }}>
            Describe what you feel. The assistant will suggest immediate steps and red-flag signs that need evacuation.
          </p>
          <textarea
            value={symptomQuery}
            onChange={(e) => setSymptomQuery(e.target.value)}
            placeholder="e.g. throbbing headache for 2 hours, dizzy, no appetite"
            rows={3}
            style={{ width: '100%', background: 'rgba(168,85,247,0.06)', border: '1px solid rgba(168,85,247,0.2)', borderRadius: 10, padding: '10px 12px', fontSize: 13, color: '#fff', outline: 'none', boxSizing: 'border-box', fontFamily: 'inherit', resize: 'none', marginBottom: 10 }}
          />
          <div style={{ display: 'flex', gap: 10, alignItems: 'center', marginBottom: 10 }}>
            <input
              type="number"
              value={altitudeQuery}
              onChange={(e) => setAltitudeQuery(e.target.value)}
              placeholder="Altitude (m)"
              style={{ flex: 1, background: 'rgba(168,85,247,0.06)', border: '1px solid rgba(168,85,247,0.2)', borderRadius: 10, padding: '10px 12px', fontSize: 13, color: '#fff', outline: 'none', boxSizing: 'border-box', fontFamily: 'inherit' }}
            />
            <button
              onClick={askAi}
              disabled={aiLoading}
              style={{ background: aiLoading ? 'rgba(168,85,247,0.4)' : 'linear-gradient(135deg,#a855f7,#7c3aed)', color: '#fff', border: 'none', borderRadius: 10, padding: '10px 18px', fontSize: 13, fontWeight: 700, cursor: aiLoading ? 'default' : 'pointer', fontFamily: 'inherit', display: 'flex', alignItems: 'center', gap: 6 }}
            >
              {aiLoading ? (
                <>
                  <span style={{ width: 12, height: 12, border: '2px solid rgba(255,255,255,0.3)', borderTopColor: '#fff', borderRadius: '50%', display: 'inline-block', animation: 'mSpin 0.7s linear infinite' }} />
                  Asking
                </>
              ) : 'Ask AI'}
            </button>
          </div>
          {aiReply && (
            <div style={{ background: 'rgba(0,0,0,0.3)', border: '1px solid rgba(168,85,247,0.2)', borderRadius: 10, padding: 12, marginTop: 6 }}>
              <p style={{ color: '#e2d6ff', fontSize: 12.5, margin: 0, lineHeight: 1.55, whiteSpace: 'pre-wrap' }}>
                {aiReply}
              </p>
            </div>
          )}
          <p style={{ color: '#7a6894', fontSize: 10, margin: '8px 0 0', lineHeight: 1.5 }}>
            ⚠️ Not a substitute for professional medical care. In serious cases, trigger SOS and call 112.
          </p>
        </div>

        {/* Search */}
        <div style={{ position: 'relative', marginBottom: 14 }}>
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#5b6678" strokeWidth={2} style={{ position: 'absolute', left: 14, top: '50%', transform: 'translateY(-50%)' }}><circle cx="11" cy="11" r="8" /><line x1="21" y1="21" x2="16.65" y2="16.65" /></svg>
          <input
            type="text"
            placeholder="Search symptoms or conditions…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            style={{ width: '100%', background: '#0d131d', border: '1px solid #1a2533', borderRadius: 13, padding: '11px 14px 11px 40px', fontSize: 13, color: '#fff', outline: 'none', boxSizing: 'border-box', fontFamily: 'inherit' }}
          />
        </div>

        {/* Condition cards */}
        <p className="tw-display" style={{ color: '#fff', fontSize: 14, fontWeight: 700, margin: '6px 0 10px' }}>
          Common trail emergencies
        </p>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          {filtered.length === 0 && (
            <p style={{ color: '#5b6678', fontSize: 13, textAlign: 'center', padding: 14 }}>No conditions match "{search}".</p>
          )}
          {filtered.map((c) => {
            const isOpen = expanded === c.id;
            return (
              <div
                key={c.id}
                style={{
                  background: c.urgencyBg,
                  border: `1px solid ${c.urgencyColor}44`,
                  borderRadius: 14,
                  overflow: 'hidden',
                  transition: 'border-color .2s',
                }}
              >
                <button
                  className="m-tap"
                  onClick={() => setExpanded(isOpen ? null : c.id)}
                  style={{ width: '100%', background: 'none', border: 'none', cursor: 'pointer', fontFamily: 'inherit', padding: 14, display: 'flex', alignItems: 'center', gap: 12, textAlign: 'left' }}
                >
                  <span style={{ fontSize: 26, flexShrink: 0 }}>{c.emoji}</span>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <p style={{ color: '#fff', fontSize: 14, fontWeight: 700, margin: '0 0 3px' }}>{c.title}</p>
                    <span style={{ fontSize: 9, fontWeight: 800, color: c.urgencyColor, letterSpacing: '0.06em', padding: '2px 7px', borderRadius: 999, background: `${c.urgencyColor}22`, textTransform: 'uppercase' }}>
                      {c.urgency}
                    </span>
                  </div>
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke={c.urgencyColor} strokeWidth={2.5} style={{ transition: 'transform .2s', transform: isOpen ? 'rotate(90deg)' : 'none', flexShrink: 0 }}>
                    <path d="m9 18 6-6-6-6" />
                  </svg>
                </button>

                {isOpen && (
                  <div style={{ padding: '0 14px 14px', display: 'flex', flexDirection: 'column', gap: 14 }}>
                    {/* Symptoms */}
                    <div>
                      <p style={{ color: c.urgencyColor, fontSize: 11, fontWeight: 700, letterSpacing: '0.08em', margin: '0 0 6px', textTransform: 'uppercase' }}>Symptoms</p>
                      {c.symptoms.map((s, i) => (
                        <p key={i} style={{ color: '#cdd8e8', fontSize: 12.5, margin: '4px 0', display: 'flex', gap: 6 }}>
                          <span style={{ color: c.urgencyColor, flexShrink: 0 }}>•</span> {s}
                        </p>
                      ))}
                    </div>
                    {/* Steps */}
                    <div>
                      <p style={{ color: c.urgencyColor, fontSize: 11, fontWeight: 700, letterSpacing: '0.08em', margin: '0 0 6px', textTransform: 'uppercase' }}>Immediate steps</p>
                      <ol style={{ color: '#cdd8e8', fontSize: 12.5, margin: 0, paddingLeft: 18, lineHeight: 1.7 }}>
                        {c.steps.map((s, i) => (
                          <li key={i} style={{ marginBottom: 4 }}>{s}</li>
                        ))}
                      </ol>
                    </div>
                    {/* When to evacuate */}
                    <div style={{ background: 'rgba(239,68,68,0.06)', border: '1px solid rgba(239,68,68,0.2)', borderRadius: 10, padding: 10 }}>
                      <p style={{ color: '#fca5a5', fontSize: 11, fontWeight: 700, margin: '0 0 4px' }}>🚨 When to evacuate / SOS</p>
                      <p style={{ color: '#e5b5b5', fontSize: 12, margin: 0, lineHeight: 1.5 }}>
                        {c.urgency === 'critical'
                          ? 'Any symptom getting worse → trigger SOS immediately. Descend / move person to lower altitude.'
                          : c.urgency === 'high'
                          ? 'If symptoms persist >2 hours or worsen, or you see confusion / unconsciousness → trigger SOS.'
                          : 'If pain becomes unbearable, swelling spreads, or person cannot walk → trigger SOS.'}
                      </p>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {/* Emergency kit checklist */}
        <div style={{ background: '#0d131d', border: '1px solid #1a2533', borderRadius: 14, padding: 14, marginTop: 18 }}>
          <p style={{ color: '#aeb9c9', fontSize: 12, fontWeight: 700, margin: '0 0 8px' }}>🎒 Carry these on every trek</p>
          {[
            'Personal first-aid kit (sterile dressings, bandages, antiseptic)',
            'Painkillers + anti-inflammatory (paracetamol, ibuprofen)',
            'Diamox (acetazolamide) for altitude — consult doctor first',
            'ORS / electrolytes sachets',
            'Antihistamine (loratadine) for allergic reactions',
            'Antibiotic ointment + butterfly bandages',
            'Space blanket for hypothermia',
            'Whistle + headlamp + spare batteries',
          ].map((item, i) => (
            <p key={i} style={{ color: '#7c8799', fontSize: 12, margin: '4px 0', display: 'flex', gap: 6 }}>
              <span style={{ color: '#4ade80' }}>✓</span> {item}
            </p>
          ))}
        </div>

        {/* Manage contacts shortcut */}
        <button
          onClick={() => go('contacts')}
          style={{ width: '100%', marginTop: 14, background: 'rgba(56,142,255,0.08)', border: '1px solid rgba(56,142,255,0.25)', color: '#7fb4ff', borderRadius: 14, padding: 13, fontSize: 13, fontWeight: 600, cursor: 'pointer', fontFamily: 'inherit', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8 }}
        >
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}><path d="M19 14c1.5-1.5 3-3.4 3-5.5A4.5 4.5 0 0 0 12 5 4.5 4.5 0 0 0 2 8.5c0 2.1 1.5 4 3 5.5l7 7z" /></svg>
          Manage emergency contacts
        </button>
      </div>
    </div>
  );
}
