import assert from 'node:assert/strict';
import { randomBytes, randomUUID } from 'node:crypto';
import { createDatabase } from '../src/database';
import { hashPassword } from '../src/auth/password';
import { tokenHash } from '../src/auth/auth.service';
import { api, web, request, form } from './test-http';

const institutionsApi = 'http://127.0.0.1:3001/api/institutions';
type Context = { institutions: { id: string; code: string }[]; activeInstitution: { id: string } | null };
type Login = { cookie: string; headers: { Authorization: string }; token: string };

async function signIn(email: string, password: string): Promise<Login> {
  const page = await request(`${web}/login`);
  const response = await form(await page.text(), '/login', { email, password });
  assert.equal(response.status, 303);
  assert.equal(response.headers.get('location'), '/account');
  const cookie = /school_session=([a-f0-9]{64})/.exec(response.headers.get('set-cookie') ?? '');
  assert.ok(cookie);
  return { cookie: cookie[0], headers: { Authorization: `Bearer ${cookie[1]}` }, token: cookie[1] };
}

async function context(login: Login): Promise<Context> {
  const response = await request(`${institutionsApi}/context`, { headers: login.headers });
  assert.equal(response.status, 200);
  assert.equal(response.headers.get('cache-control'), 'no-store');
  return response.json();
}

async function account(login: Login) {
  const response = await request(`${web}/account`, { headers: { Cookie: login.cookie } });
  assert.equal(response.status, 200);
  return response.text();
}

function selector(html: string) {
  const match = /<form\b[^>]*id="institution-selector"[^>]*>[\s\S]*?<\/form>/.exec(html)?.[0];
  assert.ok(match, 'Institution selection form must be rendered');
  return match;
}

function formById(html: string, id: string) {
  const match = new RegExp(`<form\\b[^>]*id="${id}"[^>]*>[\\s\\S]*?<\\/form>`).exec(html)?.[0];
  assert.ok(match, `Form #${id} must be rendered`);
  return match;
}

