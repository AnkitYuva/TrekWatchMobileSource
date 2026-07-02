import { ApiProperty } from '@nestjs/swagger';
import { IsBoolean, IsOptional, IsString, MaxLength } from 'class-validator';

export class CreateContactDto {
  @ApiProperty() @IsString() @MaxLength(80) name!: string;
  @ApiProperty() @IsString() @MaxLength(20) phone!: string;
  @ApiProperty() @IsString() @MaxLength(40) relation!: string;
  @ApiProperty({ required: false }) @IsOptional() @IsBoolean() isPrimary?: boolean;
}
