import { createContext, useContext, useMemo, useState } from 'react';
import type { ReactNode } from 'react';

/** Every routable screen in the prototype. */
export type Screen =
  | 'splash'
  | 'onboarding'
  | 'login'
  | 'register'
  | 'home'
  | 'map'
  | 'weather'
  | 'sos'
  | 'profile'
  | 'trekCreate'
  | 'trekBrowse'
  | 'trekDetail'
  | 'activeTrek'
  | 'ai'
  | 'notifs'
  | 'contacts'
  | 'settings'
  | 'admin'
  | 'gear'
  | 'elevation'
  | 'group'
  | 'firstAid'
  | 'history';

/** Pre-auth screens — the bottom tab bar and in-app chrome are hidden here. */
export const ENTRY_SCREENS: Screen[] = ['splash', 'onboarding', 'login', 'register'];

/** Screens that show the bottom tab bar (the five primary destinations). */
export const TAB_SCREENS: Screen[] = ['home', 'map', 'weather', 'sos', 'profile'];

export interface UserProfile {
  name: string;
  email: string;
  initials: string;
  avatar: string;
  provider: 'email' | 'google' | 'apple';
}

interface AppState {
  screen: Screen;
  sosActive: boolean;
  onboardIdx: number;
  go: (s: Screen) => void;
  setSosActive: (v: boolean) => void;
  setOnboardIdx: (v: number) => void;

  user: UserProfile | null;
  login: (u: UserProfile) => void;
  logout: () => void;

  hasActiveTrek: boolean;
  startTrek: () => void;
  endTrek: () => void;

  showWelcome: boolean;
  dismissWelcome: () => void;

  setupChecklist: Record<string, boolean>;
  completeSetupItem: (key: string) => void;

  selectedTrekId: string | null;
  selectTrek: (id: string) => void;

  // Track screen
  trackingPaused: boolean;
  setTrackingPaused: (v: boolean) => void;

  // Settings interactive toggles: key -> boolean
  settings: Record<string, boolean>;
  toggleSetting: (key: string) => void;

  // Gear checklist: key -> checked
  gearChecked: Record<string, boolean>;
  toggleGear: (key: string) => void;

  // Notifications read state
  notifsRead: Set<string>;
  markNotifRead: (id: string) => void;
  markAllNotifsRead: () => void;

  // Weather tab
  weatherTab: 'today' | '5day';
  setWeatherTab: (v: 'today' | '5day') => void;

  // AI Risk analysis loading
  aiAnalysisRunning: boolean;
  runAiAnalysis: () => void;

  // Trek Create state
  groupSize: number;
  setGroupSize: (v: number) => void;
  selectedDifficulty: string;
  setSelectedDifficulty: (v: string) => void;

  // SOS countdown
  sosCountdown: number | null;
  startSosCountdown: () => void;
  cancelSosCountdown: () => void;

  // Call state
  callingContact: string | null;
  callContact: (name: string) => void;
  endCall: () => void;

  // Toast message
  toast: string | null;
  showToast: (msg: string) => void;
}

const AppContext = createContext<AppState | null>(null);

const DEFAULT_SETTINGS: Record<string, boolean> = {
  'Background location': true,
  'Live location sharing': true,
  'Offline maps': false,
  'Weather push alerts': true,
  'Route deviation alerts': true,
  'SOS auto-trigger on fall': false,
  'Dark mode': true,
  'Biometric unlock': true,
};

