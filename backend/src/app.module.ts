import { MiddlewareConsumer, Module, NestModule, RequestMethod } from '@nestjs/common';
import { ScheduleModule } from '@nestjs/schedule'
import { AuthModule } from './auth/auth.module';
import { PrismaModule } from './prisma/prisma.module';
import { ConfigModule } from '@nestjs/config';
import { TokenModule } from './token/token.module';
import { RedisModule } from '@nestjs-modules/ioredis';
import { AuthMiddleware } from './auth/auth.middleware';
import { AccountsModule } from './accounts/accounts.module';
import { CategoriesModule } from './categories/categories.module';
import { TransactionsModule } from './transaction/transactions.module';
import { StatsModule } from './stats/stats.module';
import { JwtModule } from '@nestjs/jwt';
import { GigachatModule } from './gigachat/gigachat.module';
import { AiModule } from './ai/ai.module';

@Module({
  imports: [ConfigModule.forRoot({ isGlobal: true }) ,AuthModule, PrismaModule, TokenModule, JwtModule.register({}),    
    RedisModule.forRoot({
      type: 'single',
      url: process.env.REDIS_URL
    }),
    AccountsModule,
    ScheduleModule.forRoot(),
    CategoriesModule,
    TransactionsModule,
    StatsModule,
    GigachatModule,
    AiModule
  ],
  controllers: [],
  providers: [],
})
export class AppModule implements NestModule {
  configure(consumer: MiddlewareConsumer) {
    consumer.apply(AuthMiddleware).exclude(
      {path: 'auth/reg', method: RequestMethod.POST},
      {path: 'auth/login', method: RequestMethod.POST},
      {path: 'auth/logout', method: RequestMethod.POST},
      {path: 'token/refresh', method: RequestMethod.POST}
    ).forRoutes('*')
  }
}