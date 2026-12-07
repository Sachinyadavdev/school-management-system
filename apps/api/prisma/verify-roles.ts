import assert from 'node:assert/strict';
import { randomBytes, randomUUID } from 'node:crypto';
import { createDatabase } from '../src/database';
import { hashPassword } from '../src/auth/password';
import { api, web, request, form } from './test-http';

const institutionsApi = 'http://127.0.0.1:3001/api/institutions';
type Login = { cookie: string; headers: { Authorization: string } };

async function signIn(email: string, password: string): Promise<Login> {
  const page = await request(`${web}/login`);
  const response = await form(await page.text(), '/login', { email, password });
  assert.equal(response.status, 303);
  const cookie = /school_session=([a-f0-9]{64})/.exec(response.headers.get('set-cookie') ?? '');
  assert.ok(cookie);
  return { cookie: cookie[0], headers: { Authorization: `Bearer ${cookie[1]}` } };
}

function formById(html: string, id: string) {
  const match = new RegExp(`<form\\b[^>]*id="${id}"[^>]*>[\\s\\S]*?<\\/form>`).exec(html)?.[0];
  assert.ok(match, `Form #${id} must be rendered`);
  return match;
}

async function main() {
  const database = createDatabase();
  const prefix = `F016-${randomUUID()}`;
  const password = randomBytes(24).toString('base64url');
  let userIds: string[] = [];
  let institutionIds: string[] = [];
  let stage = 'fixture setup';

  try {
    const passwordHash = await hashPassword(password);
    const fixtures = await database.$transaction(async (tx) => {
      const schoolA = await tx.institution.create({
        data: { code: `${prefix.slice(0, 16)}-A`, name: 'F016 School Alpha', type: 'SCHOOL' },
      });
      const collegeB = await tx.institution.create({
        data: { code: `${prefix.slice(0, 16)}-B`, name: 'F016 College Beta', type: 'COLLEGE' },
      });
      const adminA = await tx.user.create({
        data: { email: `${prefix.toLowerCase()}-admina@example.test`, name: 'F016 Admin A', passwordHash },
      });
      const adminB = await tx.user.create({
        data: { email: `${prefix.toLowerCase()}-adminb@example.test`, name: 'F016 Admin B', passwordHash },
      });
      const registrar = await tx.user.create({
        data: { email: `${prefix.toLowerCase()}-registrar@example.test`, name: 'F016 Registrar', passwordHash },
      });
      const student = await tx.user.create({
        data: { email: `${prefix.toLowerCase()}-student@example.test`, name: 'F016 Student', passwordHash },
      });
      const guardian = await tx.user.create({
        data: { email: `${prefix.toLowerCase()}-guardian@example.test`, name: 'F016 Guardian', passwordHash },
      });

      const mAdminA = await tx.membership.create({ data: { userId: adminA.id, institutionId: schoolA.id } });
      const mAdminB = await tx.membership.create({ data: { userId: adminB.id, institutionId: collegeB.id } });
      const mRegistrar = await tx.membership.create({ data: { userId: registrar.id, institutionId: schoolA.id } });
      const mStudent = await tx.membership.create({ data: { userId: student.id, institutionId: schoolA.id } });
      const mGuardian = await tx.membership.create({ data: { userId: guardian.id, institutionId: schoolA.id } });

      await tx.membershipRole.createMany({
        data: [
          { membershipId: mAdminA.id, role: 'INSTITUTION_ADMIN' },
          { membershipId: mAdminB.id, role: 'INSTITUTION_ADMIN' },
          // Multiple roles per person: Registrar + Teacher in School A.
          { membershipId: mRegistrar.id, role: 'REGISTRAR' },
          { membershipId: mRegistrar.id, role: 'TEACHER' },
          { membershipId: mStudent.id, role: 'STUDENT' },
          { membershipId: mGuardian.id, role: 'GUARDIAN' },
        ],
      });

      return { schoolA, collegeB, adminA, adminB, registrar, student, guardian, mAdminA, mRegistrar, mStudent };
    });

    userIds = [
      fixtures.adminA.id,
      fixtures.adminB.id,
      fixtures.registrar.id,
      fixtures.student.id,
      fixtures.guardian.id,
    ];
    institutionIds = [fixtures.schoolA.id, fixtures.collegeB.id];

    const adminALogin = await signIn(fixtures.adminA.email, password);
    const adminBLogin = await signIn(fixtures.adminB.email, password);
    const registrarLogin = await signIn(fixtures.registrar.email, password);
    const studentLogin = await signIn(fixtures.student.email, password);
    const guardianLogin = await signIn(fixtures.guardian.email, password);

    stage = 'multiple roles per person and admin role management';
    const adminPageHtml = await (await request(`${web}/institutions`, { headers: { Cookie: adminALogin.cookie } })).text();
    assert.ok(adminPageHtml.includes('Institution Admin'));
    assert.ok(adminPageHtml.includes('Registrar'));
    assert.ok(adminPageHtml.includes('Teacher'));
    assert.ok(adminPageHtml.includes('Student'));
    assert.ok(adminPageHtml.includes('Guardian'));

    // Assign a second role (GUARDIAN) to student in School A -> supports multiple roles per person.
    const assignSecond = await request(`${institutionsApi}/roles`, {
      method: 'POST',
      headers: { ...adminALogin.headers, 'Content-Type': 'application/json' },
      body: JSON.stringify({ membershipId: fixtures.mStudent.id, role: 'GUARDIAN' }),
    });
    assert.equal(assignSecond.status, 201);
    const secondRole = await assignSecond.json() as { id: string };

    // Duplicate role assignment rejected with 409.
    assert.equal((await request(`${institutionsApi}/roles`, {
      method: 'POST',
      headers: { ...adminALogin.headers, 'Content-Type': 'application/json' },
      body: JSON.stringify({ membershipId: fixtures.mStudent.id, role: 'GUARDIAN' }),
    })).status, 409);

    // Last Institution Admin cannot be removed.
    const adminRoleRecord = await database.membershipRole.findUnique({
      where: { membershipId_role: { membershipId: fixtures.mAdminA.id, role: 'INSTITUTION_ADMIN' } },
    });
    assert.ok(adminRoleRecord);
    assert.equal((await request(`${institutionsApi}/roles/${adminRoleRecord.id}`, {
      method: 'DELETE',
      headers: adminALogin.headers,
    })).status, 400);

    // Remove the extra GUARDIAN role so student remains purely STUDENT.
    assert.equal((await request(`${institutionsApi}/roles/${secondRole.id}`, {
      method: 'DELETE',
      headers: adminALogin.headers,
    })).status, 200);

    stage = 'registrar can execute authorized office action via UI form';
    const regHtml = await (await request(`${web}/institutions`, { headers: { Cookie: registrarLogin.cookie } })).text();
    assert.ok(regHtml.includes('Registrar') && regHtml.includes('Teacher'));
    const officeSubmit = await form(formById(regHtml, 'office-action-form'), '/institutions', {
      institutionId: fixtures.schoolA.id,
      action: 'Verify enrollment roster',
      notes: 'Confirmed by F016 registrar',
    }, registrarLogin.cookie);
    assert.equal(officeSubmit.status, 303);
    assert.equal(officeSubmit.headers.get('location'), '/institutions?office=executed');

    const regAfterHtml = await (await request(`${web}/institutions?office=executed`, {
      headers: { Cookie: registrarLogin.cookie },
    })).text();
    assert.ok(regAfterHtml.includes('Office action recorded for the selected institution.'));
    assert.ok(regAfterHtml.includes('Verify enrollment roster'));

    // Registrar can also add a campus in School A, but cannot manage roles or memberships (403).
    assert.equal((await request(`${institutionsApi}/campuses`, {
      method: 'POST',
      headers: { ...registrarLogin.headers, 'Content-Type': 'application/json' },
      body: JSON.stringify({ institutionId: fixtures.schoolA.id, code: 'REG1', name: 'Registrar Campus' }),
    })).status, 201);
    assert.equal((await request(`${institutionsApi}/roles`, {
      method: 'POST',
      headers: { ...registrarLogin.headers, 'Content-Type': 'application/json' },
      body: JSON.stringify({ membershipId: fixtures.mStudent.id, role: 'REGISTRAR' }),
    })).status, 403);

    stage = 'student and guardian cannot perform office action';
    const studentHtml = await (await request(`${web}/institutions`, { headers: { Cookie: studentLogin.cookie } })).text();
    assert.ok(studentHtml.includes('Restricted: your current roles do not permit office actions.'));
    assert.ok(!studentHtml.includes('id="office-action-form"'));

    for (const restricted of [studentLogin, guardianLogin]) {
      const deniedOffice = await request(`${institutionsApi}/office-actions`, {
        method: 'POST',
        headers: { ...restricted.headers, 'Content-Type': 'application/json' },
        body: JSON.stringify({ institutionId: fixtures.schoolA.id, action: 'Unauthorized office edit' }),
      });
      assert.equal(deniedOffice.status, 403);

      const deniedCampus = await request(`${institutionsApi}/campuses`, {
        method: 'POST',
        headers: { ...restricted.headers, 'Content-Type': 'application/json' },
        body: JSON.stringify({ institutionId: fixtures.schoolA.id, code: 'NOPE', name: 'Denied Campus' }),
      });
      assert.equal(deniedCampus.status, 403);
    }

    stage = 'admin from another institution (College B) cannot access School A office action or roles';
    const adminBHtml = await (await request(`${web}/institutions`, { headers: { Cookie: adminBLogin.cookie } })).text();
    assert.ok(!adminBHtml.includes(fixtures.schoolA.id) && !adminBHtml.includes(fixtures.schoolA.code));

    const crossOfficeApi = await request(`${institutionsApi}/office-actions`, {
      method: 'POST',
      headers: { ...adminBLogin.headers, 'Content-Type': 'application/json' },
      body: JSON.stringify({ institutionId: fixtures.schoolA.id, action: 'Cross-tenant action' }),
    });
    assert.equal(crossOfficeApi.status, 403);

    const crossOfficeForm = await form(formById(adminBHtml, 'office-action-form'), '/institutions', {
      institutionId: fixtures.schoolA.id,
      action: 'Cross-tenant form action',
      notes: '',
    }, adminBLogin.cookie);
    assert.equal(crossOfficeForm.status, 303);
    assert.equal(crossOfficeForm.headers.get('location'), '/institutions?office=forbidden');

    const crossRoleApi = await request(`${institutionsApi}/roles`, {
      method: 'POST',
      headers: { ...adminBLogin.headers, 'Content-Type': 'application/json' },
      body: JSON.stringify({ membershipId: fixtures.mStudent.id, role: 'REGISTRAR' }),
    });
    assert.equal(crossRoleApi.status, 403);

    assert.equal(await database.officeAction.count({ where: { institutionId: fixtures.schoolA.id } }), 1);

    await request(`${api}/logout`, { method: 'POST', headers: adminALogin.headers });
    await request(`${api}/logout`, { method: 'POST', headers: adminBLogin.headers });
    await request(`${api}/logout`, { method: 'POST', headers: registrarLogin.headers });
    await request(`${api}/logout`, { method: 'POST', headers: studentLogin.headers });
    await request(`${api}/logout`, { method: 'POST', headers: guardianLogin.headers });

    console.log('PASS: all 5 roles & multi-role assignments supported; registrar executed office action.');
    console.log('PASS: student, guardian, and other-institution admin denied (403) on server and restricted in UI.');
  } catch {
    console.error(`Roles verification failed at: ${stage}. Details suppressed.`);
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
      console.log('Removed only this run’s synthetic users, institutions, roles, office actions, campuses, memberships, and sessions.');
    } finally {
      await database.$disconnect();
    }
  }
}

main().catch(() => {
  console.error('Roles verification setup or cleanup failed; details suppressed.');
  process.exitCode = 1;
});
