import { Body, Controller, Delete, Get, Param, Post, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { IsOptional, IsString } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { CurrentUser } from '../auth/current-user.decorator';
import { GroupsService } from './groups.service';

class CreateGroupBodyDto {
  @ApiProperty() @IsString() name!: string;
  @ApiProperty({ required: false }) @IsOptional() @IsString() trekId?: string;
}
class JoinGroupBodyDto {
  @ApiProperty() @IsString() inviteCode!: string;
}
class ChatBodyDto {
  @ApiProperty() @IsString() body!: string;
}

@ApiTags('groups')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('groups')
export class GroupsController {
  constructor(private groups: GroupsService) {}

  @Get()
  list(@CurrentUser() user: { id: string }) {
    return this.groups.list(user.id);
  }

  @Post()
  create(@CurrentUser() user: { id: string }, @Body() dto: CreateGroupBodyDto) {
    return this.groups.create(user.id, dto);
  }

  @Post('join')
  join(@CurrentUser() user: { id: string }, @Body() dto: JoinGroupBodyDto) {
    return this.groups.join(user.id, dto);
  }

  @Delete(':id/leave')
  leave(@CurrentUser() user: { id: string }, @Param('id') id: string) {
    return this.groups.leave(user.id, id);
  }

  @Get(':id/members')
  members(@CurrentUser() user: { id: string }, @Param('id') id: string) {
    return this.groups.members(user.id, id);
  }

  @Post(':id/chat')
  sendChat(@CurrentUser() user: { id: string }, @Param('id') id: string, @Body() dto: ChatBodyDto) {
    return this.groups.sendChat(user.id, id, dto);
  }

  @Get(':id/chat')
  chatHistory(@CurrentUser() user: { id: string }, @Param('id') id: string) {
    return this.groups.chatHistory(user.id, id);
  }
}
