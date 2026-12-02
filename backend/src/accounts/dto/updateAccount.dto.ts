import { Transform } from "class-transformer";
import { IsString, IsEnum, MaxLength, IsOptional, IsNotEmpty } from "class-validator";
import { AccountType } from "src/generated/prisma/enums";

export class UpdateAccountDto {
    @IsNotEmpty({message:'Значение не должно быть пустым'})
    @IsOptional()
    @IsString({message:'Значение должно быть строкой'})
    @MaxLength(25)
    @Transform(({value})=>
        typeof value === 'string' ? value.trim() : value
    )
    name!: string
    @IsOptional()
    @IsEnum(AccountType, {message: 'Неверный тип счёта'})
    type!: AccountType
}