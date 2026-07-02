import { Body, Controller, Get, Param, Post, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { CurrentUser } from '../auth/current-user.decorator';
import { TrackingService } from './tracking.service';
import { AppendPointDto, StartSessionDto } from './dto';

@ApiTags('tracking')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('tracking')
export class TrackingController {
  constructor(private tracking: TrackingService) {}

  @Post('sessions')
  start(@CurrentUser() user: { id: string }, @Body() dto: StartSessionDto) {
    return this.tracking.start(user.id, dto);
  }

  @Get('sessions/active')
  active(@CurrentUser() user: { id: string }) {
    return this.tracking.active(user.id);
  }

  @Post('sessions/:id/points')
  append(
    @CurrentUser() user: { id: string },
    @Param('id') id: string,
    @Body() dto: AppendPointDto,
  ) {
    return this.tracking.append(user.id, id, dto);
  }

  @Post('sessions/:id/stop')
  stop(@CurrentUser() user: { id: string }, @Param('id') id: string) {
    return this.tracking.stop(user.id, id);
  }

  @Post('sync')
  async sync(
    @CurrentUser() user: { id: string },
    @Body() body: { points: Array<{ sessionId: string; lat: number; lng: number; altitude?: number; speed?: number; heading?: number; accuracy?: number; ts?: number }> },
  ) {
    if (!Array.isArray(body?.points) || body.points.length === 0) return { accepted: 0 };
    let accepted = 0;
    // Group by sessionId for efficient appends
    const bySession: Record<string, typeof body.points> = {};
    for (const p of body.points) (bySession[p.sessionId] ||= []).push(p);
    for (const [sessionId, points] of Object.entries(bySession)) {
      for (const p of points) {
        try {
          await this.tracking.append(user.id, sessionId, p);
          accepted++;
        } catch {
          // skip — likely ownership mismatch or stopped session
        }
      }
    }
    return { accepted };
  }
}