async function selectApi(login: Login, body: unknown) {
  return request(`${institutionsApi}/active`, {
    method: 'POST', headers: { ...login.headers, 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
}

async function main() {
  const database = createDatabase();
  const prefix = `F005-${randomUUID()}`;
  const password = randomBytes(24).toString('base64url');
  let userIds: string[] = [];
  let institutionIds: string[] = [];
  let stage = 'fixture setup';
  try {
    const passwordHash = await hashPassword(password);
    const fixtures = await database.$transaction(async (tx) => {
      const school = await tx.institution.create({ data: { code: `${prefix}-SCHOOL`, name: 'F005 Synthetic School', type: 'SCHOOL' } });
      const college = await tx.institution.create({ data: { code: `${prefix}-COLLEGE`, name: 'F005 Synthetic College', type: 'COLLEGE' } });
      const dual = await tx.user.create({ data: { email: `${prefix.toLowerCase()}-dual@example.test`, name: 'F005 Dual Member', passwordHash } });
      const single = await tx.user.create({ data: { email: `${prefix.toLowerCase()}-single@example.test`, name: 'F005 Single Member', passwordHash } });
      const dualSchool = await tx.membership.create({ data: { userId: dual.id, institutionId: school.id } });
      const dualCollege = await tx.membership.create({ data: { userId: dual.id, institutionId: college.id } });
      const singleSchool = await tx.membership.create({ data: { userId: single.id, institutionId: school.id } });
      return { school, college, dual, single, dualSchool, dualCollege, singleSchool };
    });
    userIds = [fixtures.dual.id, fixtures.single.id];
    institutionIds = [fixtures.school.id, fixtures.college.id];

    stage = 'membership uniqueness';
    let duplicateRejected = false;
    try {
      await database.membership.create({ data: { userId: fixtures.dual.id, institutionId: fixtures.school.id } });
    } catch (error: unknown) {
      duplicateRejected = typeof error === 'object' && error !== null && 'code' in error && error.code === 'P2002';
    }
    assert.ok(duplicateRejected);

    stage = 'sign-in and identity separation';
    const dual = await signIn(fixtures.dual.email, password);
    const single = await signIn(fixtures.single.email, password);
    const identityBefore = await (await request(`${api}/me`, { headers: dual.headers })).json();
    assert.equal((await context(dual)).institutions.length, 2);
    assert.equal((await context(dual)).activeInstitution, null);
    assert.deepEqual((await context(single)).institutions.map((item) => item.id), [fixtures.school.id]);
    const singleHtml = await account(single);
    assert.ok(!singleHtml.includes(fixtures.college.id) && !singleHtml.includes(fixtures.college.code));

    stage = 'switching both institutions through real web forms';
    for (const institution of [fixtures.school, fixtures.college, fixtures.school]) {
      const response = await form(selector(await account(dual)), '/account', { institutionId: institution.id }, dual.cookie);
      assert.equal(response.status, 303);
      assert.equal(response.headers.get('location'), '/account?institution=updated');
      assert.equal((await context(dual)).activeInstitution?.id, institution.id);
      const refreshed = await account(dual);
      assert.ok(refreshed.includes(`Current institution: ${institution.name} (${institution.code})`));
      const selectedOption = selector(refreshed).match(/<option\b[^>]*>/g)
        ?.find((option) => option.includes(`value="${institution.id}"`));
      assert.ok(selectedOption && /\bselected(?:=|\s|>)/.test(selectedOption));
    }
    assert.deepEqual(await (await request(`${api}/me`, { headers: dual.headers })).json(), identityBefore);
    assert.deepEqual(await database.user.findUnique({ where: { id: fixtures.dual.id } }), fixtures.dual);

    stage = 'session-specific selection';
    const secondDualSession = await signIn(fixtures.dual.email, password);
    assert.equal((await context(secondDualSession)).activeInstitution, null);
    assert.equal((await selectApi(secondDualSession, { institutionId: fixtures.college.id })).status, 200);
    assert.equal((await context(dual)).activeInstitution?.id, fixtures.school.id);

    stage = 'single-membership request tampering';
    assert.equal((await selectApi(single, { institutionId: fixtures.school.id })).status, 200);
    const original = await database.session.findUnique({ where: { tokenHash: tokenHash(single.token) } });
    for (const institutionId of [fixtures.college.id, randomUUID()]) {
      const forbidden = await selectApi(single, { institutionId, userId: fixtures.dual.id, membershipId: fixtures.dualCollege.id });
      assert.equal(forbidden.status, 403);
    }
    const tamperedForm = await form(selector(await account(single)), '/account', {
      institutionId: fixtures.college.id, userId: fixtures.dual.id,
    }, single.cookie);
    assert.equal(tamperedForm.status, 303);
    assert.equal(tamperedForm.headers.get('location'), '/account?institution=forbidden');
    const errorPage = await request(`${web}/account?institution=forbidden`, { headers: { Cookie: single.cookie } });
    assert.ok((await errorPage.text()).includes('You do not have access to that institution.'));
    assert.deepEqual(await database.session.findUnique({ where: { tokenHash: tokenHash(single.token) } }), original);
    assert.equal((await context(single)).activeInstitution?.id, fixtures.school.id);

    stage = 'authentication, validation, and CSRF';
    assert.equal((await request(`${institutionsApi}/context`)).status, 401);
    assert.equal((await request(`${institutionsApi}/active`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ institutionId: fixtures.school.id }),
    })).status, 401);
    assert.equal((await selectApi(single, { institutionId: 'invalid' })).status, 400);
    const csrf = await form(selector(await account(dual)), '/account', { institutionId: fixtures.college.id }, dual.cookie, 'https://untrusted.example');
    assert.ok(csrf.status >= 400);
    assert.equal((await context(dual)).activeInstitution?.id, fixtures.school.id);
    const forgedHeaders = { ...single.headers, 'X-Institution-Id': fixtures.college.id, 'X-User-Id': fixtures.dual.id };
    const forgedContext = await request(`${institutionsApi}/context?institutionId=${fixtures.college.id}&userId=${fixtures.dual.id}`, { headers: forgedHeaders });
    const scoped = await forgedContext.json() as Context;
    assert.deepEqual(scoped.institutions.map((item) => item.id), [fixtures.school.id]);
    assert.equal(scoped.activeInstitution?.id, fixtures.school.id);

    stage = 'membership removal and zero-membership account';
    await database.membership.delete({ where: { id: fixtures.singleSchool.id } });
    assert.deepEqual(await context(single), { institutions: [], activeInstitution: null });
    assert.equal((await selectApi(single, { institutionId: fixtures.school.id })).status, 403);
    stage = 'zero-membership user creates institution and switches via UI';
    const emptyPage = await account(single);
    assert.ok(emptyPage.includes('You do not have any institution memberships yet.'));
    assert.ok(emptyPage.includes(fixtures.single.email));
    assert.equal((await database.session.findUnique({ where: { tokenHash: tokenHash(single.token) } }))?.activeMembershipId, null);

    const createdCode = `F015-${randomUUID().slice(0, 8).toUpperCase()}-COL`;
    const uiCreate = await form(formById(emptyPage, 'add-institution-form'), '/account', {
      returnTo: '/account',
      type: 'COLLEGE',
      code: createdCode,
      name: 'F015 UI Created College',
    }, single.cookie);
    assert.equal(uiCreate.status, 303);
    assert.equal(uiCreate.headers.get('location'), `/account?institutionCreated=created&code=${encodeURIComponent(createdCode)}`);
    const createdInst = await database.institution.findUnique({ where: { code: createdCode } });
    assert.ok(createdInst);
    institutionIds.push(createdInst.id);

    const singleAfterCreate = await account(single);
    assert.ok(singleAfterCreate.includes(createdCode));
    const selectCreated = await form(selector(singleAfterCreate), '/account', { institutionId: createdInst.id }, single.cookie);
    assert.equal(selectCreated.status, 303);
    assert.equal(selectCreated.headers.get('location'), '/account?institution=updated');
    assert.equal((await context(single)).activeInstitution?.id, createdInst.id);

    // Duplicate institution code cannot be used to attach to an existing institution.
    const exactDup = await form(formById(singleAfterCreate, 'add-institution-form'), '/account', {
      returnTo: '/account',
      type: 'COLLEGE',
      code: createdCode,
      name: 'Duplicate Created Code',
    }, single.cookie);
    assert.equal(exactDup.status, 303);
    assert.equal(exactDup.headers.get('location'), '/account?institutionCreated=duplicate');

    stage = 'granting and removing membership in UI with server authorization';
    const instPage = await (await request(`${web}/institutions`, { headers: { Cookie: single.cookie } })).text();
    const grantForm = formById(instPage, 'add-membership-form');
    const forgedGrant = await form(grantForm, '/institutions', {
      institutionId: fixtures.college.id,
      email: fixtures.single.email,
    }, single.cookie);
    assert.equal(forgedGrant.status, 303);
    assert.equal(forgedGrant.headers.get('location'), '/institutions?membership=forbidden');

    const validGrant = await form(grantForm, '/institutions', {
      institutionId: createdInst.id,
      email: fixtures.dual.email,
    }, single.cookie);
    assert.equal(validGrant.status, 303);
    assert.equal(validGrant.headers.get('location'), '/institutions?membership=added');
    assert.ok((await context(dual)).institutions.some((item) => item.id === createdInst.id));

    const singleCreatedMembership = await database.membership.findUnique({
      where: { userId_institutionId: { userId: fixtures.single.id, institutionId: createdInst.id } },
    });
    assert.ok(singleCreatedMembership);
    assert.equal((await request(`${institutionsApi}/memberships/${singleCreatedMembership.id}`, {
      method: 'DELETE',
      headers: dual.headers,
    })).status, 403);

    const dualMemberRecord = await database.membership.findUnique({
      where: { userId_institutionId: { userId: fixtures.dual.id, institutionId: createdInst.id } },
    });
    assert.ok(dualMemberRecord);
    assert.equal((await request(`${institutionsApi}/memberships/${dualMemberRecord.id}`, {
      method: 'DELETE',
      headers: single.headers,
    })).status, 200);

    stage = 'logout invalidates institution access';
    assert.equal((await request(`${api}/logout`, { method: 'POST', headers: dual.headers })).status, 204);
    assert.equal((await request(`${institutionsApi}/context`, { headers: dual.headers })).status, 401);
    assert.equal((await selectApi(dual, { institutionId: fixtures.college.id })).status, 401);
    console.log('PASS: dual-member web switching and refresh; session isolation; unchanged account identity.');
    console.log('PASS: Add institution, membership grant/removal, and single-member API/form/header/query tampering denied.');
  } catch {
    console.error(`Membership verification failed at: ${stage}. Details suppressed.`);
    process.exitCode = 1;
  } finally {
    try {
      if (userIds.length) await database.user.deleteMany({ where: { id: { in: userIds } } });
      if (institutionIds.length) await database.institution.deleteMany({ where: { id: { in: institutionIds } } });
      assert.equal(await database.membership.count({ where: { userId: { in: userIds } } }), 0);
      assert.equal(await database.session.count({ where: { userId: { in: userIds } } }), 0);
      console.log('Removed only this run’s synthetic users, institutions, memberships, and sessions.');
    } finally { await database.$disconnect(); }
  }
}
main().catch(() => { console.error('Membership test setup or cleanup failed; details suppressed.'); process.exitCode = 1; });
