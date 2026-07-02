/** iOS-style status bar pinned to the top of the phone frame. */
export function StatusBar() {
  return (
    <div
      style={{
        height: 52,
        flexShrink: 0,
        display: 'flex',
        alignItems: 'flex-end',
        justifyContent: 'space-between',
        padding: '0 28px 7px',
        color: '#fff',
        zIndex: 100,
        position: 'relative',
      }}
    >
      <span className="tw-display" style={{ fontSize: 14, fontWeight: 700 }}>
        9:41
      </span>
      <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
        <svg width="17" height="12" viewBox="0 0 17 12" fill="#fff">
          <rect x="0" y="7" width="3" height="5" rx="1" />
          <rect x="4.5" y="4.5" width="3" height="7.5" rx="1" />
          <rect x="9" y="2" width="3" height="10" rx="1" />
          <rect x="13.5" y="0" width="3" height="12" rx="1" />
        </svg>
        <svg width="17" height="12" viewBox="0 0 17 12" fill="#fff">
          <path
            d="M8.5 2.5c2.3 0 4.4.9 6 2.4l-1.4 1.4A6.6 6.6 0 0 0 8.5 4.5c-1.8 0-3.4.7-4.6 1.8L2.5 4.9A8.6 8.6 0 0 1 8.5 2.5z"
            opacity="0.9"
          />
          <circle cx="8.5" cy="9.5" r="1.8" />
        </svg>
        <div
          style={{
            width: 24,
            height: 12,
            border: '1.5px solid rgba(255,255,255,0.6)',
            borderRadius: 3,
            padding: 1.5,
            display: 'flex',
          }}
        >
          <div style={{ flex: 1, background: '#fff', borderRadius: 1 }} />
        </div>
      </div>
    </div>
  );
}
