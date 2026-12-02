import { IsNotEmpty, IsString, MaxLength } from 'class-validator';

export class AskGigaChatDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(1000)
  prompt!: string
}