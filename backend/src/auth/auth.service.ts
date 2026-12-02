import { HttpException, HttpStatus, Injectable } from '@nestjs/common';
import { LoginDto } from './dto/login.dto';
import { RegisterDto } from './dto/register.dto';
import { PrismaService } from 'src/prisma/prisma.service';
import { JwtService, JwtSignOptions } from '@nestjs/jwt';
import { TokenService } from 'src/token/token.service';
import { Prisma } from 'src/generated/prisma/client';
import { ConfigService } from '@nestjs/config';
import * as bcrypt from 'bcrypt'
import { CategoriesService } from 'src/categories/categories.service';

@Injectable()
export class AuthService {
  private readonly refreshToken: string
  constructor(
    private readonly prisma: PrismaService,
    private readonly jwt: JwtService,
    private readonly token: TokenService,
    private readonly config: ConfigService,
    private readonly category: CategoriesService
  ){
    this.refreshToken = this.config.getOrThrow<string>('REFRESH_TOKEN')
  }

  async reg(dto: RegisterDto) {
    try {
    const hashedPassword = await bcrypt.hash(dto.password, 10)

    const user = await this.prisma.users.findUnique({
      where: {
        email: dto.email
      }
    })

    if(user) {
      throw new HttpException('Пользователь с таким email уже есть', HttpStatus.CONFLICT)
    }

    const result = await this.prisma.users.create({
      data: {
        name: dto.name,
        password: hashedPassword,
        email: dto.email
      },
      select: {
        id: true
      }
    })

    await this.category.createSystemCategories(result.id)
  } catch (e) {
    if (e instanceof Prisma.PrismaClientKnownRequestError){
      if(e.code === 'P2002') {
        throw new HttpException('Конфликт!', HttpStatus.CONFLICT)
      }
    }
  }
  }

  async auth(dto: LoginDto) {
    const user = await this.prisma.users.findUnique({
      where: {
        email: dto.email
      }
    })
    if(!user) {
      throw new HttpException('Неверный email или пароль', HttpStatus.UNAUTHORIZED)
    }

    const comparePassword = await bcrypt.compare(dto.password, user.password)
    
    if(!comparePassword) {
      throw new HttpException('Неверный email или пароль', HttpStatus.UNAUTHORIZED)
    }

    const { accessToken, refreshToken } = await this.token.createTokens(user.id)

    return {accessToken, refreshToken}
  }

  async logout(refreshToken: string) {
    await this.token.revokeToken(refreshToken)
  }
}
