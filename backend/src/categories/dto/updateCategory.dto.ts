import { IsNotEmpty, IsString, MaxLength } from 'class-validator';
import { Transform } from 'class-transformer';

export class UpdateCategoryDto {
  @IsNotEmpty({ message: 'Категории не должны быть пустыми' })
  @IsString({message: 'Значение должно быть строкой'})
  @MaxLength(30, {message: 'Максимум 30 символов'})
  @Transform(({ value }) =>
    typeof value === 'string' ? value.trim() : value,
  )
  name!: string;
}
