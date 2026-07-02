import { Body, Controller, Get, Injectable, Module, Param, Post, Query, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiProperty, ApiTags } from '@nestjs/swagger';
import { IsBoolean, IsLatitude, IsLongitude, IsOptional, IsString, MaxLength } from 'class-validator';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { CurrentUser } from '../auth/current-user.decorator';

class VoteDto { @ApiProperty() @IsBoolean() upvote!: boolean; }
class WildlifeDto {
  @ApiProperty() @IsString() @MaxLength(80) species!: string;
  @ApiProperty() @IsLatitude() lat!: number;
  @ApiProperty() @IsLongitude() lng!: number;
  @ApiProperty({ required: false }) @IsOptional() @IsString() @MaxLength(280) description?: string;
  @ApiProperty({ required: false }) @IsOptional() @IsString() trekId?: string;
}

@Injectable()
export class CommunityService {
  constructor(private prisma: PrismaService) {}

  async voteOnHazard(userId: string, hazardId: string, upvote: boolean) {
    const result = await this.prisma.$transaction(async (tx) => {
      const existing = await tx.hazardVote.findUnique({ where: { hazardId_userId: { hazardId, userId } } });
      if (existing && existing.upvote === upvote) {
        // Toggle off
        await tx.hazardVote.delete({ where: { id: existing.id } });
        const field = upvote ? 'upvotes' : 'downvotes';
        return tx.hazardReport.update({ where: { id: hazardId }, data: { [field]: { decrement: 1 } } });
      }
      if (existing) {
        await tx.hazardVote.update({ where: { id: existing.id }, data: { upvote } });
        const inc = upvote ? { upvotes: { increment: 1 }, downvotes: { decrement: 1 } } : { upvotes: { decrement: 1 }, downvotes: { increment: 1 } };
        return tx.hazardReport.update({ where: { id: hazardId }, data: inc });
      }
      await tx.hazardVote.create({ data: { hazardId, userId, upvote } });
      const field = upvote ? 'upvotes' : 'downvotes';
      const updated = await tx.hazardReport.update({ where: { id: hazardId }, data: { [field]: { increment: 1 } } });
      // Auto-verify after 5 net upvotes
      if (!updated.verified && updated.upvotes - updated.downvotes >= 5) {
        return tx.hazardReport.update({ where: { id: hazardId }, data: { verified: true } });
      }
      return updated;
    });
    return result;
  }

  /** Hazards near a coordinate, within radiusKm, ordered by recent + verified. */
  async nearbyHazards(lat: number, lng: number, radiusKm = 20) {
    // Crude bounding box; for production switch to PostGIS or earthdistance.
    const dLat = radiusKm / 111;
    const dLng = radiusKm / (111 * Math.cos((lat * Math.PI) / 180));
    return this.prisma.hazardReport.findMany({
      where: {
        lat: { gte: lat - dLat, lte: lat + dLat },
        lng: { gte: lng - dLng, lte: lng + dLng },
        createdAt: { gt: new Date(Date.now() - 14 * 24 * 3600 * 1000) },
      },
      orderBy: [{ verified: 'desc' }, { createdAt: 'desc' }],
      take: 100,
    });
  }

  reportWildlife(userId: string, dto: WildlifeDto) {
    const data: Prisma.WildlifeReportCreateInput = {
      user: { connect: { id: userId } },
      species: dto.species,
      lat: dto.lat,
      lng: dto.lng,
      description: dto.description,
      trek: dto.trekId ? { connect: { id: dto.trekId } } : undefined,
    };
    return this.prisma.wildlifeReport.create({ data });
  }

  listWildlife(opts: { trekId?: string; species?: string }) {
    return this.prisma.wildlifeReport.findMany({
      where: { ...(opts.trekId && { trekId: opts.trekId }), ...(opts.species && { species: { contains: opts.species, mode: 'insensitive' } }) },
      orderBy: { spottedAt: 'desc' },
      take: 100,
    });
  }
}

@ApiTags('community')
@Controller('community')
class CommunityController {
  constructor(private community: CommunityService) {}

  @Post('hazards/:id/vote')
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  voteOnHazard(@CurrentUser() u: { id: string }, @Param('id') id: string, @Body() dto: VoteDto) {
    return this.community.voteOnHazard(u.id, id, dto.upvote);
  }

  @Get('hazards/nearby')
  nearby(@Query('lat') lat: string, @Query('lng') lng: string, @Query('radiusKm') radiusKm?: string) {
    return this.community.nearbyHazards(parseFloat(lat), parseFloat(lng), radiusKm ? parseFloat(radiusKm) : 20);
  }

  @Post('wildlife')
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  reportWildlife(@CurrentUser() u: { id: string }, @Body() dto: WildlifeDto) {
    return this.community.reportWildlife(u.id, dto);
  }

  @Get('wildlife')
  listWildlife(@Query('trekId') trekId?: string, @Query('species') species?: string) {
    return this.community.listWildlife({ trekId, species });
  }
}

@Module({ controllers: [CommunityController], providers: [CommunityService], exports: [CommunityService] })
export class CommunityModule {}
