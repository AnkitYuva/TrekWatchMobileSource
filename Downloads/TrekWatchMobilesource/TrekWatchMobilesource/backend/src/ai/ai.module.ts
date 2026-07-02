import { Module } from '@nestjs/common';
import { AiController } from './ai.controller';
import { RiskService } from './risk.service';
import { AiEnginesController } from './engines.controller';
import {
  WeatherIntelService,
  RecommendationService,
  SmartAlertService,
  PackingService,
  CompanionService,
  FirstAidService,
  RouteAdvisorService,
  FitnessCoachService,
  TrendService,
} from './engines.service';
import { AuthModule } from '../auth/auth.module';

@Module({
  imports: [AuthModule],
  controllers: [AiController, AiEnginesController],
  providers: [
    RiskService,
    WeatherIntelService,
    RecommendationService,
    SmartAlertService,
    PackingService,
    CompanionService,
    FirstAidService,
    RouteAdvisorService,
    FitnessCoachService,
    TrendService,
  ],
  exports: [RiskService],
})
export class AiModule {}
