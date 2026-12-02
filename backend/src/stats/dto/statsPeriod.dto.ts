import { Type } from 'class-transformer'
import { IsDate, IsOptional } from 'class-validator'

export class StatsPeriodDto {
    @IsOptional()
    @Type(() => Date)
    @IsDate({ message: 'Некорректная дата начала периода' })
    from?: Date

    @IsOptional()
    @Type(() => Date)
    @IsDate({ message: 'Некорректная дата конца периода' })
    to?: Date
}