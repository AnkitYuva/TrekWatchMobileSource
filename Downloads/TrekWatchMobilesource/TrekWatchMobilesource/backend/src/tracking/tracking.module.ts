import { Module } from '@nestjs/common';
import { TrackingController } from './tracking.controller';
import { TrackingService } from './tracking.service';
import { AchievementsService } from '../achievements/achievements.service';

@Module({ controllers: [TrackingController], providers: [TrackingService, AchievementsService] })
export class TrackingModule {}
