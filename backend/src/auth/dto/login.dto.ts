import { IsEmail, IsNotEmpty, IsString, MaxLength } from 'class-validator';
import { Transform } from 'class-transformer';

export class LoginDto {
  @IsNotEmpty({ message: 'Email не должен быть пустым' })
  @IsEmail({}, { message: 'Некорректный формат почты' })
  @Transform(({ value }) =>
    typeof value === 'string' ? value.trim().toLowerCase() : value,
  )
  email!: string;
  @IsNotEmpty({ message: 'Пароль не должен быть пустым' })
  @IsString({ message: 'Значение должно быть строкой' })
  @MaxLength(36, { message: 'Максимум 36 символов' })
  password!: string;
}
