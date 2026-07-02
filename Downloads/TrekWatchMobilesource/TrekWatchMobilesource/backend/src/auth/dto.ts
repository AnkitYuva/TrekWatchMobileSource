import { ApiProperty } from '@nestjs/swagger';
import { IsEmail, IsEnum, IsOptional, IsString, MinLength, MaxLength } from 'class-validator';
import { AuthProvider } from '@prisma/client';

export class RegisterDto {
  @ApiProperty() @IsEmail() email!: string;
  @ApiProperty() @IsString() @MinLength(6) @MaxLength(72) password!: string;
  @ApiProperty() @IsString() @MinLength(2) @MaxLength(80) name!: string;
  @ApiProperty({ required: false }) @IsOptional() @IsString() phone?: string;
  @ApiProperty({ required: false }) @IsOptional() @IsString() bloodGroup?: string;
}

export class LoginDto {
  @ApiProperty() @IsEmail() email!: string;
  @ApiProperty() @IsString() @MinLength(6) password!: string;
}

export class RefreshDto {
  @ApiProperty() @IsString() refreshToken!: string;
}

export class OAuthDto {
  @ApiProperty({ enum: AuthProvider }) @IsEnum(AuthProvider) provider!: AuthProvider;
  @ApiProperty() @IsString() providerId!: string;
  @ApiProperty() @IsEmail() email!: string;
  @ApiProperty() @IsString() name!: string;
  @ApiProperty({ required: false }) @IsOptional() @IsString() avatarUrl?: string;
  @ApiProperty({ required: false, description: 'Firebase ID token — required when Firebase Admin is configured' })
  @IsOptional() @IsString() idToken?: string;
}
