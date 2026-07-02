import { Controller, Get, Param, Query } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { Difficulty } from '@prisma/client';
import { TreksService } from './treks.service';

@ApiTags('treks')
@Controller('treks')
export class TreksController {
  constructor(private treks: TreksService) {}

  @Get()
  list(
    @Query('difficulty') difficulty?: Difficulty,
    @Query('q') q?: string,
    @Query('state') state?: string,
    @Query('take') take?: string,
    @Query('skip') skip?: string,
  ) {
    return this.treks.list({
      difficulty,
      q,
      state,
      take: take ? parseInt(take, 10) : undefined,
      skip: skip ? parseInt(skip, 10) : undefined,
    });
  }

  @Get(':slug')
  bySlug(@Param('slug') slug: string) {
    return this.treks.bySlug(slug);
  }
}
