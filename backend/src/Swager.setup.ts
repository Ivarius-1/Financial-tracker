import { INestApplication } from '@nestjs/common'
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger'

export function setupSwagger(app: INestApplication) {
    const config = new DocumentBuilder()
        .setTitle('Finance API')
        .setDescription('REST API системы управления личными финансами')
        .setVersion('1.0')
        .addCookieAuth('accessToken')
        .build()

    const document = SwaggerModule.createDocument(app, config)

    SwaggerModule.setup('docs', app, document)
}