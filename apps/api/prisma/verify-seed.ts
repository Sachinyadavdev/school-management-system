import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { createDatabase } from '../src/database';
import { seedDemo } from './seed-demo';

async function verifySeed() {
  const database = createDatabase();
  const prefix = `F003-TEST-${randomUUID()}`;
  const codes = [`${prefix}-SCHOOL`, `${prefix}-COLLEGE`];
  const rollback = new Error('Rollback isolated verification fixtures');
  let verified = false;

  try {
    try {
      await database.$transaction(async (tx) => {
        // Never seed into an existing fixture namespace, even on a UUID collision.
        assert.equal(await tx.institution.count({ where: { code: { in: codes } } }), 0);
        const snapshot = () => tx.institution.findMany({
          where: { code: { in: codes } },
          include: { campuses: { orderBy: { code: 'asc' } } },
          orderBy: { code: 'asc' },
        });

        await seedDemo(tx, prefix);
        const first = await snapshot();
        assert.equal(first.length, 2);
        assert.deepEqual(first.map((item) => item.type).sort(), ['COLLEGE', 'SCHOOL']);
        for (const institution of first) {
          assert.equal(institution.code, `${prefix}-${institution.type}`);
          assert.equal(institution.campuses.length, 1);
          assert.equal(institution.campuses[0].code, 'MAIN');
          assert.equal(institution.campuses[0].institutionId, institution.id);
        }
        assert.notEqual(first[0].campuses[0].id, first[1].campuses[0].id);

        await seedDemo(tx, prefix);
        // Includes IDs, names, types, timestamps, counts, and relationships.
        assert.deepEqual(await snapshot(), first);

        // Prove the database rejects duplicate codes *within* an institution.
        await tx.$executeRaw`SAVEPOINT campus_uniqueness`;
        let duplicateRejected = false;
        try {
          await tx.campus.create({ data: {
            institutionId: first[0].id, code: 'MAIN', name: 'Duplicate test campus',
          } });
        } catch (error: unknown) {
          duplicateRejected = typeof error === 'object' && error !== null
            && 'code' in error && error.code === 'P2002';
        }
        await tx.$executeRaw`ROLLBACK TO SAVEPOINT campus_uniqueness`;
        await tx.$executeRaw`RELEASE SAVEPOINT campus_uniqueness`;
        assert.ok(duplicateRejected);

        // Only our new synthetic fixtures are edited. Reseeding must preserve edits.
        await tx.institution.update({
          where: { id: first[0].id }, data: { name: 'Customized test institution' },
        });
        await tx.campus.update({
          where: { id: first[0].campuses[0].id }, data: { name: 'Customized test campus' },
        });
        const customized = await snapshot();
        await seedDemo(tx, prefix);
        assert.deepEqual(await snapshot(), customized);
        verified = true;
        // Always roll back; success must never commit test records.
        throw rollback;
      }, { timeout: 15000 });
    } catch (error: unknown) {
      if (error !== rollback) throw error;
    }

    assert.ok(verified);
    assert.equal(await database.institution.count({ where: { code: { in: codes } } }), 0);
    console.log('PASS: SCHOOL and COLLEGE each have MAIN; same-institution duplicates rejected.');
    console.log('PASS: repeated seeding preserves IDs, timestamps, relationships, and customized names.');
    console.log('PASS: isolated synthetic fixtures rolled back; no test records persisted.');
  } finally {
    await database.$disconnect();
  }
}

verifySeed().catch(() => {
  console.error('Seed verification failed. Check database availability and the applied migrations. Raw errors and credentials are suppressed.');
  process.exitCode = 1;
});
