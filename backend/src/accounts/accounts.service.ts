import { HttpException, HttpStatus, Injectable, Logger } from '@nestjs/common';
import { CreateAccountDto } from './dto/createAccount.dto';
import { PrismaService } from 'src/prisma/prisma.service';
import { Prisma } from 'src/generated/prisma/client';
import { Cron, CronExpression } from '@nestjs/schedule';
import { UpdateAccountDto } from './dto/updateAccount.dto';

@Injectable()
export class AccountsService {
    private readonly logger = new Logger(AccountsService.name)
    constructor(private readonly prisma: PrismaService) {}
    async createAccount(dto: CreateAccountDto, userId: string) {
        const account = await this.prisma.accounts.create({
            data: {
                name: dto.name,
                balance: dto.balance,
                type: dto.type,
                userId
            },
            select: {
                id: true,
                name: true,
                balance: true,
                type: true,
            }
        })

        return account
    }

    async getAccounts(userId: string) {
        const accounts = await this.prisma.accounts.findMany({
            where:{
                userId,
                archivedAt: null
            },
            orderBy: {
                name: 'asc',
            },
            select: {
                id: true,
                name: true,
                balance: true,
                type: true
            }
        })

        return accounts
    }

    async getAccount(id: string, userId: string) {
        const account = await this.prisma.accounts.findFirst({
            where: {
                id,
                userId,
                archivedAt: null
            },
            select: {
                id: true,
                name: true,
                balance: true,
                type: true
            }
        })

        if(!account){
            throw new HttpException('Счёт не найден', HttpStatus.NOT_FOUND)
        }

        return account
    }

    async archiveAccount(id: string, userId: string) {
        try {
            const account = await this.prisma.accounts.update({
                where: {
                    id,
                    userId,
                    archivedAt: null
                },
                data: {
                    archivedAt: new Date()
                },
                select: {
                    id: true,
                    name: true,
                    balance: true,
                    type: true,
                    archivedAt: true
                }
            })

            return account

        } catch (e) {
            if(e instanceof Prisma.PrismaClientKnownRequestError) {
                if(e.code === 'P2025') {
                    throw new HttpException('Счёт не найден', HttpStatus.NOT_FOUND)
                }
            }

            throw e
        }
    }

    async returnArchiveAccount(id: string, userId: string) {
        try {
            const account = await this.prisma.accounts.update({
                where: {
                    id,
                    userId,
                    archivedAt: {
                        not: null
                    }
                },
                data: {
                    archivedAt: null
                },
                select: {
                    id: true,
                    name: true,
                    balance: true,
                    type: true
                }
            })

            return account

        } catch (e) {
            if(e instanceof Prisma.PrismaClientKnownRequestError) {
                if(e.code === 'P2025') {
                    throw new HttpException('Счёт не найден', HttpStatus.NOT_FOUND)
                }
            }

            throw e
        }
    }

    @Cron(CronExpression.EVERY_DAY_AT_MIDNIGHT)
    async deleteArchivedAccount() {
        try{
            const thirtyDaysAgo = new Date()
            thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30)

            const result = await this.prisma.accounts.deleteMany({
                where: {
                    archivedAt: {
                        lt: thirtyDaysAgo
                    },
                    transactionFrom: { none: {}},
                    transactionTo: { none: {}},
                    recurring: { none: {}}
                }
            })

            this.logger.log(`Удалено архивных счетов: ${result.count}`)
        } catch (e) {
            const stack = e instanceof Error ? e.stack : String(e)
            this.logger.error('Ошибка удаления архивных счетов', stack)
        }
    }
    async getArchivedAccounts(userId: string){
        const accounts = await this.prisma.accounts.findMany({
            where: {
                userId,
                archivedAt: {
                    not: null
                }
            },
            select: {
                id: true,
                name: true,
                balance: true,
                type: true
            }
        })

        return accounts
    }

    async updateAccount(dto: UpdateAccountDto, id: string, userId: string) {
        try{
            const account = await this.prisma.accounts.update({
                where: {
                    id,
                    userId
                },
                data: {
                    name: dto.name,
                    type: dto.type
                },
                select: {
                    id: true,
                    name: true,
                    type: true
                }
            })

            return account
        } catch (e) {
            if(e instanceof Prisma.PrismaClientKnownRequestError) {
                if(e.code === 'P2025') {
                    throw new HttpException('Счёт не найден', HttpStatus.NOT_FOUND)
                }
            }

            throw e
        }
    }

    async findActiveAccount(id: string, userId: string) {
        const checkAccount = await this.prisma.accounts.findUnique({
            where: {
                id,
                userId,
                archivedAt: null
            }
        })
        if(!checkAccount) {
            throw new HttpException('Счёт не найден', HttpStatus.NOT_FOUND)
        }
    }
} 
