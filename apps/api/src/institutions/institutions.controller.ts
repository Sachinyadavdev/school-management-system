import {
  Body, Controller, Delete, Get, Header, Headers, HttpCode, HttpException, Inject, Param, Post,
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

  @Get('directory')
  @Header('Cache-Control', 'no-store')
  directory(@Headers('authorization') authorization?: string) {
    return this.safe(() => this.institutions.directory(authorization));
  }

  @Post()
  @HttpCode(201)
  @Header('Cache-Control', 'no-store')
  createInstitution(@Body() body: unknown, @Headers('authorization') authorization?: string) {
    return this.safe(() => this.institutions.createInstitution(body, authorization));
  }

  @Post('memberships')
  @HttpCode(201)
  @Header('Cache-Control', 'no-store')
  addMembership(@Body() body: unknown, @Headers('authorization') authorization?: string) {
    return this.safe(() => this.institutions.addMembership(body, authorization));
  }

  @Delete('memberships/:membershipId')
  @HttpCode(200)
  @Header('Cache-Control', 'no-store')
  removeMembership(
    @Param('membershipId') membershipId: string,
    @Headers('authorization') authorization?: string,
  ) {
    return this.safe(() => this.institutions.removeMembership(membershipId, authorization));
  }

  @Post('roles')
  @HttpCode(201)
  @Header('Cache-Control', 'no-store')
  assignRole(@Body() body: unknown, @Headers('authorization') authorization?: string) {
    return this.safe(() => this.institutions.assignRole(body, authorization));
  }

  @Delete('roles/:roleId')
  @HttpCode(200)
  @Header('Cache-Control', 'no-store')
  removeRole(
    @Param('roleId') roleId: string,
    @Headers('authorization') authorization?: string,
  ) {
    return this.safe(() => this.institutions.removeRole(roleId, authorization));
  }

  @Post('office-actions')
  @HttpCode(201)
  @Header('Cache-Control', 'no-store')
  executeOfficeAction(@Body() body: unknown, @Headers('authorization') authorization?: string) {
    return this.safe(() => this.institutions.executeOfficeAction(body, authorization));
  }

  @Post('campuses')
  @HttpCode(201)
  @Header('Cache-Control', 'no-store')
  createCampus(@Body() body: unknown, @Headers('authorization') authorization?: string) {
    return this.safe(() => this.institutions.createCampus(body, authorization));
  }

  @Post('active')
  @HttpCode(200)
  @Header('Cache-Control', 'no-store')
  select(@Body() body: unknown, @Headers('authorization') authorization?: string) {
    return this.safe(() => this.institutions.select(body, authorization));
  }
}
