import { API, auth } from './api';

/**
 * Tiny offline sync queue.
 * - When the network is down, mutations are pushed into localStorage.
 * - When the browser comes online (and there's a logged-in user), the queue
 *   is drained, oldest first.
 */

export interface GpsPoint {
  lat: number;
  lng: number;
  altitude?: number;
  speed?: number;
  heading?: number;
  accuracy?: number;
}

type QueuedOp =
  | { kind: 'gps'; sessionId: string; point: GpsPoint; ts: number }
  | { kind: 'sos'; body: { lat: number; lng: number; sessionId?: string; message?: string }; ts: number }
  | { kind: 'hazard'; body: { kind: string; lat: number; lng: number; description: string; trekId?: string }; ts: number };

const KEY = 'tw_offline_queue';

function load(): QueuedOp[] {
  try { return JSON.parse(localStorage.getItem(KEY) || '[]') as QueuedOp[]; }
  catch { return []; }
}
function save(q: QueuedOp[]) { localStorage.setItem(KEY, JSON.stringify(q)); }

export function queueGps(sessionId: string, point: GpsPoint) {
  const q = load();
  q.push({ kind: 'gps', sessionId, point, ts: Date.now() });
  save(q);
}

export function queueSos(body: { lat: number; lng: number; sessionId?: string; message?: string }) {
  const q = load();
  q.push({ kind: 'sos', body, ts: Date.now() });
  save(q);
}

export function queueHazard(body: { kind: string; lat: number; lng: number; description: string; trekId?: string }) {
  const q = load();
  q.push({ kind: 'hazard', body, ts: Date.now() });
  save(q);
}

export function queueLength() { return load().length; }

let draining = false;
export async function drainQueue(): Promise<{ drained: number; failed: number }> {
  if (draining) return { drained: 0, failed: 0 };
  if (!navigator.onLine || !auth.access) return { drained: 0, failed: 0 };
  draining = true;
  let drained = 0; let failed = 0;
  try {
    const q = load();
    const remaining: QueuedOp[] = [];
    for (const op of q) {
      try {
        if (op.kind === 'gps') await API.appendPoint(op.sessionId, op.point);
        else if (op.kind === 'sos') await API.triggerSos(op.body);
        else if (op.kind === 'hazard') await (API as any).submitHazard?.(op.body);
        drained++;
      } catch {
        failed++;
        remaining.push(op);
      }
    }
    save(remaining);
  } finally {
    draining = false;
  }
  return { drained, failed };
}

export function installSyncListeners() {
  window.addEventListener('online', () => { void drainQueue(); });
  // Periodic retry every 30s when online
  setInterval(() => {
    if (navigator.onLine && auth.access && queueLength() > 0) void drainQueue();
  }, 30_000);
}
