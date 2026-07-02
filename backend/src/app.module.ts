import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { ThrottlerModule, ThrottlerGuard } from '@nestjs/throttler';
import { APP_GUARD } from '@nestjs/core';

import { PrismaModule } from './prisma/prisma.module';
import { RedisModule } from './common/redis.module';
import { AuthModule } from './auth/auth.module';
import { UsersModule } from './users/users.module';
import { ProfilesModule } from './profiles/profiles.module';
import { EmergencyContactsModule } from './emergency-contacts/emergency-contacts.module';
import { TreksModule } from './treks/treks.module';
import { TrackingModule } from './tracking/tracking.module';
import { SosModule } from './sos/sos.module';
import { HazardsModule } from './hazards/hazards.module';
import { NotificationsModule } from './notifications/notifications.module';
import { AiModule } from './ai/ai.module';
import { PushModule } from './push/push.module';
import { GroupsModule } from './groups/groups.module';
import { CommunityModule } from './community/community.module';
import { HistoryModule } from './history/history.module';
import { AdminModule } from './admin/admin.module';
import { HealthController } from './common/health.controller';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    ThrottlerModule.forRoot([{ ttl: 60_000, limit: 120 }]),
    PrismaModule,
    RedisModule,
    AuthModule,
    UsersModule,
    ProfilesModule,
    EmergencyContactsModule,
    TreksModule,
    TrackingModule,
    SosModule,
    HazardsModule,
    NotificationsModule,
    PushModule,
    GroupsModule,
    CommunityModule,
    HistoryModule,
    AdminModule,
    AiModule,
  ],
  controllers: [HealthController],
  providers: [{ provide: APP_GUARD, useClass: ThrottlerGuard }],
})
export class AppModule {}
