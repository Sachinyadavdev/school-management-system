import assert from 'node:assert/strict';
import { randomBytes, randomUUID } from 'node:crypto';
import { createDatabase } from '../src/database';
import { hashPassword } from '../src/auth/password';
import { api, web, request, form } from './test-http';

const institutionsApi = 'http://127.0.0.1:3001/api/institutions';
type Login = { cookie: string; headers: { Authorization: string } };
type Directory = {
  institutions: Array<{
    id: string;
    code: string;
    name: string;
    type: 'SCHOOL' | 'COLLEGE';
    campuses: Array<{ id: string; code: string; name: string }>;
  }>;
  activeInstitutionId: string | null;
};

async function signIn(email: string, password: string): Promise<Login> {
  const page = await request(`${web}/login`);
  const response = await form(await page.text(), '/login', { email, password });
  assert.equal(response.status, 303);
  const cookie = /school_session=([a-f0-9]{64})/.exec(response.headers.get('set-cookie') ?? '');
  assert.ok(cookie);
  return { cookie: cookie[0], headers: { Authorization: `Bearer ${cookie[1]}` } };
}

function addCampusForm(html: string) {
  const match = /<form\b[^>]*id="add-campus-form"[^>]*>[\s\S]*?<\/form>/.exec(html)?.[0];
  assert.ok(match, 'Add campus form must be rendered');
  return match;
}

async function getDirectory(login: Login): Promise<Directory> {
  const response = await request(`${institutionsApi}/directory`, { headers: login.headers });
  assert.equal(response.status, 200);
  assert.equal(response.headers.get('cache-control'), 'no-store');
  return response.json();
}

