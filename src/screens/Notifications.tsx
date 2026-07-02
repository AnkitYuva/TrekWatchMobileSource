import { useState } from 'react';
import { NOTIFS } from '../data';
import { useApp } from '../state';

type FilterTab = 'all' | 'unread';

/** Weather / route / AI / reminder notification feed with read-state and filtering. */
export function Notifications() {
  const { go, notifsRead, markNotifRead, markAllNotifsRead } = useApp();
  const [filter, setFilter] = useState<FilterTab>('all');

  const unreadCount = NOTIFS.filter((n) => !notifsRead.has(n.id)).length;
  const visible = filter === 'unread' ? NOTIFS.filter((n) => !notifsRead.has(n.id)) : NOTIFS;

  return (
    <div className="m-screen" style={{ padding: '6px 20px 20px', position: 'relative' }}>
      {/* Background */}
      <div style={{ position: 'absolute', top: -30, left: -50, width: 180, height: 180, borderRadius: '50%', background: 'radial-gradient(circle, rgba(168,85,247,0.06) 0%, transparent 70%)', pointerEvents: 'none' }} />
      <svg viewBox="0 0 390 700" style={{ position: 'absolute', top: 0, left: 0, width: '100%', height: '100%', opacity: 0.05, pointerEvents: 'none' }}>
        <g fill="none" stroke="#c084fc" strokeWidth="0.8">
          <path d="M-20 200 Q100 170 200 210 T420 190" />
          <path d="M-20 420 Q80 390 180 430 T420 410" />
        </g>
      </svg>

      {/* Header */}
      <button
        onClick={() => go('home')}
        style={{ background: 'none', border: 'none', color: '#5fa0ff', cursor: 'pointer', fontSize: 14, fontWeight: 600, padding: '6px 0 10px', display: 'flex', alignItems: 'center', gap: 5, fontFamily: 'inherit' }}
      >
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round"><path d="m15 18-6-6 6-6" /></svg>
        Home
      </button>

      <div style={{ display: 'flex', alignItems: 'center', marginBottom: 14 }}>
        <div style={{ flex: 1 }}>
          <h1 className="tw-display" style={{ color: '#fff', fontSize: 23, fontWeight: 700, margin: 0 }}>
            Notifications
            {unreadCount > 0 && (
              <span style={{ marginLeft: 9, background: '#388eff', color: '#fff', fontSize: 11, fontWeight: 700, borderRadius: 99, padding: '2px 7px', verticalAlign: 'middle' }}>
                {unreadCount}
              </span>
            )}
          </h1>
        </div>
        {unreadCount > 0 && (
          <button
            onClick={markAllNotifsRead}
            style={{ background: 'none', border: 'none', color: '#5fa0ff', fontSize: 13, fontWeight: 600, cursor: 'pointer', fontFamily: 'inherit', padding: 0 }}
          >
            Mark all read
          </button>
        )}
      </div>

      {/* Filter tabs */}
      <div style={{ display: 'flex', background: 'rgba(255,255,255,0.05)', borderRadius: 10, padding: 3, marginBottom: 16, gap: 3 }}>
        {(['all', 'unread'] as FilterTab[]).map((tab) => (
          <button
            key={tab}
            onClick={() => setFilter(tab)}
            style={{
              flex: 1,
              padding: '8px 0',
              borderRadius: 8,
              border: 'none',
              fontSize: 13,
              fontWeight: 600,
              cursor: 'pointer',
              fontFamily: 'inherit',
              background: filter === tab ? 'rgba(56,142,255,0.2)' : 'transparent',
              color: filter === tab ? '#5fa0ff' : '#6b7f96',
              transition: 'background .15s, color .15s',
            }}
          >
            {tab === 'all' ? `All (${NOTIFS.length})` : `Unread (${unreadCount})`}
          </button>
        ))}
      </div>

      {visible.length === 0 ? (
        <div style={{ textAlign: 'center', padding: '48px 0' }}>
          <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="#2a3645" strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round" style={{ marginBottom: 12 }}>
            <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9" />
            <path d="M13.73 21a2 2 0 0 1-3.46 0" />
          </svg>
          <p style={{ color: '#5b6678', fontSize: 14 }}>No unread notifications</p>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          {visible.map((n) => {
            const isRead = notifsRead.has(n.id);
            return (
              <button
                key={n.id}
                className="m-tap"
                onClick={() => markNotifRead(n.id)}
                style={{
                  width: '100%',
                  background: isRead ? '#0a0f18' : '#0d131d',
                  border: `1px solid ${isRead ? '#141d29' : '#1e3152'}`,
                  borderRadius: 15,
                  padding: 14,
                  display: 'flex',
                  gap: 12,
                  cursor: 'pointer',
                  textAlign: 'left',
                  fontFamily: 'inherit',
                  opacity: isRead ? 0.65 : 1,
                  transition: 'opacity .2s, background .2s',
                }}
              >
                <span style={{ width: 38, height: 38, borderRadius: 11, background: n.bg, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 9, flexShrink: 0 }}>
                  {n.icon}
                </span>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                    <span style={{ color: isRead ? '#8a97ab' : '#fff', fontSize: 14, fontWeight: isRead ? 500 : 600 }}>{n.title}</span>
                    {!isRead && <span style={{ width: 7, height: 7, borderRadius: '50%', background: '#388eff', flexShrink: 0 }} />}
                    <span style={{ marginLeft: 'auto', fontSize: 11, color: '#6b7689', flexShrink: 0 }}>{n.time}</span>
                  </div>
                  <p style={{ color: '#8a97ab', fontSize: 12, margin: '3px 0 0', lineHeight: 1.5 }}>{n.text}</p>
                </div>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
