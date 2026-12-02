import { BadRequestException, Injectable } from '@nestjs/common'
import { Prisma } from 'src/generated/prisma/client'
import { PrismaService } from 'src/prisma/prisma.service'
import { StatsByCategoryDto } from './dto/statsByCategory.dto'
import { StatsPeriodDto } from './dto/statsPeriod.dto'

const zero = () => new Prisma.Decimal(0)
const money = (value: Prisma.Decimal | null | undefined) => (value ?? zero()).toFixed(2)

@Injectable()
export class StatsService {
    constructor(
        private readonly prisma: PrismaService
    ) {}

    private resolvePeriod(dto: StatsPeriodDto) {
        const now = new Date()
        const from = dto.from ?? new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1))
        const to = new Date(dto.to ?? now)
        to.setUTCHours(23, 59, 59, 999)

        if (from > to) {
            throw new BadRequestException('Дата начала не может быть позже даты конца')
        }

        return { from, to }
    }

    async getSummary(dto: StatsPeriodDto, userId: string) {
        const { from, to } = this.resolvePeriod(dto)

        const [totals, balance] = await Promise.all([
            this.prisma.transaction.groupBy({
                by: ['type'],
                where: {
                    userId,
                    type: { in: ['income', 'expense'] },
                    date: { gte: from, lte: to },
                },
                _sum: { amount: true },
            }),
            this.prisma.accounts.aggregate({
                where: { userId, archivedAt: null },
                _sum: { balance: true },
            }),
        ])

        const sumOf = (type: 'income' | 'expense') =>
            totals.find((row) => row.type === type)?._sum.amount ?? zero()

        const income = sumOf('income')
        const expense = sumOf('expense')

        return {
            period: { from, to },
            income: money(income),
            expense: money(expense),
            net: money(income.minus(expense)),
            totalBalance: money(balance._sum.balance),
        }
    }

    async getByCategory(dto: StatsByCategoryDto, userId: string) {
        const { from, to } = this.resolvePeriod(dto)
        const type = dto.type ?? 'expense'

        const groups = await this.prisma.transaction.groupBy({
            by: ['categoryId'],
            where: {
                userId,
                type,
                date: { gte: from, lte: to },
            },
            _sum: { amount: true },
            orderBy: { _sum: { amount: 'desc' } },
        })

        const ids = groups
            .map((group) => group.categoryId)
            .filter((id): id is string => id !== null)

        const categories = await this.prisma.categories.findMany({
            where: { userId, id: { in: ids } },
            select: { id: true, name: true },
        })
        const names = new Map(categories.map((category) => [category.id, category.name]))

        const total = groups.reduce((acc, group) => acc.plus(group._sum.amount ?? 0), zero())

        const items = groups.map((group) => {
            const amount = group._sum.amount ?? zero()
            return {
                categoryId: group.categoryId,
                name: (group.categoryId && names.get(group.categoryId)) || 'Без категории',
                total: money(amount),
                percent: total.isZero() ? '0.0' : amount.div(total).times(100).toFixed(1),
            }
        })

        return { period: { from, to }, type, total: money(total), items }
    }

    async getDaily(dto: StatsPeriodDto, userId: string) {
        const { from, to } = this.resolvePeriod(dto)

        const rows = await this.prisma.transaction.findMany({
            where: {
                userId,
                type: { in: ['income', 'expense'] },
                date: { gte: from, lte: to },
            },
            select: { date: true, type: true, amount: true },
            orderBy: { date: 'asc' },
        })

        const days = new Map<string, { income: Prisma.Decimal; expense: Prisma.Decimal }>()

        for (const row of rows) {
            const key = row.date.toISOString().slice(0, 10)
            const day = days.get(key) ?? { income: zero(), expense: zero() }

            if (row.type === 'income') {
                day.income = day.income.plus(row.amount)
            } else {
                day.expense = day.expense.plus(row.amount)
            }

            days.set(key, day)
        }

        const items = [...days].map(([date, value]) => ({
            date,
            income: money(value.income),
            expense: money(value.expense),
        }))

        return { period: { from, to }, items }
    }
}