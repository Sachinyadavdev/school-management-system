import { createDatabase } from '../src/database';

const database = createDatabase();
async function seed() {
  await database.$transaction(async (tx) => {
    for (const type of ['SCHOOL', 'COLLEGE'] as const) {
      const institution = await tx.institution.upsert({
        where: { code: `DEMO-${type}` },
        update: { name: `Demo ${type === 'SCHOOL' ? 'School' : 'College'}`, type },
        create: { code: `DEMO-${type}`, name: `Demo ${type === 'SCHOOL' ? 'School' : 'College'}`, type },
      });
      await tx.campus.upsert({
        where: { institutionId_code: { institutionId: institution.id, code: 'MAIN' } },
        update: { name: 'Main Campus' },
        create: { institutionId: institution.id, code: 'MAIN', name: 'Main Campus' },
      });
    }
  });
  console.log('Seeded demo school and college with MAIN campuses.');
}
seed().catch(() => { console.error('Seed failed. Check the local database configuration.'); process.exitCode = 1; })
  .finally(() => database.$disconnect());
