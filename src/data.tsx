import type { ReactNode } from 'react';
import { ic, P } from './icons';
import type { Screen } from './state';

/* ----------------------------- Onboarding ------------------------------ */

export interface OnboardSlide {
  title: string;
  text: string;
  color: string;
  icon: string;
}

export const ONBOARDING: OnboardSlide[] = [
  {
    title: 'Plan every trek',
    text: 'Build routes, set difficulty and manage your group before you set out.',
    color: '#388eff',
    icon: P.route,
  },
  {
    title: 'AI keeps watch',
    text: 'Live weather, altitude and risk prediction warn you before conditions turn.',
    color: '#f59e0b',
    icon: P.cpu,
  },
  {
    title: 'Rescue, one tap away',
    text: 'Instant SOS shares your location with contacts and the nearest rescue base.',
    color: '#ef4444',
    icon: P.alert,
  },
];

/* ----------------------------- Home ------------------------------------ */

export interface QuickAction {
  label: string;
  to: Screen;
  bg: string;
  icon: ReactNode;
}

export const QUICK_ACTIONS: QuickAction[] = [
  { label: 'New Trek', to: 'trekBrowse', bg: 'rgba(56,142,255,0.14)', icon: ic(P.route, '#5fa0ff') },
  { label: 'AI Risk', to: 'ai', bg: 'rgba(245,158,11,0.14)', icon: ic(P.cpu, '#f5b53f') },
  { label: 'Group', to: 'group', bg: 'rgba(34,197,94,0.14)', icon: ic(P.group, '#4ade80') },
  { label: 'Gear', to: 'gear', bg: 'rgba(168,85,247,0.14)', icon: ic(P.shield, '#c084fc') },
  { label: 'Elevation', to: 'elevation', bg: 'rgba(56,142,255,0.10)', icon: ic(P.route, '#7fb4ff') },
  { label: 'First Aid', to: 'firstAid', bg: 'rgba(239,68,68,0.14)', icon: ic(P.heart, '#fca5a5') },
  { label: 'Alerts', to: 'notifs', bg: 'rgba(168,85,247,0.14)', icon: ic(P.bell, '#c084fc') },
  { label: 'Nearby', to: 'map', bg: 'rgba(34,197,94,0.14)', icon: ic(P.pin, '#4ade80') },
];

export interface TodayPlan {
  time: string;
  label: string;
  done: boolean;
  color: string;
}

export const TODAY_PLAN: TodayPlan[] = [
  { time: '06:00', label: 'Break camp at Balu Ka Ghera', done: true, color: '#4ade80' },
  { time: '08:30', label: 'Cross snowfield — use crampons', done: true, color: '#4ade80' },
  { time: '11:00', label: 'Summit push — Hampta Pass (4,270m)', done: false, color: '#388eff' },
  { time: '14:00', label: 'Descend to Shea Goru camp', done: false, color: '#f5b53f' },
];

/* ----------------------------- Track ----------------------------------- */

export interface TrackStat {
  label: string;
  value: string;
}

export const TRACK_STATS: TrackStat[] = [
  { label: 'ALTITUDE', value: '3,810 m' },
  { label: 'SPEED', value: '2.4 km/h' },
  { label: 'DISTANCE', value: '16 km' },
  { label: 'ASCENT', value: '+1,410 m' },
  { label: 'TIME', value: '4h 12m' },
  { label: 'CALORIES', value: '1,840' },
];

/* ----------------------------- Weather --------------------------------- */

export interface WxMetric {
  label: string;
  value: string;
  icon: ReactNode;
}

export const WX_METRICS: WxMetric[] = [
  { label: 'Humidity', value: '68%', icon: ic(P.drop, '#5fa0ff') },
  { label: 'Wind', value: '42 km/h', icon: ic(P.wind, '#5fa0ff') },
  { label: 'Rain prob.', value: '30%', icon: ic(P.drop, '#5fa0ff') },
  { label: 'Snowfall', value: '14 cm', icon: ic(P.snow, '#9fc6ff') },
  { label: 'Pressure', value: '642 hPa', icon: ic(P.therm, '#5fa0ff') },
  { label: 'Visibility', value: '1.2 km', icon: ic(P.eye, '#5fa0ff') },
];

export interface WxAlert {
  title: string;
  level: string;
  text: string;
  icon: ReactNode;
  bg: string;
  border: string;
  titleColor: string;
  tagBg: string;
  tagColor: string;
}

