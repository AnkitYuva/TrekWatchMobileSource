import { Body, Controller, Post, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { CurrentUser } from '../auth/current-user.decorator';
import { RiskService } from './risk.service';
import { RiskRequestDto } from './dto';

@ApiTags('ai')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('ai')
export class AiController {
  constructor(private risk: RiskService) {}

  @Post('risk')
  riskAssessment(@CurrentUser() user: { id: string }, @Body() dto: RiskRequestDto) {
    return this.risk.assess(user.id, dto);
  }
}
