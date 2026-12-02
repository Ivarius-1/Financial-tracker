import { Controller, Post, Res, Body, Get, Query } from '@nestjs/common';
import { TransactionsService } from './transactions.service';
import type { Response } from 'express';
import { CreateTransactionsDto } from './dto/createTransactions.dto';
import { CurrentUser } from 'src/auth/user.decorator';
import { GetTransactionsDto } from './dto/getTransactions.dto';

@Controller('transactions')
export class TransactionsController {
  constructor(private readonly transactionsService: TransactionsService) {}

  @Post()
  async createTransactions(@Body() dto: CreateTransactionsDto, @CurrentUser() userId: string, @Res() res: Response) {

    const result = await this.transactionsService.createTransactions(dto, userId)

    return res.status(201).json(result)
  }

  @Get()
  async getTransactions(@Query() query: GetTransactionsDto, @CurrentUser() userId: string, @Res() res: Response) {

    const result = await this.transactionsService.getTransactions(query, userId)
  
    return res.status(200).json(result)
  }
}
