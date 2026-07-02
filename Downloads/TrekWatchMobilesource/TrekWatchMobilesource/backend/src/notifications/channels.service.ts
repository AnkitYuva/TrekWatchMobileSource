import { Injectable, Logger, OnModuleInit } from '@nestjs/common';

/**
 * Multi-channel delivery service.
 * Twilio SMS, Twilio WhatsApp, and SMTP email are all optional — when their
 * env vars are missing the channel is disabled and the caller still gets a
 * structured result so audit logs stay accurate.
 */
@Injectable()
export class ChannelsService implements OnModuleInit {
  private readonly logger = new Logger(ChannelsService.name);
  private twilioClient: ReturnType<typeof import('twilio')> | null = null;
  private mailer: import('nodemailer').Transporter | null = null;
  private twilioFrom = '';
  private twilioWaFrom = '';
  private smtpFrom = '';

  async onModuleInit() {
    const sid = process.env.TWILIO_SID;
    const token = process.env.TWILIO_TOKEN;
    if (sid && token) {
      try {
        const twilio = (await import('twilio')).default;
        this.twilioClient = twilio(sid, token);
        this.twilioFrom = process.env.TWILIO_FROM || '';
        this.twilioWaFrom = process.env.TWILIO_WA_FROM || '';
        this.logger.log('Twilio client ready');
      } catch (e) {
        this.logger.warn(`Twilio init failed: ${(e as Error).message}`);
      }
    } else {
      this.logger.warn('Twilio not configured — SMS / WhatsApp channels disabled');
    }

    if (process.env.SMTP_HOST && process.env.SMTP_USER) {
      try {
        const nodemailer = await import('nodemailer');
        this.mailer = nodemailer.createTransport({
          host: process.env.SMTP_HOST,
          port: Number(process.env.SMTP_PORT || 587),
          secure: Number(process.env.SMTP_PORT) === 465,
          auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS },
        });
        this.smtpFrom = process.env.SMTP_FROM || `noreply@${process.env.SMTP_HOST}`;
        this.logger.log('SMTP mailer ready');
      } catch (e) {
        this.logger.warn(`SMTP init failed: ${(e as Error).message}`);
      }
    } else {
      this.logger.warn('SMTP not configured — email channel disabled');
    }
  }

  capabilities() {
    return {
      sms: !!(this.twilioClient && this.twilioFrom),
      whatsapp: !!(this.twilioClient && this.twilioWaFrom),
      email: !!this.mailer,
    };
  }

  async sendSms(to: string, body: string): Promise<{ ok: boolean; sid?: string; error?: string }> {
    if (!this.twilioClient || !this.twilioFrom) return { ok: false, error: 'sms-disabled' };
    try {
      const m = await this.twilioClient.messages.create({ to, from: this.twilioFrom, body });
      return { ok: true, sid: m.sid };
    } catch (e) {
      return { ok: false, error: (e as Error).message };
    }
  }

  async sendWhatsApp(to: string, body: string): Promise<{ ok: boolean; sid?: string; error?: string }> {
    if (!this.twilioClient || !this.twilioWaFrom) return { ok: false, error: 'whatsapp-disabled' };
    try {
      const m = await this.twilioClient.messages.create({
        to: to.startsWith('whatsapp:') ? to : `whatsapp:${to}`,
        from: this.twilioWaFrom.startsWith('whatsapp:') ? this.twilioWaFrom : `whatsapp:${this.twilioWaFrom}`,
        body,
      });
      return { ok: true, sid: m.sid };
    } catch (e) {
      return { ok: false, error: (e as Error).message };
    }
  }

  async sendEmail(to: string, subject: string, text: string, html?: string): Promise<{ ok: boolean; messageId?: string; error?: string }> {
    if (!this.mailer) return { ok: false, error: 'email-disabled' };
    try {
      const info = await this.mailer.sendMail({ from: this.smtpFrom, to, subject, text, html });
      return { ok: true, messageId: info.messageId };
    } catch (e) {
      return { ok: false, error: (e as Error).message };
    }
  }
}
