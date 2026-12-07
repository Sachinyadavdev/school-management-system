import type { InstitutionRole } from '../generated/prisma/client';

export const INSTITUTION_ROLES: readonly InstitutionRole[] = [
  'INSTITUTION_ADMIN',
  'REGISTRAR',
  'TEACHER',
  'STUDENT',
  'GUARDIAN',
];

export type Permission =
  | 'institution.members.manage'
  | 'institution.roles.manage'
  | 'institution.campuses.manage'
  | 'office.registrar.execute';

const rolePermissions: Record<InstitutionRole, readonly Permission[]> = {
  INSTITUTION_ADMIN: [
    'institution.members.manage',
    'institution.roles.manage',
    'institution.campuses.manage',
    'office.registrar.execute',
  ],
  REGISTRAR: [
    'institution.campuses.manage',
    'office.registrar.execute',
  ],
  TEACHER: [],
  STUDENT: [],
  GUARDIAN: [],
};

export function isInstitutionRole(value: unknown): value is InstitutionRole {
  return typeof value === 'string' && INSTITUTION_ROLES.includes(value as InstitutionRole);
}

export function hasPermission(roles: readonly InstitutionRole[], permission: Permission): boolean {
  return roles.some((role) => rolePermissions[role].includes(permission));
}
