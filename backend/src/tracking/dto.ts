import { ApiProperty } from '@nestjs/swagger';
import { IsLatitude, IsLongitude, IsNumber, IsOptional, IsString } from 'class-validator';

export class StartSessionDto {
  @ApiProperty({ required: false }) @IsOptional() @IsString() trekId?: string;
}

export class AppendPointDto {
  @ApiProperty() @IsLatitude() lat!: number;
  @ApiProperty() @IsLongitude() lng!: number;
  @ApiProperty({ required: false }) @IsOptional() @IsNumber() altitude?: number;
  @ApiProperty({ required: false }) @IsOptional() @IsNumber() speed?: number;
  @ApiProperty({ required: false }) @IsOptional() @IsNumber() heading?: number;
  @ApiProperty({ required: false }) @IsOptional() @IsNumber() accuracy?: number;
}
