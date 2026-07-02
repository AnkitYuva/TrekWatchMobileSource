import { Body, Controller, Patch, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { CurrentUser } from '../auth/current-user.decorator';
import { ProfilesService } from './profiles.service';
import { UpdateProfileDto } from './dto';

@ApiTags('profiles')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('profile')
export class ProfilesController {
  constructor(private profiles: ProfilesService) {}

  @Patch()
  update(@CurrentUser() user: { id: string }, @Body() dto: UpdateProfileDto) {
    return this.profiles.update(user.id, dto);
  }
}
