import { BadGatewayException, HttpException } from '@nestjs/common'
import { GigaChatService } from 'src/gigachat/gigachat.service'
import { PrismaService } from 'src/prisma/prisma.service'
import { StatsService } from 'src/stats/stats.service'
import { AiService } from './ai.service'

jest.mock('@nestjs-modules/ioredis', () => ({ InjectRedis: () => () => undefined }))
jest.mock('src/prisma/prisma.service', () => ({ PrismaService: class PrismaService {} }))
jest.mock('src/gigachat/gigachat.service', () => ({ GigaChatService: class GigaChatService {} }))

const USER = 'user-1'
const NOW = new Date('2026-11-23T10:00:00Z')

const summary = (income: string, expense: string, from: string, to: string) => ({
    period: { from: new Date(from), to: new Date(to) },
    income,
    expense,
    net: '0.00',
    totalBalance: '30500.20',
})

function createService() {
    const stats = { getSummary: jest.fn(), getByCategory: jest.fn() }
    const gigachat = { genText: jest.fn(), modelName: 'test-model' }
    const prisma = { aiMessage: { findMany: jest.fn(), createMany: jest.fn(), deleteMany: jest.fn() } }
    const redis = { get: jest.fn(), set: jest.fn(), incr: jest.fn(), expire: jest.fn() }
    const service = new AiService(
        stats as unknown as StatsService,
        gigachat as unknown as GigaChatService,
        prisma as unknown as PrismaService,
        redis as any,
    )
    jest.spyOn(service as any, 'now').mockReturnValue(NOW)
    return { service, stats, gigachat, prisma, redis }
}

function mockMonth(stats: ReturnType<typeof createService>['stats']) {
    stats.getSummary
        .mockResolvedValueOnce(summary('12000.20', '16500.00', '2026-11-01T00:00:00Z', '2026-11-23T23:59:59.999Z'))
        .mockResolvedValueOnce(summary('50000.00', '11000.00', '2026-10-09T00:00:00Z', '2026-10-31T23:59:59.999Z'))
    stats.getByCategory.mockResolvedValue({
        items: [
            { categoryId: 'c1', name: 'Жильё', total: '15000.00', percent: '90.9' },
            { categoryId: 'c2', name: 'Еда', total: '1500.00', percent: '9.1' },
        ],
    })
}

