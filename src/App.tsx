import type { ReactNode } from 'react';
import { StatusBar } from './components/StatusBar';
import { TabBar } from './components/TabBar';
import { AppProvider, ENTRY_SCREENS, TAB_SCREENS, useApp } from './state';

function Toast() {
  const { toast } = useApp();
  if (!toast) return null;
  return (
    <div
      style={{
        position: 'absolute',
        bottom: 90,
        left: '50%',
        transform: 'translateX(-50%)',
        background: 'rgba(20,32,48,0.96)',
        border: '1px solid rgba(56,142,255,0.3)',
        borderRadius: 12,
        padding: '11px 18px',
        color: '#e7edf6',
        fontSize: 13,
        fontWeight: 500,
        whiteSpace: 'nowrap',
        zIndex: 999,
        backdropFilter: 'blur(8px)',
        boxShadow: '0 8px 32px rgba(0,0,0,0.4)',
        maxWidth: 300,
        textAlign: 'center',
        pointerEvents: 'none',
      }}
    >
      {toast}
    </div>
  );
}
import type { Screen } from './state';

import { Splash } from './screens/Splash';
import { Onboarding } from './screens/Onboarding';
import { Login } from './screens/Login';
import { Register } from './screens/Register';
import { Home } from './screens/Home';
import { Track } from './screens/Track';
import { Weather } from './screens/Weather';
import { Sos } from './screens/Sos';
import { Profile } from './screens/Profile';
import { TrekCreate } from './screens/TrekCreate';
import { AiRisk } from './screens/AiRisk';
import { Notifications } from './screens/Notifications';
import { Contacts } from './screens/Contacts';
import { Settings } from './screens/Settings';
import { Admin } from './screens/Admin';
import { GearList } from './screens/GearList';
import { Elevation } from './screens/Elevation';
import { GroupTracker } from './screens/GroupTracker';
import { TrekBrowse } from './screens/TrekBrowse';
import { TrekDetail } from './screens/TrekDetail';
import { ActiveTrek } from './screens/ActiveTrek';
import { FirstAid } from './screens/FirstAid';


function History() {
  const { go } = useApp();
  return (
    <div style={{ padding: '6px 20px 20px' }}>
      <button onClick={() => go('home')} style={{ background: 'none', border: 'none', color: '#5fa0ff', cursor: 'pointer', fontSize: 14, padding: 0, marginBottom: 16 }}>← Home</button>
      <h1 style={{ color: '#fff', fontSize: 23, fontWeight: 700, margin: '0 0 8px' }}>Trek History</h1>
      <p style={{ color: '#7c8799', fontSize: 14 }}>Coming soon — past treks, stats, and route replays.</p>
    </div>
  );
}

/** Maps each in-app screen id to its component. */
const APP_SCREENS: Record<Exclude<Screen, 'splash' | 'onboarding' | 'login' | 'register'>, () => ReactNode> = {
  home: Home,
  map: Track,
  weather: Weather,
  sos: Sos,
  profile: Profile,
  trekCreate: TrekCreate,
  trekBrowse: TrekBrowse,
  trekDetail: TrekDetail,
  activeTrek: ActiveTrek,
  ai: AiRisk,
  notifs: Notifications,
  contacts: Contacts,
  settings: Settings,
  admin: Admin,
  gear: GearList,
  elevation: Elevation,
  group: GroupTracker,
  firstAid: FirstAid,
  history: History,
};

function Phone() {
  const { screen } = useApp();
  const isEntry = ENTRY_SCREENS.includes(screen);
  const showTabs = TAB_SCREENS.includes(screen);

  const InApp = !isEntry ? APP_SCREENS[screen as keyof typeof APP_SCREENS] : null;

  return (
    <div
      style={{
        minHeight: '100vh',
        background: '#181c22',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 24,
        fontFamily: "'Inter', sans-serif",
      }}
    >
      <div
        className="tw-phone"
        style={{
          width: 390,
          height: 844,
          borderRadius: 46,
          background: '#000',
          padding: 11,
          boxShadow: '0 40px 90px rgba(0,0,0,0.55), 0 0 0 2px #2a2f37',
          position: 'relative',
          flexShrink: 0,
        }}
      >
        {/* notch */}
        <div
          style={{
            position: 'absolute',
            top: 0,
            left: '50%',
            transform: 'translateX(-50%)',
            width: 128,
            height: 30,
            background: '#000',
            borderRadius: '0 0 18px 18px',
            zIndex: 200,
          }}
        />
        <div
          style={{
            width: '100%',
            height: '100%',
            borderRadius: 36,
            overflow: 'hidden',
            background: '#0a0e14',
            position: 'relative',
            display: 'flex',
            flexDirection: 'column',
          }}
        >
          <StatusBar />
          <Toast />

          {screen === 'splash' && <Splash />}
          {screen === 'onboarding' && <Onboarding />}
          {screen === 'login' && <Login />}
          {screen === 'register' && <Register />}

          {InApp && (
            <div style={{ flex: 1, display: 'flex', flexDirection: 'column', minHeight: 0 }}>
              <div style={{ flex: 1, overflowY: 'auto', paddingBottom: 14 }}>
                <InApp />
              </div>
              {showTabs && <TabBar />}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export function App() {
  return (
    <AppProvider>
      <Phone />
    </AppProvider>
  );
}