export const WX_ALERTS: WxAlert[] = [
  {
    title: 'Snowstorm Warning',
    level: 'HIGH',
    text: 'Heavy snowfall + 58 km/h winds Thursday. Hold position at camp; avoid the pass.',
    icon: ic(P.snow, '#fca5a5'),
    bg: 'rgba(239,68,68,0.08)',
    border: 'rgba(239,68,68,0.3)',
    titleColor: '#fca5a5',
    tagBg: 'rgba(239,68,68,0.2)',
    tagColor: '#fca5a5',
  },
  {
    title: 'High Wind Advisory',
    level: 'MED',
    text: 'Sustained winds above 40 km/h on exposed ridges after 2 PM. Secure tents.',
    icon: ic(P.wind, '#f5b53f'),
    bg: 'rgba(245,158,11,0.08)',
    border: 'rgba(245,158,11,0.3)',
    titleColor: '#f5b53f',
    tagBg: 'rgba(245,158,11,0.2)',
    tagColor: '#f5b53f',
  },
];

export interface ForecastDay {
  day: string;
  icon: ReactNode;
  high: string;
  low: string;
  condition: string;
}

export const FORECAST_5DAY: ForecastDay[] = [
  { day: 'Thu', icon: ic(P.snow, '#9fc6ff'), high: '-2°', low: '-10°', condition: 'Snowstorm' },
  { day: 'Fri', icon: ic(P.sun, '#f5c850'), high: '2°', low: '-6°', condition: 'Clear' },
  { day: 'Sat', icon: ic(P.cloud, '#aeb9c9'), high: '1°', low: '-7°', condition: 'Partly Cloudy' },
  { day: 'Sun', icon: ic(P.sun, '#f5c850'), high: '5°', low: '-3°', condition: 'Sunny' },
  { day: 'Mon', icon: ic(P.wind, '#5fa0ff'), high: '3°', low: '-5°', condition: 'Windy' },
];

export interface HourlyForecast {
  hour: string;
  temp: string;
  icon: ReactNode;
}

export const FORECAST_HOURLY: HourlyForecast[] = [
  { hour: '6 AM', temp: '-8°', icon: ic(P.snow, '#9fc6ff') },
  { hour: '9 AM', temp: '-6°', icon: ic(P.cloud, '#aeb9c9') },
  { hour: '12 PM', temp: '-4°', icon: ic(P.sun, '#f5c850') },
  { hour: '3 PM', temp: '-5°', icon: ic(P.wind, '#5fa0ff') },
  { hour: '6 PM', temp: '-8°', icon: ic(P.snow, '#9fc6ff') },
];

/* ----------------------------- Profile --------------------------------- */

export interface ProfileRow {
  label: string;
  to: Screen;
  bg: string;
  icon: ReactNode;
}

export const PROFILE_ROWS: ProfileRow[] = [
  { label: 'Emergency Contacts', to: 'contacts', bg: 'rgba(239,68,68,0.14)', icon: ic(P.heart, '#fca5a5') },
  { label: 'AI Risk Prediction', to: 'ai', bg: 'rgba(245,158,11,0.14)', icon: ic(P.cpu, '#f5b53f') },
  { label: 'Trek History', to: 'history', bg: 'rgba(56,142,255,0.14)', icon: ic(P.route, '#5fa0ff') },
  { label: 'Gear Checklist', to: 'gear', bg: 'rgba(168,85,247,0.14)', icon: ic(P.shield, '#c084fc') },
  { label: 'Notifications', to: 'notifs', bg: 'rgba(56,142,255,0.14)', icon: ic(P.bell, '#5fa0ff') },
  { label: 'Admin Dashboard', to: 'admin', bg: 'rgba(168,85,247,0.14)', icon: ic(P.shield, '#c084fc') },
  { label: 'Settings', to: 'settings', bg: 'rgba(124,135,153,0.14)', icon: ic(P.gear, '#aeb9c9') },
];

export interface Achievement {
  icon: string;
  label: string;
  desc: string;
  unlocked: boolean;
}

export const ACHIEVEMENTS: Achievement[] = [
  { icon: '🏔️', label: 'Peak Bagger', desc: 'Summited 5+ peaks', unlocked: true },
  { icon: '🥾', label: 'Trail Blazer', desc: '500+ km trekked', unlocked: true },
  { icon: '⛺', label: 'Camp Master', desc: '20+ nights camped', unlocked: true },
  { icon: '❄️', label: 'Snow Walker', desc: 'Trekked in 5+ snowstorms', unlocked: false },
  { icon: '🌟', label: 'All-Season', desc: 'Trekked all 4 seasons', unlocked: false },
];

