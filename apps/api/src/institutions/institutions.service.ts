import {
  BadRequestException, ConflictException, ForbiddenException, NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import type { createDatabase } from '../database';
import type { InstitutionRole } from '../generated/prisma/client';
import { AuthService } from '../auth/auth.service';
import { hasPermission, isInstitutionRole, type Permission } from './permissions';

const institutionFields = { id: true, code: true, name: true, type: true } as const;
const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const codePattern = /^[A-Z0-9][A-Z0-9_-]{1,23}$/;
const campusCodePattern = /^[A-Z0-9][A-Z0-9_-]{0,23}$/;
const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export class InstitutionsService {
  constructor(private readonly database: ReturnType<typeof createDatabase>, private readonly auth: AuthService) {}

  private async requireMembership(userId: string, institutionId: string, permission?: Permission) {
    const membership = await this.database.membership.findUnique({
      where: { userId_institutionId: { userId, institutionId } },
      include: { roles: { select: { id: true, role: true } } },
    });
    if (!membership) throw new ForbiddenException('Institution access is not available.');
    const roles = membership.roles.map((entry) => entry.role);
    if (permission && !hasPermission(roles, permission)) {
      throw new ForbiddenException('You do not have permission to perform this action in this institution.');
    }
    return { membership, roles };
  }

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
        roles: { select: { role: true }, orderBy: { createdAt: 'asc' } },
        institution: {
          select: {
            ...institutionFields,
            campuses: {
              select: { id: true, code: true, name: true, createdAt: true },
              orderBy: { code: 'asc' },
            },
            memberships: {
              select: {
                id: true,
                createdAt: true,
                user: { select: { id: true, name: true, email: true } },
                roles: { select: { id: true, role: true }, orderBy: { createdAt: 'asc' } },
              },
              orderBy: { createdAt: 'asc' },
            },
            officeActions: {
              select: {
                id: true,
                action: true,
                notes: true,
                createdAt: true,
                performedByUser: { select: { id: true, name: true, email: true } },
              },
              orderBy: { createdAt: 'desc' },
              take: 10,
            },
          },
        },
      },
      orderBy: { institution: { code: 'asc' } },
    });
    const active = memberships.find((membership) => membership.id === session.activeMembershipId);
    return {
      institutions: memberships.map((membership) => ({
        id: membership.institution.id,
        code: membership.institution.code,
        name: membership.institution.name,
        type: membership.institution.type,
        currentUserRoles: membership.roles.map((entry) => entry.role),
        campuses: membership.institution.campuses,
        memberships: membership.institution.memberships.map((item) => ({
          id: item.id,
          userId: item.user.id,
          name: item.user.name,
          email: item.user.email,
          createdAt: item.createdAt,
          roles: item.roles,
        })),
        officeActions: membership.institution.officeActions.map((entry) => ({
          id: entry.id,
          action: entry.action,
          notes: entry.notes,
          createdAt: entry.createdAt,
          performedBy: entry.performedByUser,
        })),
      })),
      activeInstitutionId: active?.institution.id ?? null,
    };
  }

  async createInstitution(body: unknown, authorization?: string) {
    const session = await this.auth.session(authorization);
    if (!body || typeof body !== 'object') {
      throw new BadRequestException('A valid institution payload is required.');
    }
    const { code, name, type } = body as Record<string, unknown>;
    const normalizedCode = typeof code === 'string' ? code.trim().toUpperCase() : '';
    if (!codePattern.test(normalizedCode)) {
      throw new BadRequestException('Institution code must be 2–24 characters using letters, numbers, hyphens, or underscores.');
    }
    const normalizedName = typeof name === 'string' ? name.trim() : '';
    if (normalizedName.length < 2 || normalizedName.length > 80) {
      throw new BadRequestException('Institution name must be 2–80 characters.');
    }
    if (type !== 'SCHOOL' && type !== 'COLLEGE') {
      throw new BadRequestException('Institution type must be SCHOOL or COLLEGE.');
    }

    try {
      return await this.database.$transaction(async (tx) => {
        const institution = await tx.institution.create({
          data: { code: normalizedCode, name: normalizedName, type },
          select: institutionFields,
        });
        const membership = await tx.membership.create({
          data: { userId: session.userId, institutionId: institution.id },
          select: { id: true },
        });
        await tx.membershipRole.create({
          data: { membershipId: membership.id, role: 'INSTITUTION_ADMIN' },
        });
        return { institution, membershipId: membership.id };
      });
    } catch (error: unknown) {
      if (typeof error === 'object' && error !== null && 'code' in error && error.code === 'P2002') {
        throw new ConflictException(`Institution code ${normalizedCode} already exists.`);
      }
      throw error;
    }
  }

  async addMembership(body: unknown, authorization?: string) {
    const session = await this.auth.session(authorization);
    if (!body || typeof body !== 'object') {
      throw new BadRequestException('A valid membership payload is required.');
    }
    const { institutionId, email, roles: rawRoles } = body as Record<string, unknown>;
    if (typeof institutionId !== 'string' || !uuidPattern.test(institutionId)) {
      throw new BadRequestException('A valid institution is required.');
    }
    const normalizedEmail = typeof email === 'string' ? email.trim().toLowerCase() : '';
    if (normalizedEmail.length > 254 || !emailPattern.test(normalizedEmail)) {
      throw new BadRequestException('A valid user email address is required.');
    }
    let roles: InstitutionRole[] = [];
    if (rawRoles !== undefined) {
      if (!Array.isArray(rawRoles) || !rawRoles.every((item) => isInstitutionRole(item))) {
        throw new BadRequestException('One or more selected roles are invalid.');
      }
      roles = [...new Set(rawRoles)];
    }

    const { membership: callerMembership } = await this.requireMembership(
      session.userId, institutionId, 'institution.members.manage',
    );

    const targetUser = await this.database.user.findUnique({
      where: { email: normalizedEmail },
      select: { id: true, name: true, email: true },
    });
    if (!targetUser) throw new NotFoundException('No account was found for that email address.');

    try {
      return await this.database.$transaction(async (tx) => {
        const created = await tx.membership.create({
          data: { userId: targetUser.id, institutionId: callerMembership.institutionId },
          select: { id: true, institutionId: true },
        });
        if (roles.length > 0) {
          await tx.membershipRole.createMany({
            data: roles.map((role) => ({ membershipId: created.id, role })),
          });
        }
        return { id: created.id, institutionId: created.institutionId, user: targetUser, roles };
      });
    } catch (error: unknown) {
      if (typeof error === 'object' && error !== null && 'code' in error && error.code === 'P2002') {
        throw new ConflictException('That user is already a member of this institution.');
      }
      throw error;
    }
  }

  async removeMembership(membershipId: string, authorization?: string) {
    const session = await this.auth.session(authorization);
    if (!uuidPattern.test(membershipId)) {
      throw new BadRequestException('A valid membership is required.');
    }
    const target = await this.database.membership.findUnique({
      where: { id: membershipId },
      select: { id: true, institutionId: true },
    });
    if (!target) throw new ForbiddenException('Membership access is not available.');

    await this.requireMembership(session.userId, target.institutionId, 'institution.members.manage');

    await this.database.membership.deleteMany({ where: { id: target.id } });
    return { removed: true };
  }

  async assignRole(body: unknown, authorization?: string) {
    const session = await this.auth.session(authorization);
    if (!body || typeof body !== 'object') {
      throw new BadRequestException('A valid role assignment payload is required.');
    }
    const { membershipId, role } = body as Record<string, unknown>;
    if (typeof membershipId !== 'string' || !uuidPattern.test(membershipId)) {
      throw new BadRequestException('A valid membership is required.');
    }
    if (!isInstitutionRole(role)) {
      throw new BadRequestException('A valid institution role is required.');
    }

    const targetMembership = await this.database.membership.findUnique({
      where: { id: membershipId },
      select: { id: true, institutionId: true },
    });
    if (!targetMembership) throw new ForbiddenException('Membership access is not available.');

    await this.requireMembership(session.userId, targetMembership.institutionId, 'institution.roles.manage');

    try {
      return await this.database.membershipRole.create({
        data: { membershipId: targetMembership.id, role },
        select: { id: true, membershipId: true, role: true },
      });
    } catch (error: unknown) {
      if (typeof error === 'object' && error !== null && 'code' in error && error.code === 'P2002') {
        throw new ConflictException('That member already holds this role in this institution.');
      }
      throw error;
    }
  }

  async removeRole(roleId: string, authorization?: string) {
    const session = await this.auth.session(authorization);
    if (!uuidPattern.test(roleId)) {
      throw new BadRequestException('A valid role assignment is required.');
    }

    const targetRole = await this.database.membershipRole.findUnique({
      where: { id: roleId },
      include: { membership: { select: { id: true, institutionId: true } } },
    });
    if (!targetRole) throw new ForbiddenException('Role assignment is not available.');

    await this.requireMembership(session.userId, targetRole.membership.institutionId, 'institution.roles.manage');

    if (targetRole.role === 'INSTITUTION_ADMIN') {
      const adminCount = await this.database.membershipRole.count({
        where: {
          role: 'INSTITUTION_ADMIN',
          membership: { institutionId: targetRole.membership.institutionId },
        },
      });
      if (adminCount <= 1) {
        throw new BadRequestException('An institution must retain at least one Institution Admin.');
      }
    }

    await this.database.membershipRole.deleteMany({ where: { id: targetRole.id } });
    return { removed: true };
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

    const { membership } = await this.requireMembership(
      session.userId, institutionId, 'institution.campuses.manage',
    );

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

  async executeOfficeAction(body: unknown, authorization?: string) {
    const session = await this.auth.session(authorization);
    if (!body || typeof body !== 'object') {
      throw new BadRequestException('A valid office action payload is required.');
    }
    const { institutionId, action, notes } = body as Record<string, unknown>;
    if (typeof institutionId !== 'string' || !uuidPattern.test(institutionId)) {
      throw new BadRequestException('A valid institution is required.');
    }
    const normalizedAction = typeof action === 'string' ? action.trim() : '';
    if (normalizedAction.length < 2 || normalizedAction.length > 80) {
      throw new BadRequestException('Office action title must be 2–80 characters.');
    }
    let normalizedNotes: string | null = null;
    if (notes !== undefined && notes !== null) {
      if (typeof notes !== 'string') throw new BadRequestException('Notes must be text.');
      const trimmed = notes.trim();
      if (trimmed.length > 240) throw new BadRequestException('Notes must be 240 characters or fewer.');
      normalizedNotes = trimmed.length > 0 ? trimmed : null;
    }

    const { membership } = await this.requireMembership(
      session.userId, institutionId, 'office.registrar.execute',
    );

    return this.database.officeAction.create({
      data: {
        institutionId: membership.institutionId,
        performedByUserId: session.userId,
        action: normalizedAction,
        notes: normalizedNotes,
      },
      select: {
        id: true,
        institutionId: true,
        action: true,
        notes: true,
        createdAt: true,
        performedByUser: { select: { id: true, name: true, email: true } },
      },
    });
  }

  async select(body: unknown, authorization?: string) {
    const session = await this.auth.session(authorization);
    if (!body || typeof body !== 'object' || !('institutionId' in body)
      || typeof body.institutionId !== 'string'
      || !uuidPattern.test(body.institutionId)) {
      throw new BadRequestException('A valid institution is required.');
    }
    const { membership } = await this.requireMembership(session.userId, body.institutionId);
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
