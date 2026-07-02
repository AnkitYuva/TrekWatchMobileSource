import { Body, Controller, Get, Param, Post, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { CurrentUser } from '../auth/current-user.decorator';
import { SosService } from './sos.service';
import { TriggerSosDto } from './dto';

@ApiTags('sos')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('sos')
export class SosController {
  constructor(private sos: SosService) {}

  @Post('trigger')
  trigger(@CurrentUser() user: { id: string }, @Body() dto: TriggerSosDto) {
    return this.sos.trigger(user.id, dto);
  }

  @Post(':id/resolve')
  resolve(@CurrentUser() user: { id: string }, @Param('id') id: string) {
    return this.sos.resolve(user.id, id);
  }

  @Get()
  list(@CurrentUser() user: { id: string }) {
    return this.sos.list(user.id);
  }
}
