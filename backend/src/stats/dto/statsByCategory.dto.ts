import { IsIn, IsOptional } from 'class-validator'
import { StatsPeriodDto } from './statsPeriod.dto'

export class StatsByCategoryDto extends StatsPeriodDto {
    @IsOptional()
    @IsIn(['income', 'expense'], { message: 'Тип должен быть income или expense' })
    type?: 'income' | 'expense'
}