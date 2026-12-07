import { createDatabase } from '../src/database';
import { INSTITUTION_ROLES, isInstitutionRole } from '../src/institutions/permissions';

async function main() {
  const database = createDatabase();
  try {
    const email = process.env.MEMBERSHIP_USER_EMAIL?.trim().toLowerCase();
    const code = process.env.MEMBERSHIP_INSTITUTION_CODE?.trim();
    const rawRole = process.env.MEMBERSHIP_ROLE?.trim().toUpperCase();
    if (!email || !code) throw new Error('Missing inputs.');
    const role = rawRole ? rawRole : 'INSTITUTION_ADMIN';
    if (!isInstitutionRole(role)) {
      throw new Error(`Invalid role. Expected one of: ${INSTITUTION_ROLES.join(', ')}`);
    }
    const user = await database.user.findUnique({ where: { email }, select: { id: true } });
    const institution = await database.institution.findUnique({ where: { code }, select: { id: true } });
    if (!user || !institution) throw new Error('Existing user and institution required.');
    await database.$transaction(async (tx) => {
      const membership = await tx.membership.upsert({
        where: { userId_institutionId: { userId: user.id, institutionId: institution.id } },
        update: {},
        create: { userId: user.id, institutionId: institution.id },
        select: { id: true },
      });
      await tx.membershipRole.upsert({
        where: { membershipId_role: { membershipId: membership.id, role } },
        update: {},
        create: { membershipId: membership.id, role },
      });
    });
    console.log(`Membership and role (${role}) ensured. Existing account, institution, and role records preserved.`);
  } finally { await database.$disconnect(); }
}
main().catch(() => {
  console.error('Membership not added. Check the existing account email, institution code, optional MEMBERSHIP_ROLE, and applied migrations locally. Details suppressed.');
  process.exitCode = 1;
});
