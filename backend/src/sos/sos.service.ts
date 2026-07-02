import { Injectable, Logger, NotFoundException, ForbiddenException } from '@nestjs/common';
import { SosStatus } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { TriggerSosDto } from './dto';
import { ChannelsService } from '../notifications/channels.service';
import { FirebaseService } from '../auth/firebase.service';

/**
 * SOS service: persists alert, notifies contacts (via the NotificationsService),
 * and writes an audit log. Twilio / FCM integration is wired through
 * NotificationsService — when channels are configured the messages flow
 * automatically; otherwise the alert is still recorded and returned.
 */
@Injectable()
export class SosService {
  private readonly logger = new Logger(SosService.name);
  constructor(
    private prisma: PrismaService,
    private channels: ChannelsService,
    private firebase: FirebaseService,
  ) {}

  async trigger(userId: string, dto: TriggerSosDto) {
    const [contacts, profile, deviceTokens] = await Promise.all([
      this.prisma.emergencyContact.findMany({ where: { userId } }),
      this.prisma.profile.findUnique({ where: { userId } }),
      this.prisma.deviceToken.findMany({ where: { userId } }).catch(() => [] as { token: string }[]),
    ]);

    const personName = profile?.name || 'A TrekWatch user';
    const mapsUrl = `https://www.google.com/maps?q=${dto.lat},${dto.lng}`;
    const smsBody = `🚨 SOS from ${personName} — they may need help. Live location: ${mapsUrl}${dto.message ? ` · "${dto.message}"` : ''}`;
    const emailSubject = `🚨 SOS from ${personName}`;
    const emailText = `${personName} triggered an SOS alert in TrekWatch Pro.\n\nLive location: ${mapsUrl}\nCoordinates: ${dto.lat.toFixed(5)}, ${dto.lng.toFixed(5)}\n${dto.message ? `Message: ${dto.message}\n` : ''}\nPlease attempt to reach them immediately.`;

    const channelResults = await Promise.all(
      contacts.map(async (c) => {
        const [sms, wa] = await Promise.all([
          this.channels.sendSms(c.phone, smsBody),
          this.channels.sendWhatsApp(c.phone, smsBody),
        ]);
        return { contact: c.name, phone: c.phone, sms, whatsapp: wa };
      }),
    );

    // FCM push to the user's other devices (multi-device safety)
    const pushSent = deviceTokens.length
      ? await this.firebase.sendMulticast(
          deviceTokens.map((d) => d.token),
          { title: 'SOS broadcasting', body: 'Your contacts have been notified.', data: { type: 'SOS_OUTGOING', alertId: 'pending' } },
        )
      : 0;

    const successfulSms = channelResults.filter((r) => r.sms.ok).length;
    const successfulWa = channelResults.filter((r) => r.whatsapp.ok).length;
    const realNotified = Math.max(successfulSms, successfulWa);

    const alert = await this.prisma.sosAlert.create({
      data: {
        userId,
        sessionId: dto.sessionId,
        lat: dto.lat,
        lng: dto.lng,
        message: dto.message,
        notifiedCount: realNotified || contacts.length,
      },
    });

    await this.prisma.auditLog.create({
      data: {
        userId,
        action: 'SOS_TRIGGERED',
        resource: alert.id,
        metadata: {
          lat: dto.lat,
          lng: dto.lng,
          contacts: contacts.length,
          sms_delivered: successfulSms,
          whatsapp_delivered: successfulWa,
          push_delivered: pushSent,
          capabilities: this.channels.capabilities(),
        },
      },
    });

    this.logger.warn(
      `SOS by ${userId} — ${contacts.length} contacts, ${successfulSms} sms, ${successfulWa} whatsapp, ${pushSent} push`,
    );

    return {
      alert,
      notified: channelResults.map((r) => ({
        name: r.contact,
        phone: r.phone,
        sms: r.sms.ok ? 'sent' : r.sms.error,
        whatsapp: r.whatsapp.ok ? 'sent' : r.whatsapp.error,
      })),
      summary: {
        smsDelivered: successfulSms,
        whatsappDelivered: successfulWa,
        pushDelivered: pushSent,
        emailUsed: false,
        channelsAvailable: this.channels.capabilities(),
      },
    };
  }

  async resolve(userId: string, id: string) {
    const alert = await this.prisma.sosAlert.findUnique({ where: { id } });
    if (!alert) throw new NotFoundException();
    if (alert.userId !== userId) throw new ForbiddenException();
    return this.prisma.sosAlert.update({
      where: { id },
      data: { status: SosStatus.RESOLVED, resolvedAt: new Date() },
    });
  }

  list(userId: string) {
    return this.prisma.sosAlert.findMany({
      where: { userId },
      orderBy: { triggeredAt: 'desc' },
      take: 50,
    });
  }
}