/* ----------------------------- Trek creation --------------------------- */

export interface DifficultyChip {
  label: string;
}

export const DIFFICULTY_CHIPS: DifficultyChip[] = [
  { label: 'Easy' },
  { label: 'Moderate' },
  { label: 'Hard' },
  { label: 'Expert' },
];

/* ----------------------------- AI risk --------------------------------- */

export interface AiFactor {
  label: string;
  value: string;
  score: string;
  color: string;
  icon: ReactNode;
}

export const AI_FACTORS: AiFactor[] = [
  { label: 'Weather', value: 'Snow + wind', score: 'High', color: '#fca5a5', icon: ic(P.snow, '#fca5a5') },
  { label: 'Altitude', value: '4,270 m pass', score: 'Med', color: '#f5b53f', icon: ic(P.therm, '#f5b53f') },
  { label: 'Route difficulty', value: 'Moderate', score: 'Med', color: '#f5b53f', icon: ic(P.route, '#f5b53f') },
  { label: 'Wind speed', value: '42 km/h', score: 'High', color: '#fca5a5', icon: ic(P.wind, '#fca5a5') },
  { label: 'Experience', value: 'Experienced', score: 'Low', color: '#7fe0a0', icon: ic(P.user, '#7fe0a0') },
  { label: 'Network', value: 'Weak signal', score: 'Med', color: '#f5b53f', icon: ic(P.cpu, '#f5b53f') },
];

export const AI_RECS: string[] = [
  "Delay the pass crossing until Friday's clear window.",
  'Keep the group within 50 m and roped near exposed ridges.',
  'Carry crampons and pre-warm extremities before 4 PM.',
  'Pre-download offline maps — signal drops above Balu Ka Ghera.',
];

export const AI_SPARKLINE = [62, 68, 72, 71, 74, 76];

/* ----------------------------- Notifications --------------------------- */

export interface Notif {
  id: string;
  title: string;
  text: string;
  time: string;
  bg: string;
  icon: ReactNode;
}

export const NOTIFS: Notif[] = [
  {
    id: '0',
    title: 'Snowstorm warning',
    text: 'Heavy snowfall expected Thursday at Hampta Pass.',
    time: '12m',
    bg: 'rgba(239,68,68,0.14)',
    icon: ic(P.snow, '#fca5a5'),
  },
  {
    id: '1',
    title: 'Route deviation',
    text: 'You drifted 180 m off the planned trail. Re-route?',
    time: '1h',
    bg: 'rgba(245,158,11,0.14)',
    icon: ic(P.route, '#f5b53f'),
  },
  {
    id: '2',
    title: 'AI risk raised to Medium',
    text: 'Wind and altitude flagged on your current leg.',
    time: '2h',
    bg: 'rgba(245,158,11,0.14)',
    icon: ic(P.cpu, '#f5b53f'),
  },
  {
    id: '3',
    title: 'Trek reminder',
    text: 'Roopkund Trek starts in 3 days. Review your gear list.',
    time: '1d',
    bg: 'rgba(56,142,255,0.14)',
    icon: ic(P.bell, '#5fa0ff'),
  },
  {
    id: '4',
    title: 'Priya viewed your location',
    text: 'Your live location was shared successfully.',
    time: '1d',
    bg: 'rgba(34,197,94,0.14)',
    icon: ic(P.pin, '#4ade80'),
  },
];

/* ----------------------------- Emergency contacts ---------------------- */

export interface Contact {
  initials: string;
  name: string;
  relation: string;
  phone: string;
  tint: string;
  primary: boolean;
  lastNotified: string;
}

export const CONTACTS: Contact[] = [
  {
    initials: 'PM',
    name: 'Priya Mehta',
    relation: 'Spouse',
    phone: '+91 98201 22014',
    tint: 'linear-gradient(135deg,#e8702a,#c25316)',
    primary: true,
    lastNotified: '2h ago',
  },
  {
    initials: 'RK',
    name: 'Rohan Kapoor',
    relation: 'Trek Lead',
    phone: '+91 99876 51200',
    tint: 'linear-gradient(135deg,#388eff,#1f63d6)',
    primary: false,
    lastNotified: '2h ago',
  },
  {
    initials: 'HR',
    name: 'Himachal Rescue',
    relation: 'Rescue Base · Manali',
    phone: '+91 1902 250100',
    tint: 'linear-gradient(135deg,#22c55e,#15803d)',
    primary: false,
    lastNotified: 'Never',
  },
];

