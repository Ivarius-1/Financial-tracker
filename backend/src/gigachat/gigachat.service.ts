import {
  Injectable,
  ServiceUnavailableException,
  Logger,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import GigaChat from 'gigachat';
import { Agent } from 'node:https';
import { readFileSync } from 'node:fs';

export type AiMessege = {
  role: 'system' | 'user' | 'assistant'
  content: string
}

@Injectable()
export class GigaChatService {
  private readonly client: GigaChat;
  private readonly logger = new Logger(GigaChatService.name);

  get modelName(): string {
    return this.config.get<string>(
      'GIGACHAT_MODEL',
      'GigaChat-2',
    );
  }

  constructor(private readonly config: ConfigService) {
    const httpsAgent = new Agent({
      ca: readFileSync(
        this.config.getOrThrow<string>('GIGACHAT_CA_CERT'),
      ),
    });

    this.client = new GigaChat({
      credentials: this.config.getOrThrow<string>(
        'GIGACHAT_AUTH_KEY',
      ),
      scope: 'GIGACHAT_API_PERS',
      model: this.config.get<string>(
        'GIGACHAT_MODEL',
        'GigaChat-2',
      ),
      baseUrl: 'https://api.giga.chat/v1',
      httpsAgent,
    });
  }

  async genText(prompt: string, history: AiMessege[] =  []): Promise<string> {
    try {
      const response = await this.client.chat({
        messages: [
          ...history,
          { role: 'user', content: prompt },
        ],
      });

      return response.choices[0]?.message.content ?? '';
    } catch (error) {
      this.logger.error('GigaChat API Error', error);

      throw new ServiceUnavailableException(
        'Не удалось получить ответ от GigaChat',
      );
    }
  }
}
