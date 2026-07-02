import { ic, P } from '../icons';
import { useApp } from '../state';
import type { Screen } from '../state';

interface Tab {
  label: string;
  to: Screen;
  path: string;
}

const LEFT: Tab[] = [
  { label: 'Home', to: 'home', path: P.home },
  { label: 'Track', to: 'map', path: P.map },
];

const RIGHT: Tab[] = [
  { label: 'Weather', to: 'weather', path: P.cloud },
  { label: 'Profile', to: 'profile', path: P.user },
];

function TabItem({ tab }: { tab: Tab }) {
  const { screen, go } = useApp();
  const active = screen === tab.to;
  const color = active ? '#5fa0ff' : '#5b6678';
  return (
    <div
      className="m-tab m-tap"
      onClick={() => go(tab.to)}
      style={{
        flex: 1,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        gap: 4,
        cursor: 'pointer',
        color,
      }}
    >
      <span style={{ width: 23, height: 23, display: 'flex' }}>{ic(tab.path, color)}</span>
      <span style={{ fontSize: 10, fontWeight: 600 }}>{tab.label}</span>
    </div>
  );
}

/** Bottom tab bar with the floating center SOS button. */
export function TabBar() {
  const { go } = useApp();
  return (
    <div
      style={{
        flexShrink: 0,
        background: 'rgba(10,14,20,0.96)',
        backdropFilter: 'blur(14px)',
        borderTop: '1px solid #18222f',
        padding: '9px 14px 26px',
        display: 'flex',
        alignItems: 'flex-end',
        justifyContent: 'space-between',
        position: 'relative',
      }}
    >
      {LEFT.map((t) => (
        <TabItem key={t.to} tab={t} />
      ))}

      {/* center SOS */}
      <div className="m-tap" onClick={() => go('sos')} style={{ flex: '0 0 auto', margin: '0 6px', cursor: 'pointer' }}>
        <div
          style={{
            width: 58,
            height: 58,
            borderRadius: '50%',
            background: 'linear-gradient(135deg,#ef4444,#b91c1c)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            marginTop: -26,
            boxShadow: '0 8px 22px rgba(239,68,68,0.4)',
            border: '4px solid #0a0e14',
          }}
        >
          <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth={2.4}>
            <path d="M10.29 3.86 1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z" />
            <line x1="12" y1="9" x2="12" y2="13" />
            <line x1="12" y1="17" x2="12.01" y2="17" />
          </svg>
        </div>
      </div>

      {RIGHT.map((t) => (
        <TabItem key={t.to} tab={t} />
      ))}
    </div>
  );
}
