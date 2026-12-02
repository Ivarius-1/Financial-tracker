import { HttpException, HttpStatus, Injectable, UnauthorizedException } from '@nestjs/common';
import { InjectRedis } from '@nestjs-modules/ioredis';
import {JwtService, JwtSignOptions} from '@nestjs/jwt'
import { randomUUID } from 'crypto';
import { ConfigService } from '@nestjs/config';
import Redis from 'ioredis';

interface Payload {
    id: string
    tokenId: string
}
interface Tokens {
    accessToken: string
    refreshToken: string
}

@Injectable()
export class TokenService {
    private readonly accessSecret: string
    private readonly refreshSecret: string
    private readonly accessTTL: number
    private readonly refreshTTL: number

    constructor(
        @InjectRedis() private readonly redis: Redis,
        private readonly config: ConfigService,
        private readonly jwt: JwtService,
    ){
        this.accessSecret = this.config.getOrThrow<string>('ACCESS_TOKEN')
        this.refreshSecret = this.config.getOrThrow<string>('REFRESH_TOKEN')
        this.accessTTL = Number(this.config.getOrThrow<number>('ACCESS_TTL'))
        this.refreshTTL = Number(this.config.getOrThrow<number>('REFRESH_TTL'))
        if(isNaN(this.accessTTL) || isNaN(this.refreshTTL)) {
            throw new HttpException('ошибка', HttpStatus.INTERNAL_SERVER_ERROR)
        }
    }

    async createTokens(userId: string): Promise<Tokens> {


        const accessToken = this.jwt.sign(
            {
            id: userId
            }, {
                secret: this.accessSecret,
                expiresIn: this.accessTTL
            }
        )

        const tokenId = randomUUID()

        const refreshToken = this.jwt.sign(
            {
               id: userId,
               tokenId 
            }, {
                secret: this.refreshSecret,
                expiresIn: this.refreshTTL
            }
        )

        await this.redis.set(
            `refresh:${userId}:${tokenId}`,
            new Date().toISOString(),
            'EX',
            this.refreshTTL
        )

        return {accessToken, refreshToken}
    }
    async deleteToken(id: string, tokenId: string) {
        return this.redis.unlink(`refresh:${id}:${tokenId}`);
    }

    private verifyRefresh(refreshToken: string): Payload {
        if (!refreshToken) {
        throw new UnauthorizedException('Токен не найден');
        }
        try {
        return this.jwt.verify<Payload>(refreshToken, { secret: this.refreshSecret });
        } catch {
        throw new UnauthorizedException('Недействительный токен');
        }
    }

    async updateTokens(refreshToken: string) {
        const { id, tokenId } = this.verifyRefresh(refreshToken);

        const deleted = await this.deleteToken(id, tokenId);
        if (deleted === 0) {
        throw new UnauthorizedException('Токен отозван или уже использован');
        }

        return this.createTokens(id);
    }

    async revokeToken(refreshToken: string) {
        const { id, tokenId } = this.verifyRefresh(refreshToken);
        await this.deleteToken(id, tokenId);
    }
}
