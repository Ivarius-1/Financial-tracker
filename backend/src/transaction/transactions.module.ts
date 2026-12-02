import { Module } from '@nestjs/common';
import { TransactionsService } from './transactions.service';
import { TransactionsController } from './transaction.controller';
import { PrismaModule } from 'src/prisma/prisma.module';
import { AccountsModule } from 'src/accounts/accounts.module';

@Module({
  imports: [PrismaModule, AccountsModule],
  controllers: [TransactionsController],
  providers: [TransactionsService],
})
export class TransactionsModule {}
