import { HttpException, HttpStatus, Injectable, NestMiddleware } from '@nestjs/common';
import { Request, Response, NextFunction } from 'express';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';

@Injectable()
export class AuthMiddleware implements NestMiddleware {
  private readonly accessToken: string
  constructor(
    private readonly jwt: JwtService,
    private readonly config: ConfigService,
  ){
    this.accessToken = this.config.getOrThrow<string>('ACCESS_TOKEN')
  }
  use(req: Request, res: Response, next: NextFunction) {
    const token = req.cookies.accessToken

    if(!token) {
      throw new HttpException('Токен не найден', HttpStatus.UNAUTHORIZED)
    }
    try {
      const decoded = this.jwt.verify(token, {secret: this.accessToken}) as {id: string}

      req.user = decoded
    } catch (e) {
      throw new HttpException('Ошибка токена', HttpStatus.UNAUTHORIZED)
    }
    next();
  }
}
