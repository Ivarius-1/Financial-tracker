import { Body, Controller, Delete, Get, Post, Query, Res } from '@nestjs/common'
import type { Response } from 'express'
import { CurrentUser } from 'src/auth/user.decorator'
import { StatsPeriodDto } from 'src/stats/dto/statsPeriod.dto'
import { AiService } from './ai.service'
import { ChatDto } from './dto/chat.dto'

@Controller('ai')
export class AiController {
  constructor(private readonly aiService: AiService) {}

  @Get('digest')
  async getDigest(@Query() query: StatsPeriodDto, @CurrentUser() userId: string, @Res() res: Response) {
    const result = await this.aiService.getDigest(query, userId)

    return res.status(200).json(result)
  }

  @Post('chat')
  async chat(@Body() dto: ChatDto, @CurrentUser() userId: string, @Res() res: Response) {
    const result = await this.aiService.chat(dto.message, userId)

    return res.status(200).json(result)
  }

  @Get('history')
  async getHistory(@CurrentUser() userId: string, @Res() res: Response) {
    const result = await this.aiService.getHistory(userId)

    return res.status(200).json(result)
  }

  @Delete('history')
  async clearHistory(@CurrentUser() userId: string, @Res() res: Response) {
    const result = await this.aiService.clearHistory(userId)

    return res.status(200).json(result)
  }
}