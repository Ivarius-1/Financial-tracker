import { BadRequestException } from '@nestjs/common'
import { Prisma } from 'src/generated/prisma/client'
import { PrismaService } from 'src/prisma/prisma.service'
import { StatsService } from './stats.service'

jest.mock('src/prisma/prisma.service', () => ({
    PrismaService: class PrismaService {},
}))

const dec = (value: string | number) => new Prisma.Decimal(value)
const USER = 'user-1'

function createService() {
    const prisma = {
        transaction: { groupBy: jest.fn(), findMany: jest.fn() },
        accounts: { aggregate: jest.fn() },
        categories: { findMany: jest.fn() },
    }
    const service = new StatsService(prisma as unknown as PrismaService)
    return { prisma, service }
}

describe('StatsService', () => {
    describe('getSummary', () => {
        it('считает доходы, расходы, разницу и общий баланс', async () => {
            const { prisma, service } = createService()
            prisma.transaction.groupBy.mockResolvedValue([
                { type: 'income', _sum: { amount: dec('50000') } },
                { type: 'expense', _sum: { amount: dec('3000.5') } },
            ])
            prisma.accounts.aggregate.mockResolvedValue({ _sum: { balance: dec('62000') } })

            const result = await service.getSummary({}, USER)

            expect(result.income).toBe('50000.00')
            expect(result.expense).toBe('3000.50')
            expect(result.net).toBe('46999.50')
            expect(result.totalBalance).toBe('62000.00')
        })

        it('возвращает нули, если операций нет', async () => {
            const { prisma, service } = createService()
            prisma.transaction.groupBy.mockResolvedValue([])
            prisma.accounts.aggregate.mockResolvedValue({ _sum: { balance: null } })

            const result = await service.getSummary({}, USER)

            expect(result.income).toBe('0.00')
            expect(result.expense).toBe('0.00')
            expect(result.net).toBe('0.00')
            expect(result.totalBalance).toBe('0.00')
        })

        it('фильтрует по пользователю и не учитывает переводы', async () => {
            const { prisma, service } = createService()
            prisma.transaction.groupBy.mockResolvedValue([])
            prisma.accounts.aggregate.mockResolvedValue({ _sum: { balance: null } })

            await service.getSummary({}, USER)

            const where = prisma.transaction.groupBy.mock.calls[0][0].where
            expect(where.userId).toBe(USER)
            expect(where.type).toEqual({ in: ['income', 'expense'] })
            expect(prisma.accounts.aggregate.mock.calls[0][0].where).toEqual({
                userId: USER,
                archivedAt: null,
            })
        })

        it('включает весь последний день периода', async () => {
            const { prisma, service } = createService()
            prisma.transaction.groupBy.mockResolvedValue([])
            prisma.accounts.aggregate.mockResolvedValue({ _sum: { balance: null } })

            await service.getSummary({ from: new Date('2026-11-01'), to: new Date('2026-11-20') }, USER)

            const { date } = prisma.transaction.groupBy.mock.calls[0][0].where
            expect(date.lte.toISOString()).toBe('2026-11-20T23:59:59.999Z')
        })

        it('отклоняет период, где начало позже конца', async () => {
            const { service } = createService()

            await expect(
                service.getSummary({ from: new Date('2026-12-01'), to: new Date('2026-11-01') }, USER),
            ).rejects.toBeInstanceOf(BadRequestException)
        })
    })

    describe('getByCategory', () => {
        it('считает сумму и долю по каждой категории', async () => {
            const { prisma, service } = createService()
            prisma.transaction.groupBy.mockResolvedValue([
                { categoryId: 'c1', _sum: { amount: dec('300') } },
                { categoryId: 'c2', _sum: { amount: dec('100') } },
            ])
            prisma.categories.findMany.mockResolvedValue([
                { id: 'c1', name: 'еда' },
                { id: 'c2', name: 'транспорт' },
            ])

            const result = await service.getByCategory({ type: 'expense' }, USER)

            expect(result.total).toBe('400.00')
            expect(result.items).toEqual([
                { categoryId: 'c1', name: 'еда', total: '300.00', percent: '75.0' },
                { categoryId: 'c2', name: 'транспорт', total: '100.00', percent: '25.0' },
            ])
        })

        it('по умолчанию считает расходы', async () => {
            const { prisma, service } = createService()
            prisma.transaction.groupBy.mockResolvedValue([])
            prisma.categories.findMany.mockResolvedValue([])

            const result = await service.getByCategory({}, USER)

            expect(result.type).toBe('expense')
            expect(prisma.transaction.groupBy.mock.calls[0][0].where.type).toBe('expense')
        })

        it('подписывает операции без категории', async () => {
            const { prisma, service } = createService()
            prisma.transaction.groupBy.mockResolvedValue([
                { categoryId: null, _sum: { amount: dec('50') } },
            ])
            prisma.categories.findMany.mockResolvedValue([])

            const result = await service.getByCategory({ type: 'expense' }, USER)

            expect(result.items[0].name).toBe('Без категории')
        })

        it('не ломается, если операций нет', async () => {
            const { prisma, service } = createService()
            prisma.transaction.groupBy.mockResolvedValue([])
            prisma.categories.findMany.mockResolvedValue([])

            const result = await service.getByCategory({ type: 'income' }, USER)

            expect(result.total).toBe('0.00')
            expect(result.items).toEqual([])
        })
    })

    describe('getDaily', () => {
        it('группирует доходы и расходы по дням', async () => {
            const { prisma, service } = createService()
            prisma.transaction.findMany.mockResolvedValue([
                { date: new Date('2026-11-01T09:00:00Z'), type: 'income', amount: dec('1000') },
                { date: new Date('2026-11-01T18:00:00Z'), type: 'expense', amount: dec('250.5') },
                { date: new Date('2026-11-01T19:00:00Z'), type: 'expense', amount: dec('100') },
                { date: new Date('2026-11-03T12:00:00Z'), type: 'expense', amount: dec('40') },
            ])

            const result = await service.getDaily({}, USER)

            expect(result.items).toEqual([
                { date: '2026-11-01', income: '1000.00', expense: '350.50' },
                { date: '2026-11-03', income: '0.00', expense: '40.00' },
            ])
        })
    })
})