import { Body, Controller, Get, Post, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiProperty, ApiTags } from '@nestjs/swagger';
import { IsInt, IsLatitude, IsLongitude, IsOptional, IsString, Min, Max, IsBoolean, IsIn } from 'class-validator';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { CurrentUser } from '../auth/current-user.decorator';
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

class LatLngDto {
  @ApiProperty() @IsLatitude() lat!: number;
  @ApiProperty() @IsLongitude() lng!: number;
  @ApiProperty({ required: false }) @IsOptional() @IsInt() @Min(1) @Max(14) days?: number;
}
class RecommendDto {
  @ApiProperty({ required: false }) @IsOptional() @IsString() mood?: string;
  @ApiProperty({ required: false }) @IsOptional() @IsString() budget?: string;
  @ApiProperty({ required: false }) @IsOptional() @IsBoolean() weekend?: boolean;
}
class SmartAlertDto {
  @ApiProperty() @IsLatitude() lat!: number;
  @ApiProperty() @IsLongitude() lng!: number;
  @ApiProperty({ required: false }) @IsOptional() @IsInt() battery?: number;
  @ApiProperty({ required: false }) @IsOptional() altitudeM?: number;
  @ApiProperty({ required: false }) @IsOptional() @IsString() experience?: string;
}
class PackingDto {
  @ApiProperty() @IsString() trekId!: string;
  @ApiProperty() @IsInt() @Min(1) @Max(30) days!: number;
  @ApiProperty({ required: false }) @IsOptional() @IsString() season?: string;
}
class ChatDto {
  @ApiProperty() @IsString() message!: string;
  @ApiProperty({ required: false }) @IsOptional() @IsString() sessionId?: string;
}
class FirstAidDto {
  @ApiProperty() @IsString() symptoms!: string;
  @ApiProperty({ required: false }) @IsOptional() altitudeM?: number;
}
class RouteDto {
  @ApiProperty() @IsString() trekId!: string;
  @ApiProperty({ enum: ['fastest', 'safest', 'scenic', 'least-crowded'] })
  @IsIn(['fastest', 'safest', 'scenic', 'least-crowded']) preference!: 'fastest' | 'safest' | 'scenic' | 'least-crowded';
}
class FitnessDto {
  @ApiProperty() @IsString() trekId!: string;
  @ApiProperty() @IsString() currentFitness!: string;
  @ApiProperty() @IsInt() @Min(1) @Max(12) weeksAvailable!: number;
}

@ApiTags('ai')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('ai')
export class AiEnginesController {
  constructor(
    private weather: WeatherIntelService,
    private rec: RecommendationService,
    private alerts: SmartAlertService,
    private packing: PackingService,
    private companion: CompanionService,
    private firstAid: FirstAidService,
    private route: RouteAdvisorService,
    private fitness: FitnessCoachService,
    private trend: TrendService,
  ) {}

  @Post('weather')
  weatherIntel(@Body() dto: LatLngDto) {
    return this.weather.analyze(dto);
  }

  @Post('recommend')
  recommend(@CurrentUser() u: { id: string }, @Body() dto: RecommendDto) {
    return this.rec.recommend(u.id, dto);
  }

  @Post('alerts')
  smartAlerts(@Body() dto: SmartAlertDto) {
    return this.alerts.analyze(dto);
  }

  @Post('packing')
  pack(@Body() dto: PackingDto) {
    return this.packing.build(dto);
  }

  @Post('companion')
  companionChat(@CurrentUser() u: { id: string }, @Body() dto: ChatDto) {
    return this.companion.ask(u.id, dto.message, dto.sessionId);
  }

  @Post('first-aid')
  firstAidChat(@CurrentUser() u: { id: string }, @Body() dto: FirstAidDto) {
    return this.firstAid.triage(u.id, dto.symptoms, dto.altitudeM);
  }

  @Post('route')
  routeAdvise(@Body() dto: RouteDto) {
    return this.route.advise(dto);
  }

  @Post('fitness')
  fitnessPlan(@Body() dto: FitnessDto) {
    return this.fitness.plan(dto);
  }

  @Get('trends')
  trends() {
    return this.trend.trending();
  }
}
