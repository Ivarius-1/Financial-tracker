import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Delete,
  Res,
  Req
} from '@nestjs/common';
import { AuthService } from './auth.service';
import { LoginDto } from './dto/login.dto';
import { RegisterDto } from './dto/register.dto';
import type { Response, Request } from 'express';

@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Post('reg')
  async registration(@Body() dto: RegisterDto, @Res() res: Response) {
    await this.authService.reg(dto);
    return res.status(201).json({success: true})
  }

  @Post('login')
  async authorization(@Body() dto: LoginDto, @Res() res: Response) {
    const {accessToken, refreshToken} = await this.authService.auth(dto)

    res.cookie('accessToken', accessToken, {
      httpOnly: true,
      secure: false,
      sameSite: 'strict',
      maxAge: 15 * 60 * 1000
    })

    res.cookie('refreshToken', refreshToken, {
      httpOnly: true,
      secure: false,
      sameSite: 'strict',
      maxAge: 30 * 24 * 60 * 60 * 1000
    })

    return res.status(200).json({success:true})
  }

  @Post('logout')
  async logout(@Res() res: Response, @Req() req: Request) {
    const refreshToken = req.cookies.refreshToken

    await this.authService.logout(refreshToken)

    res.clearCookie('accessToken')
    res.clearCookie('refreshToken')
    res.status(200).json({success: true})
  }
}
