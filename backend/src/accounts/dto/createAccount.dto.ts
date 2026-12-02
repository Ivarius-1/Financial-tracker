import { Transform } from "class-transformer";
import { IsString, IsDecimal, IsEnum, IsNotEmpty, Matches, ValidationOptions, ValidateBy, MaxLength } from "class-validator";
import { AccountType } from "src/generated/prisma/enums";

export function IsMaxStringNumber(max: number, validationOptions?: ValidationOptions) {
  return ValidateBy({
    name: 'isMaxNumber',
    constraints: [max],
    validator: {
    validate: (value: any) => typeof value === 'string' && parseFloat(value) <= max,
    defaultMessage: (args) => `${args?.property} не может быть больше чем ${args?.constraints?.[0]}`,
    },
  }, validationOptions)
}

export class CreateAccountDto {
    @IsNotEmpty({message:'Значение не должно быть пустым'})
    @IsString({message:'Значение должно быть строкой'})
    @MaxLength(25)
    @Transform(({value})=>
        typeof value === 'string' ? value.trim() : value
    )
    name!: string
    @IsDecimal({decimal_digits: '1,3'})
    @Matches(/^\d+(\.\d{1,3})?$/, {message:'Баланс не может быть отрицательным'})
    @IsMaxStringNumber(9999999999.999, {message: "Балланс не может привышать 9999999999.999"})
    balance!: string
    @IsEnum(AccountType, {message: 'Неверный тип счёта'})
    type!: AccountType
}