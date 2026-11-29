import 'reflect-metadata';
import './environment';
import { Controller, Get, Module, ServiceUnavailableException } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { createDatabase } from './database';

const database = createDatabase();

@Controller('health')
class HealthController {
  @Get()
  async health() {
    try {
      await database.$queryRaw`SELECT 1`;
      return { status: 'ok', database: 'available' };
    } catch {
      throw new ServiceUnavailableException({ status: 'unavailable', database: 'unavailable' });
    }
  }
}

@Module({ controllers: [HealthController] })
class AppModule {}

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  app.setGlobalPrefix('api');
  app.enableShutdownHooks();
  app.getHttpAdapter().getInstance().disable('x-powered-by');
  await app.listen(3001, '127.0.0.1');
}

void bootstrap();
