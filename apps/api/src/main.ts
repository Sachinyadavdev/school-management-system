import 'reflect-metadata';
import './environment';
import { Controller, Get, Module, ServiceUnavailableException } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { createDatabase } from './database';
import { AuthController } from './auth/auth.controller';
import { AuthService } from './auth/auth.service';
import { InstitutionsController } from './institutions/institutions.controller';
import { InstitutionsService } from './institutions/institutions.service';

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

@Module({
  controllers: [HealthController, AuthController, InstitutionsController],
  providers: [
    { provide: AuthService, useFactory: () => new AuthService(database) },
    { provide: InstitutionsService, inject: [AuthService], useFactory: (auth: AuthService) => new InstitutionsService(database, auth) },
  ],
})
class AppModule {}

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  app.setGlobalPrefix('api');
  app.enableShutdownHooks();
  app.getHttpAdapter().getInstance().disable('x-powered-by');
  await app.listen(3001, '127.0.0.1');
}

void bootstrap();
