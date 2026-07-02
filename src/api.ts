const BASE = (import.meta.env.VITE_API_URL as string | undefined) || '/api';

const ACCESS_KEY = 'tw_access';
const REFRESH_KEY = 'tw_refresh';
const USER_KEY = 'tw_user';

export interface ApiUser {
  id: string;
  email: string;
  role: string;
  provider: string;
  profile: { name: string; initials: string; avatarUrl?: string | null; phone?: string | null } | null;
}

interface TokenBundle {
  accessToken: string;
  refreshToken: string;
  expiresIn: number;
}

export interface AuthResult extends TokenBundle {
  user: ApiUser;
}

export const auth = {
  get access() { return localStorage.getItem(ACCESS_KEY); },
  get refresh() { return localStorage.getItem(REFRESH_KEY); },
  get user(): ApiUser | null {
    const raw = localStorage.getItem(USER_KEY);
    return raw ? JSON.parse(raw) : null;
  },
  set(result: AuthResult) {
    localStorage.setItem(ACCESS_KEY, result.accessToken);
    localStorage.setItem(REFRESH_KEY, result.refreshToken);
    localStorage.setItem(USER_KEY, JSON.stringify(result.user));
  },
  clear() {
    localStorage.removeItem(ACCESS_KEY);
    localStorage.removeItem(REFRESH_KEY);
    localStorage.removeItem(USER_KEY);
  },
};

let refreshPromise: Promise<string | null> | null = null;

async function tryRefresh(): Promise<string | null> {
  if (!auth.refresh) return null;
  if (refreshPromise) return refreshPromise;
  refreshPromise = (async () => {
    try {
      const res = await fetch(`${BASE}/auth/refresh`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ refreshToken: auth.refresh }),
      });
      if (!res.ok) {
        auth.clear();
        return null;
      }
      const data = (await res.json()) as AuthResult;
      auth.set(data);
      return data.accessToken;
    } catch {
      return null;
    } finally {
      refreshPromise = null;
    }
  })();
  return refreshPromise;
}

interface RequestOpts {
  method?: 'GET' | 'POST' | 'PATCH' | 'DELETE';
  body?: unknown;
  auth?: boolean;
}

export async function api<T>(path: string, opts: RequestOpts = {}): Promise<T> {
  const url = `${BASE}${path}`;
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  if (opts.auth !== false && auth.access) headers.Authorization = `Bearer ${auth.access}`;

  let res = await fetch(url, {
    method: opts.method || 'GET',
    headers,
    body: opts.body ? JSON.stringify(opts.body) : undefined,
  });

  if (res.status === 401 && opts.auth !== false) {
    const newTok = await tryRefresh();
    if (newTok) {
      headers.Authorization = `Bearer ${newTok}`;
      res = await fetch(url, {
        method: opts.method || 'GET',
        headers,
        body: opts.body ? JSON.stringify(opts.body) : undefined,
      });
    }
  }

  if (!res.ok) {
    let msg = `Request failed: ${res.status}`;
    try {
      const j = await res.json();
      if (j?.message) msg = Array.isArray(j.message) ? j.message.join(', ') : j.message;
    } catch {}
    throw new Error(msg);
  }
  return res.json() as Promise<T>;
}

