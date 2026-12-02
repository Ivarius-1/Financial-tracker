import {
  IsEmail,
  IsNotEmpty,
  IsString,
  MaxLength,
  MinLength,
} from 'class-validator';
import { Transform } from 'class-transformer';

export class RegisterDto {
  @IsNotEmpty({ message: 'Имя обязательно' })
  @IsString({ message: 'Значение должно быть строкой' })
  @MaxLength(50, { message: 'В имени максимум 50 символов' })
  name!: string;
  @IsNotEmpty({ message: 'Почта обязательна' })
  @IsEmail({}, { message: 'Некорректный формат почты' })
  @Transform(({ value }) =>
    typeof value === 'string' ? value.trim().toLowerCase() : value,
  )
  email!: string;
  @IsNotEmpty({ message: 'Пароль обязателен' })
  @IsString({ message: 'Значение должно быть строкой' })
  @MinLength(4, {
    message: 'Пароль должен состоять минимум из четырёх символов',
  })
  @MaxLength(36, { message: 'В пароле может быть максимум 36' })
  password!: string;
}