export function AppProvider({ children }: { children: ReactNode }) {
  const [screen, setScreen] = useState<Screen>('splash');
  const [sosActive, setSosActive] = useState(false);
  const [onboardIdx, setOnboardIdx] = useState(0);
  const [trackingPaused, setTrackingPaused] = useState(false);
  const [settings, setSettings] = useState<Record<string, boolean>>(DEFAULT_SETTINGS);
  const [gearChecked, setGearChecked] = useState<Record<string, boolean>>({});
  const [notifsRead, setNotifsRead] = useState<Set<string>>(new Set());
  const [weatherTab, setWeatherTab] = useState<'today' | '5day'>('today');
  const [aiAnalysisRunning, setAiAnalysisRunning] = useState(false);
  const [groupSize, setGroupSize] = useState(4);
  const [selectedDifficulty, setSelectedDifficulty] = useState('Moderate');
  const [sosCountdown, setSosCountdown] = useState<number | null>(null);
  const [callingContact, setCallingContact] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [user, setUser] = useState<UserProfile | null>(null);
  const [hasActiveTrek, setHasActiveTrek] = useState(false);
  const [showWelcome, setShowWelcome] = useState(false);
  const [selectedTrekId, setSelectedTrekId] = useState<string | null>(null);
  const [setupChecklist, setSetupChecklist] = useState<Record<string, boolean>>({
    profile: false,
    contacts: false,
    gear: false,
    trek: false,
  });

  const login = (u: UserProfile) => {
    setUser(u);
    setShowWelcome(true);
    setScreen('home');
  };

  const logout = () => {
    setUser(null);
    setHasActiveTrek(false);
    setShowWelcome(false);
    setSetupChecklist({ profile: false, contacts: false, gear: false, trek: false });
    setScreen('login');
  };

  const startTrek = () => {
    setHasActiveTrek(true);
    setSetupChecklist((prev) => ({ ...prev, trek: true }));
    setScreen('activeTrek');
  };

  const endTrek = () => {
    setHasActiveTrek(false);
    setSelectedTrekId(null);
    setSetupChecklist((prev) => ({ ...prev, trek: false }));
    setScreen('home');
  };

  const dismissWelcome = () => setShowWelcome(false);

  const completeSetupItem = (key: string) => {
    setSetupChecklist((prev) => ({ ...prev, [key]: true }));
  };

  const selectTrek = (id: string) => {
    setSelectedTrekId(id);
    setScreen('trekDetail');
  };

  const toggleSetting = (key: string) => {
    setSettings((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const toggleGear = (key: string) => {
    setGearChecked((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const markNotifRead = (id: string) => {
    setNotifsRead((prev) => new Set(prev).add(id));
  };

  const markAllNotifsRead = () => {
    // will be filled with all IDs by the notifications screen
    setNotifsRead(new Set(['0', '1', '2', '3', '4']));
  };

  const runAiAnalysis = () => {
    setAiAnalysisRunning(true);
    setTimeout(() => setAiAnalysisRunning(false), 2800);
  };

  const startSosCountdown = () => {
    setSosCountdown(3);
    let c = 3;
    const iv = setInterval(() => {
      c -= 1;
      if (c <= 0) {
        clearInterval(iv);
        setSosCountdown(null);
        setSosActive(true);
      } else {
        setSosCountdown(c);
      }
    }, 1000);
  };

  const cancelSosCountdown = () => {
    setSosCountdown(null);
  };

  const callContact = (name: string) => {
    setCallingContact(name);
    setTimeout(() => setCallingContact(null), 3000);
  };

  const endCall = () => setCallingContact(null);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 2500);
  };

  const value = useMemo<AppState>(
    () => ({
      screen,
      sosActive,
      onboardIdx,
      go: setScreen,
      setSosActive,
      setOnboardIdx,
      trackingPaused,
      setTrackingPaused,
      settings,
      toggleSetting,
      gearChecked,
      toggleGear,
      notifsRead,
      markNotifRead,
      markAllNotifsRead,
      weatherTab,
      setWeatherTab,
      aiAnalysisRunning,
      runAiAnalysis,
      groupSize,
      setGroupSize,
      selectedDifficulty,
      setSelectedDifficulty,
      sosCountdown,
      startSosCountdown,
      cancelSosCountdown,
      callingContact,
      callContact,
      endCall,
      toast,
      showToast,
      user,
      login,
      logout,
      hasActiveTrek,
      startTrek,
      endTrek,
      showWelcome,
      dismissWelcome,
      setupChecklist,
      completeSetupItem,
      selectedTrekId,
      selectTrek,
    }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [
      screen, sosActive, onboardIdx, trackingPaused, settings, gearChecked,
      notifsRead, weatherTab, aiAnalysisRunning, groupSize, selectedDifficulty,
      sosCountdown, callingContact, toast, user, hasActiveTrek, showWelcome, setupChecklist,
      selectedTrekId,
    ],
  );

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp(): AppState {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used within <AppProvider>');
  return ctx;
}
