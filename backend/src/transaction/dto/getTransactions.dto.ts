import { Type } from 'class-transformer';
import {
    IsDate,
    IsEnum,
    IsInt,
    IsOptional,
    IsUUID,
    Max,
    Min,
} from 'class-validator';
import { TransactionType } from 'src/generated/prisma/enums';

export class GetTransactionsDto {
    @IsOptional()
    @Type(() => Date)
    @IsDate({ message: 'Некорректная дата начала периода' })
    from?: Date
    @IsOptional()
    @Type(() => Date)
    @IsDate({ message: 'Некорректная дата конца периода' })
    to?: Date
    @IsOptional()
    @IsUUID(undefined, { message: 'Неверный формат id счёта' })
    accountId?: string
    @IsOptional()
    @IsUUID(undefined, { message: 'Неверный формат id категории' })
    categoryId?: string
    @IsOptional()
    @IsEnum(TransactionType, { message: 'Неверный тип операции' })
    type?: TransactionType
    @Type(() => Number)
    @IsInt({ message: 'limit должен быть целым числом' })
    @Min(1, { message: 'limit не может быть меньше 1' })
    @Max(100, { message: 'limit не может быть больше 100' })
    limit: number = 20
    @Type(() => Number)
    @IsInt({ message: 'offset должен быть целым числом' })
    @Min(0, { message: 'offset не может быть отрицательным' })
    offset: number = 0
}