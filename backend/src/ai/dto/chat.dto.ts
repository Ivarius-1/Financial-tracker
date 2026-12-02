import { Transform } from 'class-transformer'
import { IsNotEmpty, IsString, MaxLength } from 'class-validator'

export class ChatDto {
    @IsString({ message: 'Сообщение должно быть строкой' })
    @IsNotEmpty({ message: 'Сообщение не должно быть пустым' })
    @MaxLength(1000, { message: 'Сообщение не может быть длиннее 1000 символов' })
    @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
    message!: string
}