async function main() {
  const database = createDatabase();
  const prefix = `F012-${randomUUID()}`;
  const password = randomBytes(24).toString('base64url');
  let userIds: string[] = [];
  let institutionIds: string[] = [];
  let stage = 'fixture setup';
  try {
    const passwordHash = await hashPassword(password);
    const fixtures = await database.$transaction(async (tx) => {
      const school = await tx.institution.create({
        data: { code: `${prefix}-SCHOOL`, name: 'F012 Synthetic School', type: 'SCHOOL' },
      });
      const college = await tx.institution.create({
        data: { code: `${prefix}-COLLEGE`, name: 'F012 Synthetic College', type: 'COLLEGE' },
      });
      const dual = await tx.user.create({
        data: { email: `${prefix.toLowerCase()}-dual@example.test`, name: 'F012 Dual Member', passwordHash },
      });
      const single = await tx.user.create({
        data: { email: `${prefix.toLowerCase()}-single@example.test`, name: 'F012 Single Member', passwordHash },
      });
      const zero = await tx.user.create({
        data: { email: `${prefix.toLowerCase()}-zero@example.test`, name: 'F012 Zero Member', passwordHash },
      });
      const dualSchool = await tx.membership.create({ data: { userId: dual.id, institutionId: school.id } });
      const dualCollege = await tx.membership.create({ data: { userId: dual.id, institutionId: college.id } });
      const singleSchool = await tx.membership.create({ data: { userId: single.id, institutionId: school.id } });
      await tx.membershipRole.createMany({
        data: [
          { membershipId: dualSchool.id, role: 'REGISTRAR' },
          { membershipId: dualCollege.id, role: 'REGISTRAR' },
          { membershipId: singleSchool.id, role: 'REGISTRAR' },
        ],
      });
      return { school, college, dual, single, zero };
    });
    userIds = [fixtures.dual.id, fixtures.single.id, fixtures.zero.id];
    institutionIds = [fixtures.school.id, fixtures.college.id];

    stage = 'anonymous denial';
    const anonPage = await request(`${web}/institutions`);
    assert.equal(anonPage.status, 307);
    assert.equal(anonPage.headers.get('location'), '/login');
    assert.equal((await request(`${institutionsApi}/directory`)).status, 401);
    assert.equal((await request(`${institutionsApi}/campuses`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ institutionId: fixtures.school.id, code: 'MAIN', name: 'Main Campus' }),
    })).status, 401);

    stage = 'zero-membership empty state';
    const zero = await signIn(fixtures.zero.email, password);
    const zeroPage = await request(`${web}/institutions`, { headers: { Cookie: zero.cookie } });
    assert.equal(zeroPage.status, 200);
    assert.ok((await zeroPage.text()).includes('You do not have any institution memberships yet.'));

    stage = 'creating MAIN campus in both SCHOOL and COLLEGE via web form';
    const dual = await signIn(fixtures.dual.email, password);
    for (const institution of [fixtures.school, fixtures.college]) {
      const page = await request(`${web}/institutions`, { headers: { Cookie: dual.cookie } });
      assert.equal(page.status, 200);
      const html = await page.text();
      assert.ok(html.includes(institution.name) && html.includes(institution.code));
      const created = await form(addCampusForm(html), '/institutions', {
        institutionId: institution.id,
        code: 'main',
        name: 'Main Campus',
      }, dual.cookie);
      assert.equal(created.status, 303);
      assert.equal(created.headers.get('location'), '/institutions?campus=created&code=MAIN');
    }

    const dir = await getDirectory(dual);
    assert.equal(dir.institutions.length, 2);
    for (const item of dir.institutions) {
      assert.equal(item.campuses.length, 1);
      assert.equal(item.campuses[0].code, 'MAIN');
      assert.equal(item.campuses[0].name, 'Main Campus');
    }
    assert.notEqual(dir.institutions[0].campuses[0].id, dir.institutions[1].campuses[0].id);

    stage = 'duplicate campus code rejection within same institution';
    const pageAfterCreate = await (await request(`${web}/institutions?campus=created&code=MAIN`, {
      headers: { Cookie: dual.cookie },
    })).text();
    assert.ok(pageAfterCreate.includes('Campus MAIN added to the selected institution.'));
    const duplicate = await form(addCampusForm(pageAfterCreate), '/institutions', {
      institutionId: fixtures.school.id,
      code: 'MAIN',
      name: 'Duplicate Main',
    }, dual.cookie);
    assert.equal(duplicate.status, 303);
    assert.equal(duplicate.headers.get('location'), '/institutions?campus=duplicate');
    const duplicateBanner = await (await request(`${web}/institutions?campus=duplicate`, {
      headers: { Cookie: dual.cookie },
    })).text();
    assert.ok(duplicateBanner.includes('Campus code already exists in this institution.'));

    const duplicateApi = await request(`${institutionsApi}/campuses`, {
      method: 'POST',
      headers: { ...dual.headers, 'Content-Type': 'application/json' },
      body: JSON.stringify({ institutionId: fixtures.school.id, code: 'MAIN', name: 'Duplicate API' }),
    });
    assert.equal(duplicateApi.status, 409);

    stage = 'institution scope enforcement and cross-institution denial';
    const single = await signIn(fixtures.single.email, password);
    const singlePageHtml = await (await request(`${web}/institutions`, { headers: { Cookie: single.cookie } })).text();
    assert.ok(singlePageHtml.includes(fixtures.school.code));
    assert.ok(!singlePageHtml.includes(fixtures.college.code) && !singlePageHtml.includes(fixtures.college.id));

    const tamperedForm = await form(addCampusForm(singlePageHtml), '/institutions', {
      institutionId: fixtures.college.id,
      code: 'HACK',
      name: 'Unauthorized Campus',
    }, single.cookie);
    assert.equal(tamperedForm.status, 303);
    assert.equal(tamperedForm.headers.get('location'), '/institutions?campus=forbidden');

    for (const forbiddenInstitutionId of [fixtures.college.id, randomUUID()]) {
      const forbiddenApi = await request(`${institutionsApi}/campuses`, {
        method: 'POST',
        headers: { ...single.headers, 'Content-Type': 'application/json' },
        body: JSON.stringify({ institutionId: forbiddenInstitutionId, code: 'NORTH', name: 'North Campus' }),
      });
      assert.equal(forbiddenApi.status, 403);
    }

    stage = 'validation and CSRF checks';
    const invalidApi = await request(`${institutionsApi}/campuses`, {
      method: 'POST',
      headers: { ...single.headers, 'Content-Type': 'application/json' },
      body: JSON.stringify({ institutionId: fixtures.school.id, code: 'bad code!', name: 'X' }),
    });
    assert.equal(invalidApi.status, 400);

    const csrf = await form(addCampusForm(singlePageHtml), '/institutions', {
      institutionId: fixtures.school.id,
      code: 'SOUTH',
      name: 'South Campus',
    }, single.cookie, 'https://untrusted.example');
    assert.ok(csrf.status >= 400);

    assert.equal((await request(`${api}/logout`, { method: 'POST', headers: dual.headers })).status, 204);
    assert.equal((await request(`${institutionsApi}/directory`, { headers: dual.headers })).status, 401);

    console.log('PASS: SCHOOL and COLLEGE each created MAIN campus through /institutions; duplicate within institution rejected.');
    console.log('PASS: cross-institution campus creation, anonymous access, invalid input, and CSRF rejected.');
  } catch {
    console.error(`Institutions verification failed at: ${stage}. Details suppressed.`);
    process.exitCode = 1;
  } finally {
    try {
      if (userIds.length) await database.user.deleteMany({ where: { id: { in: userIds } } });
      if (institutionIds.length) {
        await database.campus.deleteMany({ where: { institutionId: { in: institutionIds } } });
        await database.institution.deleteMany({ where: { id: { in: institutionIds } } });
      }
      assert.equal(await database.membership.count({ where: { userId: { in: userIds } } }), 0);
      assert.equal(await database.session.count({ where: { userId: { in: userIds } } }), 0);
      console.log('Removed only this run’s synthetic users, institutions, campuses, memberships, and sessions.');
    } finally {
      await database.$disconnect();
    }
  }
}

main().catch(() => {
  console.error('Institutions verification setup or cleanup failed; details suppressed.');
  process.exitCode = 1;
});
