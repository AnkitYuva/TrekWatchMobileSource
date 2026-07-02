import { Body, Controller, Get, Module, Post, Query, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiProperty, ApiTags } from '@nestjs/swagger';
import { HazardKind } from '@prisma/client';
import { IsEnum, IsLatitude, IsLongitude, IsOptional, IsString, MaxLength } from 'class-validator';
import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { CurrentUser } from '../auth/current-user.decorator';

class CreateHazardDto {
  @ApiProperty({ enum: HazardKind }) @IsEnum(HazardKind) kind!: HazardKind;
  @ApiProperty() @IsLatitude() lat!: number;
  @ApiProperty() @IsLongitude() lng!: number;
  @ApiProperty() @IsString() @MaxLength(280) description!: string;
  @ApiProperty({ required: false }) @IsOptional() @IsString() trekId?: string;
}

@Injectable()
class HazardsService {
  constructor(private prisma: PrismaService) {}

  list(trekId?: string) {
    return this.prisma.hazardReport.findMany({
      where: trekId ? { trekId } : undefined,
      orderBy: { createdAt: 'desc' },
      take: 100,
    });
  }

  create(userId: string, dto: CreateHazardDto) {
    return this.prisma.hazardReport.create({ data: { ...dto, userId } });
  }
}

@ApiTags('hazards')
@Controller('hazards')
class HazardsController {
  constructor(private hazards: HazardsService) {}

  @Get()
  list(@Query('trekId') trekId?: string) {
    return this.hazards.list(trekId);
  }

  @Post()
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  create(@CurrentUser() user: { id: string }, @Body() dto: CreateHazardDto) {
    return this.hazards.create(user.id, dto);
  }
}

@Module({ controllers: [HazardsController], providers: [HazardsService] })
export class HazardsModule {}