describe('AiService', () => {
    describe('buildFacts', () => {
        it('считает сравнение с прошлым периодом и прогноз на месяц', async () => {
            const { service, stats } = createService()
            mockMonth(stats)

            const facts = await service.buildFacts({}, USER)

            expect(facts.period).toEqual({ from: '2026-11-01', to: '2026-11-23', days: 23 })
            expect(facts.previousPeriod.expenseChangePercent).toBe('50.0')
            expect(facts.forecast).toEqual({
                expensesPerDay: '717.39',
                projectedMonthExpense: '21521.74',
                expectedBalanceAtMonthEnd: '25478.46',
            })
            expect(facts.topExpenseCategories[0]).toEqual({ name: 'Жильё', total: '15000.00', percent: '90.9' })
        })

        it('берёт для сравнения период той же длины, который заканчивается перед текущим', async () => {
            const { service, stats } = createService()
            mockMonth(stats)

            await service.buildFacts({}, USER)

            const previous = stats.getSummary.mock.calls[1][0]
            expect(previous.from.toISOString().slice(0, 10)).toBe('2026-10-09')
            expect(previous.to.toISOString().slice(0, 10)).toBe('2026-10-31')
        })

        it('не строит прогноз, если выбран не текущий месяц', async () => {
            const { service, stats } = createService()
            stats.getSummary
                .mockResolvedValueOnce(summary('1000.00', '500.00', '2026-10-01T00:00:00Z', '2026-10-31T23:59:59.999Z'))
                .mockResolvedValueOnce(summary('0.00', '0.00', '2026-09-01T00:00:00Z', '2026-09-30T23:59:59.999Z'))
            stats.getByCategory.mockResolvedValue({ items: [] })

            const facts = await service.buildFacts({}, USER)

            expect(facts.forecast).toBeNull()
            expect(facts.previousPeriod.expenseChangePercent).toBeNull()
        })
    })

    describe('getDigest', () => {
        it('не обращается к AI, если за период нет операций', async () => {
            const { service, stats, gigachat, redis } = createService()
            stats.getSummary
                .mockResolvedValueOnce(summary('0.00', '0.00', '2026-11-01T00:00:00Z', '2026-11-23T23:59:59.999Z'))
                .mockResolvedValueOnce(summary('0.00', '0.00', '2026-10-09T00:00:00Z', '2026-10-31T23:59:59.999Z'))
            stats.getByCategory.mockResolvedValue({ items: [] })

            const result = await service.getDigest({}, USER)

            expect(result.digest).toContain('операций нет')
            expect(gigachat.genText).not.toHaveBeenCalled()
            expect(redis.get).not.toHaveBeenCalled()
        })

        it('возвращает сохранённый разбор и не тратит лимит AI', async () => {
            const { service, stats, gigachat, redis } = createService()
            mockMonth(stats)
            redis.get.mockResolvedValue('Готовый разбор')

            const result = await service.getDigest({}, USER)

            expect(result).toMatchObject({ digest: 'Готовый разбор', cached: true })
            expect(gigachat.genText).not.toHaveBeenCalled()
            expect(redis.incr).not.toHaveBeenCalled()
        })

        it('запрашивает AI, сохраняет ответ на час и передаёт в запрос только цифры', async () => {
            const { service, stats, gigachat, redis } = createService()
            mockMonth(stats)
            redis.get.mockResolvedValue(null)
            redis.incr.mockResolvedValue(1)
            gigachat.genText.mockResolvedValue('Новый разбор')

            const result = await service.getDigest({}, USER)

            expect(result).toMatchObject({ digest: 'Новый разбор', cached: false, model: 'test-model' })
            const [prompt, history] = gigachat.genText.mock.calls[0]
            expect(prompt).toContain('Жильё')
            expect(prompt).toContain('16500.00')
            expect(prompt).not.toContain(USER)
            expect(history[0].role).toBe('system')
            expect(redis.expire).toHaveBeenCalledWith(`ai:rate:${USER}`, 60)
            expect(redis.set).toHaveBeenCalledWith(expect.stringMatching(/^ai:digest:user-1:/), 'Новый разбор', 'EX', 3600)
        })

        it('отклоняет запрос сверх лимита за минуту и не ходит в AI', async () => {
            const { service, stats, gigachat, redis } = createService()
            mockMonth(stats)
            redis.get.mockResolvedValue(null)
            redis.incr.mockResolvedValue(11)

            const error = await service.getDigest({}, USER).catch((e) => e)

            expect(error).toBeInstanceOf(HttpException)
            expect(error.getStatus()).toBe(429)
            expect(gigachat.genText).not.toHaveBeenCalled()
        })
    })

    describe('chat', () => {
        const stored = [
            { id: '2', role: 'assistant', content: 'Больше всего на жильё', createdAt: new Date('2026-11-22T10:00:01Z') },
            { id: '1', role: 'user', content: 'На что трачу больше всего?', createdAt: new Date('2026-11-22T10:00:00Z') },
        ]

        function prepare() {
            const ctx = createService()
            mockMonth(ctx.stats)
            ctx.redis.incr.mockResolvedValue(1)
            ctx.prisma.aiMessage.findMany.mockResolvedValue(stored)
            ctx.gigachat.genText.mockResolvedValue('  Ответ помощника  ')
            return ctx
        }

        it('передаёт модели цифры и историю диалога от старых сообщений к новым', async () => {
            const { service, gigachat } = prepare()

            const result = await service.chat('А как сократить?', USER)

            expect(result).toEqual({ answer: 'Ответ помощника' })
            const [prompt, history] = gigachat.genText.mock.calls[0]
            expect(prompt).toBe('А как сократить?')
            expect(history.map((m: any) => m.role)).toEqual(['system', 'user', 'assistant'])
            expect(history[0].content).toContain('Жильё')
            expect(history[1].content).toBe('На что трачу больше всего?')
            expect(history[2].content).toBe('Больше всего на жильё')
        })

        it('берёт только последние сообщения своего пользователя', async () => {
            const { service, prisma } = prepare()

            await service.chat('Привет', USER)

            expect(prisma.aiMessage.findMany).toHaveBeenCalledWith(
                expect.objectContaining({ where: { userId: USER }, take: 20, orderBy: { createdAt: 'desc' } }),
            )
        })

        it('сохраняет вопрос и ответ по порядку после успешного ответа', async () => {
            const { service, prisma } = prepare()

            await service.chat('А как сократить?', USER)

            const data = prisma.aiMessage.createMany.mock.calls[0][0].data
            expect(data.map((m: any) => [m.role, m.content])).toEqual([
                ['user', 'А как сократить?'],
                ['assistant', 'Ответ помощника'],
            ])
            expect(data.every((m: any) => m.userId === USER)).toBe(true)
            expect(data[1].createdAt.getTime()).toBeGreaterThan(data[0].createdAt.getTime())
        })

        it('не сохраняет сообщения, если AI не ответил', async () => {
            const { service, gigachat, prisma } = prepare()
            gigachat.genText.mockRejectedValue(new Error('GigaChat недоступен'))

            await expect(service.chat('Привет', USER)).rejects.toThrow()

            expect(prisma.aiMessage.createMany).not.toHaveBeenCalled()
        })

        it('считает пустой ответ ошибкой и ничего не сохраняет', async () => {
            const { service, gigachat, prisma } = prepare()
            gigachat.genText.mockResolvedValue('   ')

            await expect(service.chat('Привет', USER)).rejects.toBeInstanceOf(BadGatewayException)

            expect(prisma.aiMessage.createMany).not.toHaveBeenCalled()
        })

        it('отклоняет сообщение сверх лимита за минуту', async () => {
            const { service, redis, gigachat } = prepare()
            redis.incr.mockResolvedValue(11)

            const error = await service.chat('Привет', USER).catch((e) => e)

            expect(error.getStatus()).toBe(429)
            expect(gigachat.genText).not.toHaveBeenCalled()
        })
    })

    describe('история', () => {
        it('отдаёт историю от старых сообщений к новым', async () => {
            const { service, prisma } = createService()
            prisma.aiMessage.findMany.mockResolvedValue([
                { id: '2', role: 'assistant', content: 'b', createdAt: new Date('2026-11-22T10:00:01Z') },
                { id: '1', role: 'user', content: 'a', createdAt: new Date('2026-11-22T10:00:00Z') },
            ])

            const history = await service.getHistory(USER)

            expect(history.map((m) => m.content)).toEqual(['a', 'b'])
        })

        it('очищает историю только своего пользователя', async () => {
            const { service, prisma } = createService()
            prisma.aiMessage.deleteMany.mockResolvedValue({ count: 4 })

            const result = await service.clearHistory(USER)

            expect(result).toEqual({ deleted: 4 })
            expect(prisma.aiMessage.deleteMany).toHaveBeenCalledWith({ where: { userId: USER } })
        })
    })
})