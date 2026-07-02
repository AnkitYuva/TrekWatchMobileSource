import { Body, Controller, Delete, Get, Param, Post, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { CurrentUser } from '../auth/current-user.decorator';
import { EmergencyContactsService } from './emergency-contacts.service';
import { CreateContactDto } from './dto';

@ApiTags('emergency-contacts')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('emergency-contacts')
export class EmergencyContactsController {
  constructor(private contacts: EmergencyContactsService) {}

  @Get()
  list(@CurrentUser() user: { id: string }) {
    return this.contacts.list(user.id);
  }

  @Post()
  create(@CurrentUser() user: { id: string }, @Body() dto: CreateContactDto) {
    return this.contacts.create(user.id, dto);
  }

  @Delete(':id')
  remove(@CurrentUser() user: { id: string }, @Param('id') id: string) {
    return this.contacts.remove(user.id, id);
  }
}
