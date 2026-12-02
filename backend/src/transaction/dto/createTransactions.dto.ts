import { IsEnum, IsNotEmpty, IsString, MaxLength, IsDate, IsUUID, IsOptional,ValidationOptions, ValidateBy } from "class-validator";
import { TransactionType } from "src/generated/prisma/enums";
import { Transform } from "class-transformer";

const STRICT_DECIMAL_REGEX = /^\d{1,10}(\.\d{1,3})?$/;

export function IsPositiveMaxStringNumber(max: number, validationOptions?: ValidationOptions) {
  return ValidateBy(
    {
      name: 'isPositiveMaxStringNumber',
      constraints: [max],
      validator: {
        validate: (value: any) => {
          if (typeof value !== 'string' || !STRICT_DECIMAL_REGEX.test(value)) {
            return false;
          }

          const num = Number(value);
          return num > 0 && num <= max;
        },
        defaultMessage: (args) =>
          `${args?.property} должно быть положительным числом (до 10 знаков до точки и до 3 после) и не больше чем ${args?.constraints?.[0]}`,
      },
    },
    validationOptions,
  );
}

export class CreateTransactionsDto {
    @IsEnum(TransactionType, {message: 'Неверный тип транзакции'})
    type!: TransactionType
    @IsPositiveMaxStringNumber(9999999999.999)
    amount!: string
    @IsUUID()
    accountId!: string
    @IsOptional()
    @IsUUID()
    transferAccountId?: string
    @IsOptional()
    @IsUUID()
    categoryId?: string
    @Transform(({ value }) => (value ? new Date(value) : new Date()))
    @IsDate({ message: 'Некорректный формат даты' })
    date: Date = new Date()
    @IsOptional()
    @IsNotEmpty({message:'Значение не должно быть пустым'})
    @IsString({message:'Значение должно быть строкой'})
    @MaxLength(60, {message:'Максимальная длинна 60'})
    @Transform(({value}) => 
        typeof value === 'string' ? value.trim() : value
    )
    comment?: string
}