export const API = {
  base: BASE,
  health: () => api<{ status: string; db: string; time: string }>('/health', { auth: false }),

  // Auth
  register: (b: { email: string; password: string; name: string; phone?: string; bloodGroup?: string }) =>
    api<AuthResult>('/auth/register', { method: 'POST', body: b, auth: false }),
  login: (b: { email: string; password: string }) =>
    api<AuthResult>('/auth/login', { method: 'POST', body: b, auth: false }),
  oauth: (b: { provider: 'GOOGLE' | 'APPLE'; providerId: string; email: string; name: string; avatarUrl?: string; idToken?: string }) =>
    api<AuthResult>('/auth/oauth', { method: 'POST', body: b, auth: false }),
  logout: () => api<{ success: boolean }>('/auth/logout', { method: 'POST', body: { refreshToken: auth.refresh } }),

  // Users
  me: () => api<ApiUser & { emergencyContacts: any[]; profile: any }>('/users/me'),

  // Treks
  treks: (params: { q?: string; difficulty?: string; state?: string } = {}) => {
    const qs = new URLSearchParams();
    if (params.q) qs.set('q', params.q);
    if (params.difficulty) qs.set('difficulty', params.difficulty);
    if (params.state) qs.set('state', params.state);
    const s = qs.toString();
    return api<any[]>(`/treks${s ? `?${s}` : ''}`, { auth: false });
  },
  trekBySlug: (slug: string) => api<any>(`/treks/${slug}`, { auth: false }),

  // Tracking
  startSession: (trekId?: string) =>
    api<any>('/tracking/sessions', { method: 'POST', body: { trekId } }),
  appendPoint: (sessionId: string, point: { lat: number; lng: number; altitude?: number; speed?: number; heading?: number; accuracy?: number }) =>
    api<any>(`/tracking/sessions/${sessionId}/points`, { method: 'POST', body: point }),
  stopSession: (sessionId: string) =>
    api<any>(`/tracking/sessions/${sessionId}/stop`, { method: 'POST' }),

  // SOS
  triggerSos: (b: { lat: number; lng: number; sessionId?: string; message?: string }) =>
    api<any>('/sos/trigger', { method: 'POST', body: b }),

  // AI
  risk: (b: { trekId: string; userLat?: number; userLng?: number; experience?: string }) =>
    api<any>('/ai/risk', { method: 'POST', body: b }),

  // Emergency contacts
  contacts: () => api<any[]>('/emergency-contacts'),
  addContact: (b: { name: string; phone: string; relation: string; isPrimary?: boolean }) =>
    api<any>('/emergency-contacts', { method: 'POST', body: b }),

  // Hazards
  submitHazard: (b: { kind: string; lat: number; lng: number; description: string; trekId?: string }) =>
    api<any>('/hazards', { method: 'POST', body: b }),
  nearbyHazards: (lat: number, lng: number, radiusKm = 20) =>
    api<any[]>(`/community/hazards/nearby?lat=${lat}&lng=${lng}&radiusKm=${radiusKm}`, { auth: false }),
  voteHazard: (id: string, upvote: boolean) =>
    api<any>(`/community/hazards/${id}/vote`, { method: 'POST', body: { upvote } }),

  // Wildlife
  reportWildlife: (b: { species: string; lat: number; lng: number; description?: string; trekId?: string }) =>
    api<any>('/community/wildlife', { method: 'POST', body: b }),
  listWildlife: (trekId?: string) => api<any[]>(`/community/wildlife${trekId ? `?trekId=${trekId}` : ''}`, { auth: false }),

  // Sync (offline drain)
  sync: (b: { points: { sessionId: string; lat: number; lng: number; altitude?: number; ts: number }[] }) =>
    api<{ accepted: number }>('/tracking/sync', { method: 'POST', body: b }),

  // Push registration
  registerDevice: (b: { token: string; platform: 'ios' | 'android' | 'web' }) =>
    api<any>('/push/devices', { method: 'POST', body: b }),

  // AI engines
  aiRecommend: (b: { mood?: string; budget?: string; weekend?: boolean }) =>
    api<any>('/ai/recommend', { method: 'POST', body: b }),
  aiSmartAlerts: (b: { lat: number; lng: number; battery?: number; altitudeM?: number }) =>
    api<any>('/ai/alerts', { method: 'POST', body: b }),
  aiPacking: (b: { trekId: string; days: number; season?: string }) =>
    api<any>('/ai/packing', { method: 'POST', body: b }),
  aiCompanion: (b: { message: string; sessionId?: string }) =>
    api<any>('/ai/companion', { method: 'POST', body: b }),
  aiFirstAid: (b: { symptoms: string; altitudeM?: number }) =>
    api<any>('/ai/first-aid', { method: 'POST', body: b }),
  aiRoute: (b: { trekId: string; preference: 'fastest' | 'safest' | 'scenic' | 'least-crowded' }) =>
    api<any>('/ai/route', { method: 'POST', body: b }),
  aiFitness: (b: { trekId: string; currentFitness: string; weeksAvailable: number }) =>
    api<any>('/ai/fitness', { method: 'POST', body: b }),
  aiWeatherIntel: (b: { lat: number; lng: number; days?: number }) =>
    api<any>('/ai/weather', { method: 'POST', body: b }),
  aiTrends: () => api<any>('/ai/trends'),

  // Groups
  createGroup: (b: { name: string; trekId?: string }) => api<any>('/groups', { method: 'POST', body: b }),
  joinGroup: (b: { inviteCode: string }) => api<any>('/groups/join', { method: 'POST', body: b }),
  myGroups: () => api<any[]>('/groups'),
  groupMembers: (id: string) => api<any[]>(`/groups/${id}/members`),
  leaveGroup: (id: string) => api<any>(`/groups/${id}/leave`, { method: 'DELETE' }),
  groupChatHistory: (id: string) => api<any[]>(`/groups/${id}/chat`),
  groupChatSend: (id: string, body: string) => api<any>(`/groups/${id}/chat`, { method: 'POST', body: { body } }),

  // History + achievements
  history: () => api<any[]>('/history'),
  achievements: () => api<any[]>('/achievements'),
};
