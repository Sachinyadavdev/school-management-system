import { BadRequestException, ForbiddenException, UnauthorizedException } from '@nestjs/common';
import type { createDatabase } from '../database';
import { AuthService } from '../auth/auth.service';

const institutionFields = { id: true, code: true, name: true, type: true } as const;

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

  async select(body: unknown, authorization?: string) {
    const session = await this.auth.session(authorization);
    if (!body || typeof body !== 'object' || !('institutionId' in body)
      || typeof body.institutionId !== 'string'
      || !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(body.institutionId)) {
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
