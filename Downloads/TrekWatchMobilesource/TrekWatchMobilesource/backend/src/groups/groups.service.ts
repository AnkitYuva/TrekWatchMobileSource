import { Injectable, NotFoundException, ForbiddenException, BadRequestException } from '@nestjs/common';
import * as crypto from 'crypto';
import { PrismaService } from '../prisma/prisma.service';

export interface CreateGroupDto { name: string; trekId?: string; }
export interface JoinGroupDto { inviteCode: string; }
export interface SendChatDto { body: string; }

function randomCode() {
  return crypto.randomBytes(4).toString('hex').toUpperCase();
}

@Injectable()
export class GroupsService {
  constructor(private prisma: PrismaService) {}

  async create(userId: string, dto: CreateGroupDto) {
    if (!dto.name?.trim()) throw new BadRequestException('Name required');
    return this.prisma.trekGroup.create({
      data: {
        name: dto.name,
        trekId: dto.trekId,
        leaderId: userId,
        inviteCode: randomCode(),
        members: { create: { userId, role: 'leader' } },
      },
      include: { members: { include: { user: { select: { id: true, email: true, profile: true } } } } },
    });
  }

  async list(userId: string) {
    return this.prisma.trekGroup.findMany({
      where: { active: true, members: { some: { userId } } },
      include: { members: true, trek: { select: { id: true, slug: true, name: true } } },
      orderBy: { createdAt: 'desc' },
    });
  }

  async join(userId: string, dto: JoinGroupDto) {
    const group = await this.prisma.trekGroup.findUnique({ where: { inviteCode: dto.inviteCode } });
    if (!group || !group.active) throw new NotFoundException('Invalid invite code');
    await this.prisma.groupMember.upsert({
      where: { groupId_userId: { groupId: group.id, userId } },
      create: { groupId: group.id, userId, role: 'member' },
      update: {},
    });
    return group;
  }

  async leave(userId: string, groupId: string) {
    return this.prisma.groupMember.deleteMany({ where: { groupId, userId } });
  }

  async members(userId: string, groupId: string) {
    const member = await this.prisma.groupMember.findUnique({
      where: { groupId_userId: { groupId, userId } },
    });
    if (!member) throw new ForbiddenException('Not a member');
    return this.prisma.groupMember.findMany({
      where: { groupId },
      include: { user: { select: { id: true, email: true, profile: true } } },
    });
  }

  async sendChat(userId: string, groupId: string, dto: SendChatDto) {
    const member = await this.prisma.groupMember.findUnique({
      where: { groupId_userId: { groupId, userId } },
    });
    if (!member) throw new ForbiddenException('Not a member');
    return this.prisma.chatMessage.create({
      data: { groupId, userId, body: dto.body },
      include: { user: { select: { id: true, profile: { select: { name: true, initials: true } } } } },
    });
  }

  async chatHistory(userId: string, groupId: string, take = 50) {
    const member = await this.prisma.groupMember.findUnique({
      where: { groupId_userId: { groupId, userId } },
    });
    if (!member) throw new ForbiddenException('Not a member');
    return this.prisma.chatMessage.findMany({
      where: { groupId },
      orderBy: { createdAt: 'desc' },
      take,
      include: { user: { select: { id: true, profile: { select: { name: true, initials: true } } } } },
    });
  }
}
