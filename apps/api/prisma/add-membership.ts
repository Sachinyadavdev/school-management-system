import { createDatabase } from '../src/database';

async function main() {
  const database = createDatabase();
  try {
    const email = process.env.MEMBERSHIP_USER_EMAIL?.trim().toLowerCase();
    const code = process.env.MEMBERSHIP_INSTITUTION_CODE?.trim();
    if (!email || !code) throw new Error('Missing inputs.');
    const user = await database.user.findUnique({ where: { email }, select: { id: true } });
    const institution = await database.institution.findUnique({ where: { code }, select: { id: true } });
    if (!user || !institution) throw new Error('Existing user and institution required.');
    await database.membership.upsert({
      where: { userId_institutionId: { userId: user.id, institutionId: institution.id } },
      update: {}, create: { userId: user.id, institutionId: institution.id },
    });
    console.log('Membership ensured. Account, institution, and existing membership records preserved.');
  } finally { await database.$disconnect(); }
}
main().catch(() => {
  console.error('Membership not added. Check the existing account email, institution code, and applied migrations locally. Details suppressed.');
  process.exitCode = 1;
});
