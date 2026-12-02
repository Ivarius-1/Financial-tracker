import { HttpException, HttpStatus, Injectable } from '@nestjs/common';
import { PrismaService } from 'src/prisma/prisma.service';
import { CreateTransactionsDto } from './dto/createTransactions.dto';
import { AccountsService } from 'src/accounts/accounts.service';
import { GetTransactionsDto } from './dto/getTransactions.dto';
import { Prisma } from 'src/generated/prisma/client';
import { BadRequestException } from '@nestjs/common';

@Injectable()
export class TransactionsService {
    constructor(
        private readonly prisma: PrismaService,
        private readonly accounts: AccountsService
    ){}

    async createTransactions(dto: CreateTransactionsDto, userId: string ) {

        await this.accounts.findActiveAccount(dto.accountId, userId)

        if(dto.type !== 'transfer') {
            if(dto.transferAccountId) {
                throw new HttpException('Для дохода и расхода нельзя использовать второй счёт', HttpStatus.BAD_REQUEST)
            }

            if(!dto.categoryId) {
              throw new HttpException('Для дохода и расхода нужна категория', HttpStatus.BAD_REQUEST)  
            }

            const checkCategories = await this.prisma.categories.findUnique({
                where: {
                    id: dto.categoryId,
                    userId,
                    type: dto.type
                }
            })

            if(!checkCategories) {
                throw new HttpException('Категория не найдена или не подходит по типу', HttpStatus.NOT_FOUND)
            }

            const result = await this.prisma.$transaction(async (tx) => {

                const transaction = await tx.transaction.create({
                    data: {
                        date: dto.date,
                        amount: dto.amount,
                        type: dto.type,                            
                        accountId: dto.accountId,
                        categoryId: dto.categoryId,
                        comment: dto.comment,
                        userId
                    },
                    select: {
                        id: true,
                        type: true,
                        amount: true,
                        accountId: true,
                        transferAccountId: true,
                        categoryId: true,
                        date: true,
                        comment: true
                    }
                })

                if(dto.type === 'income') {
                    await tx.accounts.update({
                        where: {
                            id: dto.accountId,
                            userId
                        },
                        data: {
                            balance: {
                                increment: dto.amount
                            }
                        }
                    })
                } else {
                    const expose = await tx.accounts.update({
                        where: {
                            id: dto.accountId,
                            userId
                        },
                        data: {
                            balance: {
                                decrement: dto.amount
                            }
                        }
                    })
                    if(expose.balance.isNegative()){
                        throw new HttpException('Счёт не может быть в минусе', HttpStatus.BAD_REQUEST)
                    }

                }
                return transaction
            })

            return result

        } else {
            if(!dto.transferAccountId) {
                throw new HttpException('У перевода должен быть второй счёт', HttpStatus.BAD_REQUEST)
            }
            if(dto.accountId === dto.transferAccountId) {
                throw new HttpException('Входящий и исходящий счёта одинаковые', HttpStatus.BAD_REQUEST)
            }
            if(dto.categoryId){
                throw new HttpException('У перевода не может быть категории', HttpStatus.BAD_REQUEST)
            }

            await this.accounts.findActiveAccount(dto.transferAccountId, userId)

            const result = await this.prisma.$transaction(async (tx) => {
                const transaction = await tx.transaction.create({
                    data: {
                        date: dto.date,
                        amount: dto.amount,
                        type: dto.type,                            
                        accountId: dto.accountId,
                        transferAccountId: dto.transferAccountId,
                        comment: dto.comment,
                        userId
                    },
                    select: {
                        id: true,
                        type: true,
                        amount: true,
                        accountId: true,
                        transferAccountId: true,
                        categoryId: true,
                        date: true,
                        comment: true
                    }
                })

                const sender = await tx.accounts.update({
                    where: {
                        id: dto.accountId,
                        userId
                    },
                    data: {
                        balance: {
                            decrement: dto.amount
                        }
                    }
                })

                if(sender.balance.isNegative()) {
                    throw new HttpException('Недостаточно средств', HttpStatus.BAD_REQUEST)
                }

                await tx.accounts.update({
                    where: {
                        id: dto.transferAccountId,
                        userId
                    },
                    data: {
                        balance: {
                            increment: dto.amount
                        }
                    }
                })
                return transaction
            })

            return result
         }    
    }

    async getTransactions(dto: GetTransactionsDto, userId: string) {
        if (dto.from && dto.to && dto.from > dto.to) {
            throw new BadRequestException('Дата начала не может быть позже даты конца')
        }
 
        let to: Date | undefined = undefined
        if (dto.to) {
            to = new Date(dto.to)
            to.setUTCHours(23, 59, 59, 999)
        }
 
        const where: Prisma.TransactionWhereInput = {
            userId,
            type: dto.type,
            categoryId: dto.categoryId,
            date: { gte: dto.from, lte: to },
            ...(dto.accountId
                ? {
                      OR: [
                          { accountId: dto.accountId },
                          { transferAccountId: dto.accountId },
                      ],
                  }
                : {}),
        }
 
        const [items, total] = await this.prisma.$transaction([
            this.prisma.transaction.findMany({
                where,
                orderBy: [{ date: 'desc' }, { id: 'desc' }],
                take: dto.limit,
                skip: dto.offset,
                select: {
                    id: true,
                    type: true,
                    amount: true,
                    date: true,
                    comment: true,
                    account: { select: { id: true, name: true } },
                    transferAccount: { select: { id: true, name: true } },
                    category: { select: { id: true, name: true } },
                },
            }),
            this.prisma.transaction.count({ where }),
        ])
 
        return { items, total, limit: dto.limit, offset: dto.offset }
    }
}
