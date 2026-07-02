import { Body, Controller, Delete, Injectable, Module, Post, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiProperty, ApiTags } from '@nestjs/swagger';
import { IsIn, IsString } from 'class-validator';
import { PrismaService } from '../prisma/prisma.service';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { CurrentUser } from '../auth/current-user.decorator';
import { AuthModule } from '../auth/auth.module';
import { FirebaseService } from '../auth/firebase.service';

class RegisterDeviceDto {
  @ApiProperty() @IsString() token!: string;
  @ApiProperty({ enum: ['ios', 'android', 'web'] }) @IsIn(['ios', 'android', 'web']) platform!: string;
}

class UnregisterDeviceDto {
  @ApiProperty() @IsString() token!: string;
}

@Injectable()
export class PushService {
  constructor(private prisma: PrismaService, private firebase: FirebaseService) {}

  register(userId: string, dto: RegisterDeviceDto) {
    return this.prisma.deviceToken.upsert({
      where: { token: dto.token },
      create: { userId, token: dto.token, platform: dto.platform },
      update: { userId, platform: dto.platform, lastSeen: new Date() },
    });
  }

  unregister(userId: string, token: string) {
    return this.prisma.deviceToken.deleteMany({ where: { userId, token } });
  }

  async pushToUser(userId: string, payload: { title: string; body: string; data?: Record<string, string> }) {
    const tokens = await this.prisma.deviceToken.findMany({ where: { userId } });
    if (!tokens.length) return { delivered: 0, total: 0 };
    const delivered = await this.firebase.sendMulticast(tokens.map((t) => t.token), payload);
    return { delivered, total: tokens.length };
  }
}

@ApiTags('push')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('push')
class PushController {
  constructor(private push: PushService) {}

  @Post('devices')
  register(@CurrentUser() user: { id: string }, @Body() dto: RegisterDeviceDto) {
    return this.push.register(user.id, dto);
  }

  @Delete('devices')
  unregister(@CurrentUser() user: { id: string }, @Body() dto: UnregisterDeviceDto) {
    return this.push.unregister(user.id, dto.token);
  }
}

@Module({
  imports: [AuthModule],
  controllers: [PushController],
  providers: [PushService],
  exports: [PushService],
})
export class PushModule {}
