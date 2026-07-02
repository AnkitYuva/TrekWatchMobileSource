import { Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { PassportModule } from '@nestjs/passport';
import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';
import { JwtStrategy } from './jwt.strategy';
import { FirebaseService } from './firebase.service';

@Module({
  imports: [
    PassportModule,
    JwtModule.register({ secret: process.env.JWT_ACCESS_SECRET || 'change-me-access' }),
  ],
  controllers: [AuthController],
  providers: [AuthService, JwtStrategy, FirebaseService],
  // Re-export JwtModule so any module that imports AuthModule (e.g. GroupsModule
  // for the TrackingGateway's handshake verification) also gets JwtService.
  exports: [AuthService, FirebaseService, JwtModule],
})
export class AuthModule {}
