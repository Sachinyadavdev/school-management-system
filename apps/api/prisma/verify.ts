import assert from 'node:assert/strict';
import { createDatabase } from '../src/database';

const database = createDatabase();
async function verify() {
  const institutions = await database.institution.findMany({
    where: { code: { in: ['DEMO-SCHOOL', 'DEMO-COLLEGE'] } },
    include: { campuses: true }, orderBy: { code: 'asc' },
  });
  assert.equal(institutions.length, 2);
  for (const institution of institutions) {
    assert.equal(institution.type, institution.code === 'DEMO-SCHOOL' ? 'SCHOOL' : 'COLLEGE');
    assert.equal(institution.campuses.length, 1);
    assert.equal(institution.campuses[0].code, 'MAIN');
    assert.equal(institution.campuses[0].institutionId, institution.id);
  }
  console.log(JSON.stringify(institutions, null, 2));
  console.log('Verified: two demo institutions and two correctly related MAIN campuses.');
}
verify().catch((error: unknown) => { console.error(error); process.exitCode = 1; })
  .finally(() => database.$disconnect());
