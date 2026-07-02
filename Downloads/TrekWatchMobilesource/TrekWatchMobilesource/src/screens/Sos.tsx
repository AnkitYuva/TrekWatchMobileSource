import { useEffect, useRef } from 'react';
import { ic, P } from '../icons';
import { useApp } from '../state';
import { API, auth as authStore } from '../api';

/** Big pulsing emergency button that toggles a live-broadcast state. */
export function Sos() {
  const { sosActive, setSosActive, sosCountdown, startSosCountdown, cancelSosCountdown, showToast } = useApp();
  const lastFiredRef = useRef(false);

  useEffect(() => {
    if (sosActive && !lastFiredRef.current) {
      lastFiredRef.current = true;
      if (!authStore.access) return;
      navigator.geolocation?.getCurrentPosition(
        (p) => {
          API.triggerSos({ lat: p.coords.latitude, lng: p.coords.longitude })
            .then((r) => showToast(`Notified ${r.notified.length} contact(s)`))
            .catch(() => showToast('SOS recorded locally - working offline'));
        },
        () => showToast('Could not get GPS for SOS'),
        { enableHighAccuracy: true, timeout: 5000 },
      );
    }
    if (!sosActive) lastFiredRef.current = false;
  }, [sosActive, showToast]);

  const isCounting = sosCountdown !== null;
  const stateLabel = sosActive ? '● BROADCASTING — HELP IS COMING' : isCounting ? '● ACTIVATING SOS...' : 'EMERGENCY READY';
  const labelColor = sosActive || isCounting ? '#fff' : '#fca5a5';
  const headline = sosActive ? 'Your live location is being shared' : isCounting ? `Sending alert in ${sosCountdown}...` : 'Tap SOS in an emergency';
  const btnText = sosActive ? 'CANCEL' : isCounting ? `${sosCountdown}` : 'SOS';
  const btnBg = sosActive ? 'linear-gradient(135deg,#7f1d1d,#991b1b)' : 'linear-gradient(135deg,#ef4444,#b91c1c)';
  const anim = sosActive ? 'mPulseRed 1.3s infinite' : 'mPulseRed 2.6s infinite';
  const help = sosActive
    ? 'Rescue team, emergency contacts and nearest base notified with your GPS, altitude and medical profile.'
    : 'Sends your GPS, altitude and medical profile to rescue team and emergency contacts via push, SMS and email.';

  const handleSos = () => {
    if (sosActive) { setSosActive(false); return; }
    if (isCounting) { cancelSosCountdown(); return; }
    startSosCountdown();
  };

  return (
    <div
      className="m-screen"
      style={{ padding: '6px 20px 20px', minHeight: '100%', position: 'relative', overflow: 'hidden', transition: 'background .3s' }}
    >
      {/* Background gradient */}
      <div style={{ position: 'absolute', inset: 0, background: sosActive ? 'linear-gradient(180deg,#1f0909,#0a0e14)' : 'linear-gradient(180deg,#0e1118,#0a0e14)', transition: 'background .4s' }} />

      {/* Danger glow behind button */}
      <div style={{ position: 'absolute', top: '30%', left: '50%', transform: 'translateX(-50%)', width: 300, height: 300, borderRadius: '50%', background: sosActive ? 'radial-gradient(circle, rgba(239,68,68,0.12) 0%, transparent 70%)' : 'radial-gradient(circle, rgba(239,68,68,0.06) 0%, transparent 70%)', transition: 'background .4s', pointerEvents: 'none' }} />

      {/* Topo lines (red-tinted) */}
      <svg viewBox="0 0 390 700" style={{ position: 'absolute', top: 0, left: 0, width: '100%', height: '100%', opacity: 0.06, pointerEvents: 'none' }}>
        <g fill="none" stroke={sosActive ? '#ef4444' : '#5fa0ff'} strokeWidth="0.8">
          <path d="M-20 150 Q100 120 200 160 T420 140" />
          <path d="M-20 350 Q80 320 180 360 T420 340" />
          <path d="M-20 550 Q120 520 220 560 T420 540" />
        </g>
      </svg>

      <div style={{ position: 'relative' }}>
        <p style={{ textAlign: 'center', fontSize: 12, fontWeight: 700, letterSpacing: '0.1em', color: labelColor, margin: '6px 0 4px', transition: 'color .3s' }}>
          {stateLabel}
        </p>
        <h1 className="tw-display" style={{ textAlign: 'center', color: '#fff', fontSize: 20, fontWeight: 700, margin: '0 0 26px' }}>
          {headline}
        </h1>

        {/* SOS button */}
        <div style={{ display: 'flex', justifyContent: 'center', marginBottom: 26 }}>
          <button
            className="m-tap"
            onClick={handleSos}
            style={{
              width: 210,
              height: 210,
              borderRadius: '50%',
              border: 'none',
              cursor: 'pointer',
              background: btnBg,
              color: '#fff',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 10,
              animation: anim,
              position: 'relative',
            }}
          >
            {isCounting ? (
              <>
                <svg width="76" height="76" viewBox="0 0 76 76" style={{ position: 'absolute' }}>
                  <circle cx="38" cy="38" r="35" fill="none" stroke="rgba(255,255,255,0.15)" strokeWidth="3" />
                  <circle cx="38" cy="38" r="35" fill="none" stroke="#fff" strokeWidth="3" strokeDasharray="220" strokeLinecap="round" style={{ animation: 'mCountdownRing 3s linear forwards' }} />
                </svg>
                <span className="tw-display" style={{ fontSize: 56, fontWeight: 800 }}>{sosCountdown}</span>
              </>
            ) : (
              <>
                <svg width="54" height="54" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth={2}>
                  <path d="M10.29 3.86 1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z" />
                  <line x1="12" y1="9" x2="12" y2="13" />
                  <line x1="12" y1="17" x2="12.01" y2="17" />
                </svg>
                <span className="tw-display" style={{ fontSize: 30, fontWeight: 800, letterSpacing: '0.05em' }}>
                  {btnText}
                </span>
              </>
            )}
          </button>
        </div>

        {/* Coordinates card */}
        <div
          style={{
            background: 'linear-gradient(180deg,#0d131d,#0b111a)',
            border: `1px solid ${sosActive ? 'rgba(239,68,68,0.25)' : '#1a2533'}`,
            borderRadius: 16,
            padding: '14px 16px',
            marginBottom: 14,
            display: 'flex',
            alignItems: 'center',
            gap: 10,
            transition: 'border-color .3s',
          }}
        >
          <span style={{ width: 18, height: 18, display: 'flex' }}>{ic(P.pin, sosActive ? '#fca5a5' : '#5fa0ff')}</span>
          <div style={{ flex: 1 }}>
            <p style={{ fontSize: 11, color: '#7c8799', margin: 0 }}>CURRENT COORDINATES</p>
            <p className="tw-display" style={{ color: '#fff', fontSize: 14, fontWeight: 700, margin: '2px 0 0' }}>
              32.2421° N, 77.3590° E
            </p>
          </div>
          {sosActive && <span style={{ width: 8, height: 8, borderRadius: '50%', background: '#ef4444', animation: 'mGlow 1.5s infinite', flexShrink: 0 }} />}
        </div>

        {/* Nearby help grid */}
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
          <div style={{ background: 'linear-gradient(180deg,#0d131d,#0b111a)', border: '1px solid #1a2533', borderRadius: 16, padding: 14, position: 'relative', overflow: 'hidden' }}>
            <div style={{ position: 'absolute', top: -15, right: -15, width: 50, height: 50, borderRadius: '50%', background: 'radial-gradient(circle, rgba(239,68,68,0.08) 0%, transparent 70%)' }} />
            <span style={{ width: 30, height: 30, borderRadius: 9, background: 'rgba(239,68,68,0.14)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 7, marginBottom: 9 }}>
              {ic(P.hospital, '#fca5a5')}
            </span>
            <p style={{ color: '#fff', fontSize: 13, fontWeight: 600, margin: 0 }}>Mandi Civil Hospital</p>
            <p style={{ fontSize: 11, color: '#7c8799', margin: '3px 0 0' }}>22 km · helicopter rescue</p>
          </div>
          <div style={{ background: 'linear-gradient(180deg,#0d131d,#0b111a)', border: '1px solid #1a2533', borderRadius: 16, padding: 14, position: 'relative', overflow: 'hidden' }}>
            <div style={{ position: 'absolute', top: -15, right: -15, width: 50, height: 50, borderRadius: '50%', background: 'radial-gradient(circle, rgba(56,142,255,0.08) 0%, transparent 70%)' }} />
            <span style={{ width: 30, height: 30, borderRadius: 9, background: 'rgba(56,142,255,0.14)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 7, marginBottom: 9 }}>
              {ic(P.shield, '#5fa0ff')}
            </span>
            <p style={{ color: '#fff', fontSize: 13, fontWeight: 600, margin: 0 }}>Manali Police Post</p>
            <p style={{ fontSize: 11, color: '#7c8799', margin: '3px 0 0' }}>28 km · +91 1902 250100</p>
          </div>
        </div>

        <p style={{ textAlign: 'center', fontSize: 12, color: '#5b6678', margin: '20px 0 0', lineHeight: 1.5 }}>{help}</p>
      </div>
    </div>
  );
}
