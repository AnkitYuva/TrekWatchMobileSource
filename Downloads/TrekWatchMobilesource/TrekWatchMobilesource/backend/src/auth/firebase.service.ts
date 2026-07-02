import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import type { App } from 'firebase-admin/app';
import type { Messaging } from 'firebase-admin/messaging';

type DecodedToken = {
  uid: string;
  email?: string;
  name?: string;
  picture?: string;
  firebase?: { sign_in_provider?: string };
};

/**
 * Firebase Admin wrapper (modular v14 API).
 * When FIREBASE_PROJECT_ID + FIREBASE_CLIENT_EMAIL + FIREBASE_PRIVATE_KEY are
 * set, ID tokens are cryptographically verified and FCM messages can be sent.
 * Otherwise the service stays in disabled mode so the backend still boots
 * (dev/demo).
 */
@Injectable()
export class FirebaseService implements OnModuleInit {
  private readonly logger = new Logger(FirebaseService.name);
  private app: App | null = null;
  private auth: import('firebase-admin/auth').Auth | null = null;
  private messaging: Messaging | null = null;
  private ready = false;

  async onModuleInit() {
    const projectId = process.env.FIREBASE_PROJECT_ID;
    const clientEmail = process.env.FIREBASE_CLIENT_EMAIL;
    const rawKey = process.env.FIREBASE_PRIVATE_KEY;
    if (!projectId || !clientEmail || !rawKey) {
      this.logger.warn(
        'Firebase Admin not configured — OAuth tokens will be trusted from frontend payload (dev only).',
      );
      return;
    }
    try {
      const { initializeApp, cert, getApps } = await import('firebase-admin/app');
      const { getAuth } = await import('firebase-admin/auth');
      const { getMessaging } = await import('firebase-admin/messaging');
      this.app = getApps()[0] ?? initializeApp({
        credential: cert({
          projectId,
          clientEmail,
          privateKey: rawKey.replace(/\\n/g, '\n'),
        }),
      });
      this.auth = getAuth(this.app);
      this.messaging = getMessaging(this.app);
      this.ready = true;
      this.logger.log(`Firebase Admin initialised for project ${projectId}`);
    } catch (e) {
      this.logger.error(`Firebase Admin init failed: ${(e as Error).message}`);
    }
  }

  isEnabled() {
    return this.ready;
  }

  async verifyIdToken(idToken: string): Promise<DecodedToken | null> {
    if (!this.ready || !this.auth) return null;
    try {
      return (await this.auth.verifyIdToken(idToken)) as DecodedToken;
    } catch (e) {
      this.logger.warn(`verifyIdToken rejected: ${(e as Error).message}`);
      return null;
    }
  }

  /** Send a single FCM push. Returns the message id, or null when disabled. */
  async sendPush(token: string, payload: { title: string; body: string; data?: Record<string, string> }): Promise<string | null> {
    if (!this.ready || !this.messaging) return null;
    try {
      return await this.messaging.send({
        token,
        notification: { title: payload.title, body: payload.body },
        data: payload.data,
      });
    } catch (e) {
      this.logger.warn(`sendPush failed: ${(e as Error).message}`);
      return null;
    }
  }

  /** Bulk send. Returns success count. */
  async sendMulticast(tokens: string[], payload: { title: string; body: string; data?: Record<string, string> }): Promise<number> {
    if (!this.ready || !this.messaging || tokens.length === 0) return 0;
    try {
      const res = await this.messaging.sendEachForMulticast({
        tokens,
        notification: { title: payload.title, body: payload.body },
        data: payload.data,
      });
      return res.successCount;
    } catch (e) {
      this.logger.warn(`sendMulticast failed: ${(e as Error).message}`);
      return 0;
    }
  }
}
