import { plainToInstance } from 'class-transformer'
import { validate } from 'class-validator'
import { CreateTransactionsDto } from './createTransactions.dto'

const UUID = '3f2b8c1e-9d4a-4c7e-8b1a-5e6f7a8b9c0d'

const base = {
    type: 'expense',
    amount: '150.50',
    accountId: UUID,
    categoryId: UUID,
}

async function check(payload: Record<string, unknown>) {
    const dto = plainToInstance(CreateTransactionsDto, payload)
    const errors = await validate(dto, { whitelist: true, forbidNonWhitelisted: true })
    return { dto, errors }
}

describe('CreateTransactionsDto', () => {
    it('принимает корректный расход', async () => {
        const { errors } = await check(base)
        expect(errors).toHaveLength(0)
    })

    it('подставляет сегодняшнюю дату, если дата не передана', async () => {
        const { dto } = await check(base)
        expect(dto.date).toBeInstanceOf(Date)
    })

    describe('сумма', () => {
        it.each(['150', '150.5', '0.001', '9999999999.999'])('принимает %s', async (amount) => {
            const { errors } = await check({ ...base, amount })
            expect(errors).toHaveLength(0)
        })

        it.each(['0', '-5', '1e3', '0x10', '10.1234', '12345678901', 'abc', '', ' 5 ', '15,5'])(
            'отклоняет "%s"',
            async (amount) => {
                const { errors } = await check({ ...base, amount })
                expect(errors.some((e) => e.property === 'amount')).toBe(true)
            },
        )

        it('отклоняет число без кавычек', async () => {
            const { errors } = await check({ ...base, amount: 150.5 })
            expect(errors.some((e) => e.property === 'amount')).toBe(true)
        })
    })

    it('отклоняет неизвестный тип операции', async () => {
        const { errors } = await check({ ...base, type: 'banana' })
        expect(errors.some((e) => e.property === 'type')).toBe(true)
    })

    it('отклоняет id счёта, который не UUID', async () => {
        const { errors } = await check({ ...base, accountId: '123' })
        expect(errors.some((e) => e.property === 'accountId')).toBe(true)
    })

    it('отклоняет слишком длинный комментарий', async () => {
        const { errors } = await check({ ...base, comment: 'a'.repeat(61) })
        expect(errors.some((e) => e.property === 'comment')).toBe(true)
    })

    it('обрезает пробелы в комментарии', async () => {
        const { dto, errors } = await check({ ...base, comment: '  обед  ' })
        expect(errors).toHaveLength(0)
        expect(dto.comment).toBe('обед')
    })

    it('отклоняет лишние поля (например, userId)', async () => {
        const { errors } = await check({ ...base, userId: UUID })
        expect(errors.some((e) => e.property === 'userId')).toBe(true)
    })
})