import { IsNotEmpty, IsString, MaxLength, IsEnum } from 'class-validator';
import { Transform } from 'class-transformer';
import { CategoryType } from 'src/generated/prisma/enums';

export class CreateCategoryDto {
  @IsNotEmpty({ message: 'Категории не должны быть пустыми' })
  @IsString({message: 'Значение должно быть строкой'})
  @MaxLength(30, {message: 'Максимум 30 символов'})
  @Transform(({ value }) =>
    typeof value === 'string' ? value.trim() : value,
  )
  name!: string;
  @IsEnum(CategoryType, {message: 'Неверный тип категории'})
  type!: CategoryType
}
