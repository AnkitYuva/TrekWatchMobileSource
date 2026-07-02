import { ApiProperty } from '@nestjs/swagger';
import { IsLatitude, IsLongitude, IsOptional, IsString } from 'class-validator';

export class TriggerSosDto {
  @ApiProperty() @IsLatitude() lat!: number;
  @ApiProperty() @IsLongitude() lng!: number;
  @ApiProperty({ required: false }) @IsOptional() @IsString() sessionId?: string;
  @ApiProperty({ required: false }) @IsOptional() @IsString() message?: string;
}
