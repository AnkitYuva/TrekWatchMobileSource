import { ApiProperty } from '@nestjs/swagger';
import { IsLatitude, IsLongitude, IsOptional, IsString } from 'class-validator';

export class RiskRequestDto {
  @ApiProperty() @IsString() trekId!: string;
  @ApiProperty({ required: false }) @IsOptional() @IsLatitude() userLat?: number;
  @ApiProperty({ required: false }) @IsOptional() @IsLongitude() userLng?: number;
  @ApiProperty({ required: false }) @IsOptional() @IsString() fitnessLevel?: string;
  @ApiProperty({ required: false }) @IsOptional() @IsString() experience?: string;
}
