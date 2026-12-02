import { Controller, Post, Req, Res } from '@nestjs/common';
import { TokenService } from './token.service';
import type { Request, Response } from 'express';

@Controller('token')
export class TokenController {
  constructor(private readonly tokenService: TokenService) {}
    @Post('refresh')
    async refresh(@Req() req: Request, @Res() res: Response) {

      const {accessToken, refreshToken} = await this.tokenService.updateTokens(req.cookies.refreshToken)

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

      return res.json({success: true})
    }
}
