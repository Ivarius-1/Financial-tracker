import { createParamDecorator, ExecutionContext, HttpException, HttpStatus } from "@nestjs/common";
import { Request } from "express";

export const CurrentUser = createParamDecorator(
    (data: unknown, ctx: ExecutionContext) => {
        const request = ctx.switchToHttp().getRequest<Request>()

        if(!request.user) {
            throw new HttpException('Пользователь не авторизирован', HttpStatus.UNAUTHORIZED)
        }

        const {id: userId} = request.user

        if(!userId) {
            throw new HttpException('Идентификатор пользователя отсутствует', HttpStatus.UNAUTHORIZED)
        }

        return userId
    }
)