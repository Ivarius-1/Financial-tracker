import { Controller, Post, Res, Body, Get, Param, ParseUUIDPipe, Patch } from '@nestjs/common';
import { AccountsService } from './accounts.service';
import { CurrentUser } from 'src/auth/user.decorator';
import type { Response } from 'express';
import { CreateAccountDto } from './dto/createAccount.dto';
import { UpdateAccountDto } from './dto/updateAccount.dto';

@Controller('accounts')
export class AccountsController {
  constructor(private readonly accountsService: AccountsService) {}

  @Post()
  async createAccount(@Body() dto: CreateAccountDto, @CurrentUser() userId: string, @Res() res: Response) {

    const result = await this.accountsService.createAccount(dto, userId)

    return res.status(201).json(result)
  }

  @Get()
  async getAccounts(@CurrentUser() userId: string, @Res() res: Response) {

    const result = await this.accountsService.getAccounts(userId)

    return res.status(200).json(result)
  }

  @Get('archived')
  async getArchivedAccounts(@CurrentUser() userId: string, @Res() res: Response){

    const result = await this.accountsService.getArchivedAccounts(userId)

    return res.status(200).json(result)
  }

  @Get(':accountId')
  async getAccount(@Param('accountId', ParseUUIDPipe) accountId: string, @CurrentUser() userId: string, @Res() res: Response) {
    
    const result = await this.accountsService.getAccount(accountId, userId)

    return res.status(200).json(result)
  }

  @Patch('archive/:accountId')
  async archiveAccount(@Param('accountId', ParseUUIDPipe) accountId: string, @CurrentUser() userId: string, @Res() res: Response) {

    const result = await this.accountsService.archiveAccount(accountId, userId)

    return res.status(200).json(result)
  }

  @Patch('return/:accountId')
  async returnArchiveAccount(@Param('accountId', ParseUUIDPipe) accountId: string, @CurrentUser() userId: string, @Res() res: Response) {

    const result = await this.accountsService.returnArchiveAccount(accountId, userId)

    return res.status(200).json(result)
  }

  @Patch('update/:accountId')
  async updateAccounts(@Param('accountId', ParseUUIDPipe) accountId: string, @Body() dto: UpdateAccountDto, @CurrentUser() userId: string, @Res() res: Response) {

    const result = await this.accountsService.updateAccount(dto, accountId, userId)

    return res.status(200).json(result)
  }
}
