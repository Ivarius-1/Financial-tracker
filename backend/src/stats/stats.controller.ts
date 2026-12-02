import { Controller, Get, Query, Res, Post } from '@nestjs/common'
import type { Response } from 'express'
import { CurrentUser } from 'src/auth/user.decorator'
import { StatsByCategoryDto } from './dto/statsByCategory.dto'
import { StatsPeriodDto } from './dto/statsPeriod.dto'
import { StatsService } from './stats.service'

@Controller('stats')
export class StatsController {
  constructor(private readonly statsService: StatsService) {}

  @Get('summary')
  async getSummary(@Query() query: StatsPeriodDto, @CurrentUser() userId: string, @Res() res: Response) {
    const result = await this.statsService.getSummary(query, userId)

    return res.status(200).json(result)
  }

  @Get('by-category')
  async getByCategory(@Query() query: StatsByCategoryDto, @CurrentUser() userId: string, @Res() res: Response) {
    const result = await this.statsService.getByCategory(query, userId)

    return res.status(200).json(result)
  }

  @Get('daily')
  async getDaily(@Query() query: StatsPeriodDto, @CurrentUser() userId: string, @Res() res: Response) {
    const result = await this.statsService.getDaily(query, userId)

    return res.status(200).json(result)
  }
}