/* ----------------------------- Settings -------------------------------- */

export interface SettingGroup {
  title: string;
  rows: { label: string; key: string }[];
}

export const SETTINGS_GROUPS: SettingGroup[] = [
  {
    title: 'TRACKING',
    rows: [
      { label: 'Background location', key: 'Background location' },
      { label: 'Live location sharing', key: 'Live location sharing' },
      { label: 'Offline maps', key: 'Offline maps' },
    ],
  },
  {
    title: 'ALERTS',
    rows: [
      { label: 'Weather push alerts', key: 'Weather push alerts' },
      { label: 'Route deviation alerts', key: 'Route deviation alerts' },
      { label: 'SOS auto-trigger on fall', key: 'SOS auto-trigger on fall' },
    ],
  },
  {
    title: 'APP',
    rows: [
      { label: 'Dark mode', key: 'Dark mode' },
      { label: 'Biometric unlock', key: 'Biometric unlock' },
    ],
  },
];

export const SOS_TIMER_OPTIONS = ['3s', '5s', '10s'];
export const UNIT_OPTIONS = ['Metric (km, m)', 'Imperial (mi, ft)'];
export const LANGUAGE_OPTIONS = ['English', 'हिन्दी', 'தமிழ்', 'मराठी'];

/* ----------------------------- Admin ----------------------------------- */

export interface AdminStat {
  label: string;
  value: string;
  color: string;
  trend: 'up' | 'down' | 'flat';
  trendPct: string;
}

export const ADMIN_STATS: AdminStat[] = [
  { label: 'Users', value: '1,284', color: '#5fa0ff', trend: 'up', trendPct: '+12%' },
  { label: 'Active treks', value: '142', color: '#4ade80', trend: 'up', trendPct: '+8%' },
  { label: 'Open SOS', value: '2', color: '#fca5a5', trend: 'down', trendPct: '-1' },
  { label: 'Avg score', value: '81', color: '#f5b53f', trend: 'flat', trendPct: '±0' },
];

export interface AdminBar {
  day: string;
  h: string;
  fill: string;
}

export const ADMIN_BARS: AdminBar[] = [
  { day: 'M', h: '45%', fill: '#1f4a7d' },
  { day: 'T', h: '62%', fill: '#1f4a7d' },
  { day: 'W', h: '78%', fill: '#2d6bb5' },
  { day: 'T', h: '55%', fill: '#1f4a7d' },
  { day: 'F', h: '88%', fill: '#388eff' },
  { day: 'S', h: '100%', fill: '#5fa0ff' },
  { day: 'S', h: '72%', fill: '#2d6bb5' },
];

export interface AdminAlert {
  id: string;
  user: string;
  time: string;
  text: string;
  dot: string;
  bg: string;
  border: string;
}

export const ADMIN_ALERTS: AdminAlert[] = [
  {
    id: 'a1',
    user: 'Dev Rao',
    time: '2m',
    text: 'SOS triggered near Brahmatal ridge · rescue dispatched',
    dot: '#ef4444',
    bg: 'rgba(239,68,68,0.08)',
    border: 'rgba(239,68,68,0.3)',
  },
  {
    id: 'a2',
    user: 'Sneha Nair',
    time: '1h',
    text: 'Entered high-risk weather zone · snowstorm advisory',
    dot: '#f59e0b',
    bg: 'rgba(245,158,11,0.08)',
    border: 'rgba(245,158,11,0.3)',
  },
];

/* ----------------------------- Gear List ------------------------------- */

export interface GearCategory {
  title: string;
  icon: string;
  items: string[];
}

