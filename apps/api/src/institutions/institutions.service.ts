import {
  BadRequestException, ConflictException, ForbiddenException, UnauthorizedException,
} from '@nestjs/common';
import type { createDatabase } from '../database';
import { AuthService } from '../auth/auth.service';

const institutionFields = { id: true, code: true, name: true, type: true } as const;
const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const campusCodePattern = /^[A-Z0-9][A-Z0-9_-]{0,23}$/;

export class InstitutionsService {
  constructor(private readonly database: ReturnType<typeof createDatabase>, private readonly auth: AuthService) {}

  async context(authorization?: string) {
    const session = await this.auth.session(authorization);
    const memberships = await this.database.membership.findMany({
      where: { userId: session.userId },
      include: { institution: { select: institutionFields } },
      orderBy: { institution: { code: 'asc' } },
    });
    // Re-check live membership on every read, even if a selection was saved earlier.
    const active = memberships.find((membership) => membership.id === session.activeMembershipId);
    return {
      institutions: memberships.map((membership) => membership.institution),
      activeInstitution: active?.institution ?? null,
    };
  }

  async directory(authorization?: string) {
    const session = await this.auth.session(authorization);
    const memberships = await this.database.membership.findMany({
      where: { userId: session.userId },
      include: {
        institution: {
          select: {
            ...institutionFields,
            campuses: {
              select: { id: true, code: true, name: true, createdAt: true },
              orderBy: { code: 'asc' },
            },
          },
        },
      },
      orderBy: { institution: { code: 'asc' } },
    });
    const active = memberships.find((membership) => membership.id === session.activeMembershipId);
    return {
      institutions: memberships.map((membership) => membership.institution),
      activeInstitutionId: active?.institution.id ?? null,
    };
  }

  async createCampus(body: unknown, authorization?: string) {
    const session = await this.auth.session(authorization);
    if (!body || typeof body !== 'object') {
      throw new BadRequestException('A valid campus payload is required.');
    }
    const { institutionId, code, name } = body as Record<string, unknown>;
    if (typeof institutionId !== 'string' || !uuidPattern.test(institutionId)) {
      throw new BadRequestException('A valid institution is required.');
    }
    const normalizedCode = typeof code === 'string' ? code.trim().toUpperCase() : '';
    if (!campusCodePattern.test(normalizedCode)) {
      throw new BadRequestException('Campus code must be 1–24 characters using letters, numbers, hyphens, or underscores.');
    }
    const normalizedName = typeof name === 'string' ? name.trim() : '';
    if (normalizedName.length < 2 || normalizedName.length > 80) {
      throw new BadRequestException('Campus name must be 2–80 characters.');
    }

    const membership = await this.database.membership.findUnique({
      where: { userId_institutionId: { userId: session.userId, institutionId } },
    });
    if (!membership) throw new ForbiddenException('Institution access is not available.');

    try {
      return await this.database.campus.create({
        data: {
          institutionId: membership.institutionId,
          code: normalizedCode,
          name: normalizedName,
        },
        select: { id: true, institutionId: true, code: true, name: true },
      });
    } catch (error: unknown) {
      if (typeof error === 'object' && error !== null && 'code' in error && error.code === 'P2002') {
        throw new ConflictException(`Campus code ${normalizedCode} already exists in this institution.`);
      }
      throw error;
    }
  }

  async select(body: unknown, authorization?: string) {
    const session = await this.auth.session(authorization);
    if (!body || typeof body !== 'object' || !('institutionId' in body)
      || typeof body.institutionId !== 'string'
      || !uuidPattern.test(body.institutionId)) {
      throw new BadRequestException('A valid institution is required.');
    }
    const membership = await this.database.membership.findUnique({
      where: { userId_institutionId: { userId: session.userId, institutionId: body.institutionId } },
    });
    if (!membership) throw new ForbiddenException('Institution access is not available.');
    // A single UPDATE rechecks membership and session validity at mutation time.
    // Caller-supplied user IDs, membership IDs, and headers never determine scope.
    const updated = await this.database.session.updateMany({
      where: {
        tokenHash: session.tokenHash, userId: session.userId, expiresAt: { gt: new Date() },
        user: { memberships: { some: { id: membership.id } } },
      },
      data: { activeMembershipId: membership.id },
    });
    if (updated.count !== 1) throw new UnauthorizedException('Session or membership is no longer available.');
    return this.context(authorization);
  }
}
