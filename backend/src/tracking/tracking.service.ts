import { Injectable, NotFoundException, ForbiddenException } from '@nestjs/common';
import { TrackingStatus } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { AppendPointDto, StartSessionDto } from './dto';
import { AchievementsService } from '../achievements/achievements.service';

function haversineMeters(a: { lat: number; lng: number }, b: { lat: number; lng: number }) {
  const R = 6371000;
  const toR = (d: number) => (d * Math.PI) / 180;
  const dLat = toR(b.lat - a.lat);
  const dLon = toR(b.lng - a.lng);
  const x =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toR(a.lat)) * Math.cos(toR(b.lat)) * Math.sin(dLon / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(x), Math.sqrt(1 - x));
}

@Injectable()
export class TrackingService {
  constructor(private prisma: PrismaService, private achievements: AchievementsService) {}

  start(userId: string, dto: StartSessionDto) {
    return this.prisma.trackingSession.create({
      data: { userId, trekId: dto.trekId },
    });
  }

  active(userId: string) {
    return this.prisma.trackingSession.findFirst({
      where: { userId, status: TrackingStatus.ACTIVE },
      orderBy: { startedAt: 'desc' },
    });
  }

  async append(userId: string, sessionId: string, dto: AppendPointDto) {
    const session = await this.prisma.trackingSession.findUnique({
      where: { id: sessionId },
      include: { gpsLogs: { orderBy: { recordedAt: 'desc' }, take: 1 } },
    });
    if (!session) throw new NotFoundException('Session not found');
    if (session.userId !== userId) throw new ForbiddenException();
    if (session.status !== TrackingStatus.ACTIVE) {
      throw new ForbiddenException('Session is not active');
    }

    const last = session.gpsLogs[0];
    const delta = last
      ? haversineMeters({ lat: last.lat, lng: last.lng }, { lat: dto.lat, lng: dto.lng })
      : 0;
    const newDistance = session.distanceM + (delta > 2 ? delta : 0);
    const newMaxAlt =
      dto.altitude != null
        ? Math.max(session.maxAltM ?? -Infinity, dto.altitude)
        : session.maxAltM;

    const [log, updated] = await this.prisma.$transaction([
      this.prisma.gpsLog.create({
        data: {
          sessionId,
          lat: dto.lat,
          lng: dto.lng,
          altitude: dto.altitude,
          speed: dto.speed,
          heading: dto.heading,
          accuracy: dto.accuracy,
        },
      }),
      this.prisma.trackingSession.update({
        where: { id: sessionId },
        data: {
          distanceM: newDistance,
          maxAltM: newMaxAlt,
          durationS: Math.round((Date.now() - new Date(session.startedAt).getTime()) / 1000),
        },
      }),
    ]);
    return { log, session: updated };
  }

  async stop(userId: string, sessionId: string) {
    const session = await this.prisma.trackingSession.findUnique({ where: { id: sessionId } });
    if (!session) throw new NotFoundException();
    if (session.userId !== userId) throw new ForbiddenException();
    const endedAt = new Date();
    const durationS = Math.round((endedAt.getTime() - session.startedAt.getTime()) / 1000);
    const avgSpeedKmh = durationS > 0 ? (session.distanceM / durationS) * 3.6 : 0;
    const stopped = await this.prisma.trackingSession.update({
      where: { id: sessionId },
      data: {
        endedAt,
        durationS,
        avgSpeedKmh,
        status: TrackingStatus.COMPLETED,
      },
    });
    // Fire-and-forget achievement evaluation
    this.achievements.evaluate(userId).catch(() => null);
    return stopped;
  }
}