export const GEAR_CATEGORIES: GearCategory[] = [
  {
    title: 'Clothing',
    icon: '🧥',
    items: [
      'Thermal base layer (top + bottom)',
      'Fleece mid-layer',
      'Waterproof hardshell jacket',
      'Insulated down jacket',
      'Waterproof trekking pants',
      'Wool socks × 3 pairs',
      'Gaiters',
      'Balaclava',
      'Warm gloves',
      'Sun hat / beret',
    ],
  },
  {
    title: 'Safety & Navigation',
    icon: '🛡️',
    items: [
      'Emergency whistle',
      'Personal locator beacon (PLB)',
      'First aid kit',
      'Space blanket',
      'Head torch + spare batteries',
      'Offline map downloaded',
      'Compass',
      'Crampons',
      'Ice axe',
    ],
  },
  {
    title: 'Shelter & Sleep',
    icon: '⛺',
    items: [
      '-10°C sleeping bag',
      'Sleeping mat / pad',
      '3-season tent',
      'Tent repair kit',
      'Trekking poles × 2',
    ],
  },
  {
    title: 'Food & Hydration',
    icon: '🍫',
    items: [
      'Water purification tablets',
      'Insulated water bottle (1L)',
      'High-energy snack bars × 6',
      'Electrolyte sachets × 4',
      'Freeze-dried meals × 3',
      'Portable stove + fuel canister',
    ],
  },
];

/* ----------------------------- Elevation ------------------------------- */

export const ELEVATION_POINTS = [
  { km: 0, alt: 2050 },
  { km: 2, alt: 2400 },
  { km: 4, alt: 2810 },
  { km: 6, alt: 3100 },
  { km: 8, alt: 3420 },
  { km: 10, alt: 3610 },
  { km: 12, alt: 3810 },
  { km: 14, alt: 4050 },
  { km: 16, alt: 4270 },
  { km: 18, alt: 3800 },
  { km: 20, alt: 3400 },
  { km: 22, alt: 3100 },
  { km: 24, alt: 2820 },
  { km: 26, alt: 2490 },
];

export const CURRENT_KM = 16;

/* ----------------------------- Group Tracker --------------------------- */

export interface GroupMember {
  initials: string;
  name: string;
  role: string;
  tint: string;
  distance: string;
  battery: number;
  lastSeen: string;
  online: boolean;
  cx: number;
  cy: number;
}

export const GROUP_MEMBERS: GroupMember[] = [
  {
    initials: 'AM',
    name: 'Aarav (You)',
    role: 'Leader',
    tint: 'linear-gradient(135deg,#388eff,#1f63d6)',
    distance: '0 m',
    battery: 78,
    lastSeen: 'now',
    online: true,
    cx: 195,
    cy: 210,
  },
  {
    initials: 'RK',
    name: 'Rohan Kapoor',
    role: 'Trek Lead',
    tint: 'linear-gradient(135deg,#22c55e,#15803d)',
    distance: '42 m ahead',
    battery: 62,
    lastSeen: '1m ago',
    online: true,
    cx: 220,
    cy: 175,
  },
  {
    initials: 'SJ',
    name: 'Sanya Joshi',
    role: 'Trekker',
    tint: 'linear-gradient(135deg,#a855f7,#7e22ce)',
    distance: '85 m behind',
    battery: 31,
    lastSeen: '2m ago',
    online: true,
    cx: 155,
    cy: 245,
  },
  {
    initials: 'VD',
    name: 'Vikram Dev',
    role: 'Trekker',
    tint: 'linear-gradient(135deg,#f59e0b,#b45309)',
    distance: '210 m behind',
    battery: 14,
    lastSeen: '8m ago',
    online: false,
    cx: 110,
    cy: 280,
  },
];

/* ----------------------------- First Aid ------------------------------- */

export interface FirstAidCard {
  id: string;
  title: string;
  emoji: string;
  urgency: 'critical' | 'high' | 'moderate';
  urgencyColor: string;
  urgencyBg: string;
  symptoms: string[];
  steps: string[];
}

