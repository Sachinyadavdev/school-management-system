export const INSTITUTION_ROLES = [
  'INSTITUTION_ADMIN',
  'REGISTRAR',
  'TEACHER',
  'STUDENT',
  'GUARDIAN',
] as const;

export type InstitutionRole = (typeof INSTITUTION_ROLES)[number];

export const ROLE_LABELS: Record<InstitutionRole, string> = {
  INSTITUTION_ADMIN: 'Institution Admin',
  REGISTRAR: 'Registrar',
  TEACHER: 'Teacher',
  STUDENT: 'Student',
  GUARDIAN: 'Guardian',
};

export const ROLE_BADGE_CLASS: Record<InstitutionRole, string> = {
  INSTITUTION_ADMIN: 'badge-admin',
  REGISTRAR: 'badge-registrar',
  TEACHER: 'badge-teacher',
  STUDENT: 'badge-student',
  GUARDIAN: 'badge-guardian',
};

export function canPerformOfficeActions(roles: readonly InstitutionRole[]) {
  return roles.includes('INSTITUTION_ADMIN') || roles.includes('REGISTRAR');
}

export function canManageInstitution(roles: readonly InstitutionRole[]) {
  return roles.includes('INSTITUTION_ADMIN');
}
