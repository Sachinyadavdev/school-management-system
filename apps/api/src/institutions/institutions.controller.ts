import {
  Body, Controller, Get, Header, Headers, HttpCode, HttpException, Inject, Post,
  ServiceUnavailableException,
} from '@nestjs/common';
import { InstitutionsService } from './institutions.service';

@Controller('institutions')
export class InstitutionsController {
  constructor(@Inject(InstitutionsService) private readonly institutions: InstitutionsService) {}

  private async safe<T>(operation: () => Promise<T>) {
    try { return await operation(); } catch (error: unknown) {
      if (error instanceof HttpException) throw error;
      throw new ServiceUnavailableException('Institutions are temporarily unavailable.');
    }
  }

  @Get('context')
  @Header('Cache-Control', 'no-store')
  context(@Headers('authorization') authorization?: string) {
    return this.safe(() => this.institutions.context(authorization));
  }

  @Post('active')
  @HttpCode(200)
  @Header('Cache-Control', 'no-store')
  select(@Body() body: unknown, @Headers('authorization') authorization?: string) {
    return this.safe(() => this.institutions.select(body, authorization));
  }
}
