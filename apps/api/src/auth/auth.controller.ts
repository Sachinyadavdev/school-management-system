import {
  Body, Controller, Get, Header, Headers, HttpCode, HttpException, Inject, Ip,
  Post, ServiceUnavailableException,
} from '@nestjs/common';
import { AuthService } from './auth.service';

@Controller('auth')
export class AuthController {
  constructor(@Inject(AuthService) private readonly auth: AuthService) {}

  private async safe<T>(operation: () => Promise<T>) {
    try { return await operation(); } catch (error: unknown) {
      if (error instanceof HttpException) throw error;
      throw new ServiceUnavailableException('Authentication is temporarily unavailable.');
    }
  }

  @Post('login')
  @HttpCode(200)
  @Header('Cache-Control', 'no-store')
  login(@Body() body: unknown, @Ip() ip: string) {
    return this.safe(() => this.auth.login(body, ip));
  }

  @Get('me')
  @Header('Cache-Control', 'no-store')
  account(@Headers('authorization') authorization?: string) {
    return this.safe(() => this.auth.account(authorization));
  }

  @Post('logout')
  @HttpCode(204)
  @Header('Cache-Control', 'no-store')
  logout(@Headers('authorization') authorization?: string) {
    return this.safe(() => this.auth.logout(authorization));
  }
}
