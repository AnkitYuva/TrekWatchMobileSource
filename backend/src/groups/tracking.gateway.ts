import { Logger } from '@nestjs/common';
import {
  WebSocketGateway,
  WebSocketServer,
  SubscribeMessage,
  MessageBody,
  ConnectedSocket,
  OnGatewayConnection,
  OnGatewayDisconnect,
} from '@nestjs/websockets';
import { JwtService } from '@nestjs/jwt';
import type { Server, Socket } from 'socket.io';
import { PrismaService } from '../prisma/prisma.service';
import { GroupsService } from './groups.service';

interface AuthedSocket extends Socket {
  userId?: string;
  groupId?: string;
}

interface PingPayload {
  groupId: string;
  lat: number;
  lng: number;
  altitude?: number;
  battery?: number;
  heading?: number;
  speed?: number;
}

interface ChatPayload {
  groupId: string;
  body: string;
}

/**
 * Real-time group tracking + chat over Socket.IO.
 * Auth: client supplies the JWT as `auth.token` in the io({ auth }) options.
 * Rooms: one room per groupId. Server-side membership check on join.
 */
@WebSocketGateway({
  cors: { origin: (process.env.CORS_ORIGINS || 'http://localhost:5173').split(',').map((s) => s.trim()) },
  namespace: '/ws',
})
export class TrackingGateway implements OnGatewayConnection, OnGatewayDisconnect {
  private readonly logger = new Logger(TrackingGateway.name);
  @WebSocketServer() server!: Server;

  constructor(
    private jwt: JwtService,
    private prisma: PrismaService,
    private groups: GroupsService,
  ) {}

  async handleConnection(client: AuthedSocket) {
    try {
      const token = (client.handshake.auth as { token?: string })?.token || client.handshake.headers.authorization?.split(' ')[1];
      if (!token) throw new Error('No token');
      const payload = await this.jwt.verifyAsync<{ sub: string }>(token, {
        secret: process.env.JWT_ACCESS_SECRET!,
      });
      client.userId = payload.sub;
      this.logger.log(`ws connect ${client.id} user=${payload.sub}`);
    } catch (e) {
      this.logger.warn(`ws auth failed for ${client.id}: ${(e as Error).message}`);
      client.disconnect();
    }
  }

  handleDisconnect(client: AuthedSocket) {
    if (client.groupId && client.userId) {
      client.to(client.groupId).emit('member:left', { userId: client.userId });
    }
  }

  @SubscribeMessage('group:join')
  async onJoin(@MessageBody() body: { groupId: string }, @ConnectedSocket() client: AuthedSocket) {
    if (!client.userId) return { ok: false, error: 'unauthed' };
    const member = await this.prisma.groupMember.findUnique({
      where: { groupId_userId: { groupId: body.groupId, userId: client.userId } },
    });
    if (!member) return { ok: false, error: 'not-a-member' };
    client.join(body.groupId);
    client.groupId = body.groupId;
    client.to(body.groupId).emit('member:joined', { userId: client.userId });
    return { ok: true };
  }

  @SubscribeMessage('location:ping')
  async onPing(@MessageBody() data: PingPayload, @ConnectedSocket() client: AuthedSocket) {
    if (!client.userId || !client.groupId || client.groupId !== data.groupId) return { ok: false };
    this.server.to(data.groupId).emit('location:update', {
      userId: client.userId,
      lat: data.lat,
      lng: data.lng,
      altitude: data.altitude,
      battery: data.battery,
      heading: data.heading,
      speed: data.speed,
      ts: Date.now(),
    });
    return { ok: true };
  }

  @SubscribeMessage('chat:send')
  async onChat(@MessageBody() data: ChatPayload, @ConnectedSocket() client: AuthedSocket) {
    if (!client.userId || !client.groupId) return { ok: false };
    const msg = await this.groups.sendChat(client.userId, data.groupId, { body: data.body });
    this.server.to(data.groupId).emit('chat:message', msg);
    return { ok: true };
  }

  @SubscribeMessage('group:leave')
  async onLeave(@MessageBody() body: { groupId: string }, @ConnectedSocket() client: AuthedSocket) {
    client.leave(body.groupId);
    if (client.groupId === body.groupId) client.groupId = undefined;
    return { ok: true };
  }
}
