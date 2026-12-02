import { Module } from '@nestjs/common'
import { GigachatModule } from 'src/gigachat/gigachat.module'
import { PrismaModule } from 'src/prisma/prisma.module'
import { StatsModule } from 'src/stats/stats.module'
import { AiController } from './ai.controller'
import { AiService } from './ai.service'

@Module({
  imports: [PrismaModule, StatsModule, GigachatModule],
  controllers: [AiController],
  providers: [AiService],
})
export class AiModule {}