export const FIRST_AID_CARDS: FirstAidCard[] = [
  {
    id: 'ams',
    title: 'Altitude Sickness (AMS)',
    emoji: '🏔️',
    urgency: 'critical',
    urgencyColor: '#fca5a5',
    urgencyBg: 'rgba(239,68,68,0.12)',
    symptoms: ['Severe headache', 'Nausea / vomiting', 'Dizziness', 'Loss of coordination', 'Confusion'],
    steps: [
      'Descend immediately — minimum 300–500 m',
      'Administer supplemental oxygen if available',
      'Give 8 mg dexamethasone (if prescribed)',
      'Do NOT sleep at the same altitude — keep moving down',
      'Trigger SOS if symptoms worsen',
    ],
  },
  {
    id: 'hypo',
    title: 'Hypothermia',
    emoji: '🥶',
    urgency: 'critical',
    urgencyColor: '#fca5a5',
    urgencyBg: 'rgba(239,68,68,0.12)',
    symptoms: ['Shivering', 'Slurred speech', 'Slow / shallow breathing', 'Weak pulse', 'Confusion / drowsiness'],
    steps: [
      'Move to shelter immediately — block wind',
      'Replace wet clothing with dry layers',
      'Wrap in space blanket — cover head',
      'Give warm (not hot) fluids if conscious',
      'Apply heat packs to armpits, neck, groin',
      'Do NOT rub limbs — internal warming only',
    ],
  },
  {
    id: 'frost',
    title: 'Frostbite',
    emoji: '❄️',
    urgency: 'high',
    urgencyColor: '#f5b53f',
    urgencyBg: 'rgba(245,158,11,0.12)',
    symptoms: ['Numbness / tingling in extremities', 'White or grayish-yellow skin', 'Hard, waxy texture', 'Blisters after rewarming'],
    steps: [
      'Get to a warm shelter immediately',
      'Remove tight clothing / jewelry from affected area',
      'Rewarm in 37–39°C water for 20–30 min',
      'Do NOT rub or apply snow — causes more damage',
      'Wrap loosely with sterile gauze',
      'Seek evacuation — do not walk on frostbitten feet',
    ],
  },
  {
    id: 'sprain',
    title: 'Ankle Sprain / Injury',
    emoji: '🦵',
    urgency: 'moderate',
    urgencyColor: '#5fa0ff',
    urgencyBg: 'rgba(56,142,255,0.12)',
    symptoms: ['Sudden pain after twist / fall', 'Swelling around ankle', 'Bruising', 'Difficulty bearing weight'],
    steps: [
      'R — Rest: stop trekking immediately',
      'I — Ice: apply cold pack for 20 min',
      'C — Compression: bandage firmly but not tight',
      'E — Elevation: raise leg above heart level',
      'Use trekking pole as crutch if continuing',
      'Assess if evacuation is needed',
    ],
  },
  {
    id: 'dehyd',
    title: 'Dehydration',
    emoji: '💧',
    urgency: 'moderate',
    urgencyColor: '#5fa0ff',
    urgencyBg: 'rgba(56,142,255,0.12)',
    symptoms: ['Extreme thirst', 'Dark urine or no urination', 'Dry mouth / headache', 'Rapid heartbeat', 'Dizziness on standing'],
    steps: [
      'Halt and rest in shade immediately',
      'Drink 500 mL water or ORS over 30 min',
      'Continue with 200 mL every 15 min',
      'Add electrolyte sachet to water',
      'Avoid hiking in midday heat',
      'Monitor — seek help if no improvement in 1h',
    ],
  },
];

/* ----------------------------- Trek History ---------------------------- */

export interface TrekHistoryItem {
  id: string;
  name: string;
  region: string;
  date: string;
  days: number;
  distance: string;
  maxAlt: string;
  rating: number;
  color: string;
  emoji: string;
}

export const TREK_HISTORY: TrekHistoryItem[] = [
  {
    id: 'h1',
    name: 'Kedarkantha Summit',
    region: 'Uttarakhand',
    date: 'Dec 2025',
    days: 6,
    distance: '20 km',
    maxAlt: '3,810 m',
    rating: 5,
    color: '#388eff',
    emoji: '🏔️',
  },
  {
    id: 'h2',
    name: 'Brahmatal Lake',
    region: 'Uttarakhand',
    date: 'Jan 2026',
    days: 7,
    distance: '26 km',
    maxAlt: '3,920 m',
    rating: 4,
    color: '#4ade80',
    emoji: '🌊',
  },
  {
    id: 'h3',
    name: 'Triund Ridge Camp',
    region: 'Himachal Pradesh',
    date: 'Mar 2026',
    days: 2,
    distance: '9 km',
    maxAlt: '2,828 m',
    rating: 4,
    color: '#f5b53f',
    emoji: '⛺',
  },
  {
    id: 'h4',
    name: 'Beas Kund Base',
    region: 'Himachal Pradesh',
    date: 'May 2026',
    days: 3,
    distance: '14 km',
    maxAlt: '3,540 m',
    rating: 5,
    color: '#c084fc',
    emoji: '🌸',
  },
  {
    id: 'h5',
    name: 'Pin Parvati Valley',
    region: 'Spiti, H.P.',
    date: 'Jun 2026',
    days: 11,
    distance: '110 km',
    maxAlt: '5,319 m',
    rating: 5,
    color: '#fca5a5',
    emoji: '🏕️',
  },
];
