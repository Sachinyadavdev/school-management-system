import assert from 'node:assert/strict';
import { randomBytes, randomUUID } from 'node:crypto';
import { createDatabase } from '../src/database';
import { hashPassword, verifyPassword } from '../src/auth/password';
import { tokenHash } from '../src/auth/auth.service';
import { api, web, request, form } from './test-http';

async function main() {
  const database = createDatabase();
  const email = `f004-${randomUUID()}@example.test`;
  const password = randomBytes(24).toString('base64url');
  let createdId: string | undefined;
  let stage = 'fixture setup';
  try {
    const passwordHash = await hashPassword(password);
    assert.notEqual(passwordHash, await hashPassword(password));
    assert.ok(await verifyPassword(password, passwordHash));
    assert.equal(await verifyPassword('wrong-password', passwordHash), false);
    const user = await database.user.create({ data: { email, name: 'F004 Synthetic Demo', passwordHash } });
    createdId = user.id;

    stage = 'anonymous and invalid credentials';
    const anonymous = await request(`${web}/account`);
    assert.equal(anonymous.status, 307);
    assert.equal(anonymous.headers.get('location'), '/login');
    assert.equal((await request(`${api}/me`)).status, 401);
    const loginPage = await request(`${web}/login`);
    assert.equal(loginPage.status, 200);
    const loginHtml = await loginPage.text();
    const badLogin = await form(loginHtml, '/login', { email, password: 'incorrect' });
    assert.equal(badLogin.status, 303);
    assert.equal(badLogin.headers.get('location'), '/login?error=invalid');
    assert.equal(badLogin.headers.get('set-cookie'), null);

    stage = 'login and cookie';
    const login = await form(loginHtml, '/login', { email: email.toUpperCase(), password });
    assert.equal(login.status, 303);
    assert.equal(login.headers.get('location'), '/account');
    const cookieHeader = login.headers.get('set-cookie') ?? '';
    assert.match(cookieHeader, /HttpOnly/i);
    assert.match(cookieHeader, /SameSite=lax/i);
    assert.match(cookieHeader, /Max-Age=28800/i);
    const cookie = /school_session=([a-f0-9]{64})/.exec(cookieHeader);
    assert.ok(cookie);
    const authorization = { Authorization: `Bearer ${cookie[1]}` };
    const savedSession = await database.session.findUnique({ where: { tokenHash: tokenHash(cookie[1]) } });
    assert.equal(savedSession?.userId, createdId);
    assert.notEqual(savedSession?.tokenHash, cookie[1]);
    const me = await request(`${api}/me?userId=another-user`, { headers: authorization });
    assert.deepEqual(await me.json(), { id: user.id, name: user.name, email });

    stage = 'signed-in login navigation';
    for (const path of ['/login', '/login?error=invalid', '/login?signedOut=1']) {
      const signedInLogin = await request(`${web}${path}`, { headers: { Cookie: cookie[0] } });
      assert.equal(signedInLogin.status, 307);
      assert.equal(signedInLogin.headers.get('location'), '/account');
    }
    const signedInHome = await request(web, { headers: { Cookie: cookie[0] } });
    const signedInHomeHtml = await signedInHome.text();
    assert.ok(!/<a\b[^>]*href="\/login"/.test(signedInHomeHtml));
    assert.ok(/<a\b[^>]*href="\/account"/.test(signedInHomeHtml));

    stage = 'protected page and refresh';
    let accountHtml = '';
    for (let refresh = 0; refresh < 2; refresh++) {
      const account = await request(`${web}/account`, { headers: { Cookie: cookie[0] } });
      assert.equal(account.status, 200);
      assert.match(account.headers.get('cache-control') ?? '', /no-store/);
      accountHtml = await account.text();
      assert.ok(accountHtml.includes('Your account') && accountHtml.includes(email));
      assert.ok(!accountHtml.includes(passwordHash) && !accountHtml.includes(cookie[1]));
    }

    stage = 'cross-origin logout rejection';
    const csrf = await form(accountHtml, '/account', {}, cookie[0], 'https://untrusted.example');
    assert.ok(csrf.status >= 400);
    assert.equal((await request(`${api}/me`, { headers: authorization })).status, 200);

    stage = 'logout and replay denial';
    const logout = await form(accountHtml, '/account', {}, cookie[0]);
    assert.equal(logout.status, 303);
    assert.equal(logout.headers.get('location'), '/login?signedOut=1');
    assert.match(logout.headers.get('set-cookie') ?? '', /school_session=;/);
    assert.equal((await request(`${api}/me`, { headers: authorization })).status, 401);
    const replayHeaders: Record<string, string>[] = [{}, { Cookie: cookie[0] }];
    for (const headers of replayHeaders) {
      const denied = await request(`${web}/account`, { headers });
      assert.equal(denied.status, 307);
      assert.equal(denied.headers.get('location'), '/login');
    }
    assert.equal(await database.session.count({ where: { userId: createdId } }), 0);

    stage = 'signed-out login navigation';
    const signedOutLogin = await request(`${web}/login`, { headers: { Cookie: cookie[0] } });
    assert.equal(signedOutLogin.status, 200);
    assert.ok((await signedOutLogin.text()).includes('name="password"'));
    const signedOutHome = await request(web);
    const signedOutHomeHtml = await signedOutHome.text();
    assert.ok(/<a\b[^>]*href="\/login"/.test(signedOutHomeHtml));
    assert.ok(!/<a\b[^>]*href="\/account"/.test(signedOutHomeHtml));

    stage = 'expired and forged sessions';
    const expiredToken = randomBytes(32).toString('hex');
    await database.session.create({ data: {
      userId: createdId, tokenHash: tokenHash(expiredToken), expiresAt: new Date(Date.now() - 1000),
    } });
    for (const token of [expiredToken, randomBytes(32).toString('hex')]) {
      assert.equal((await request(`${api}/me`, { headers: { Authorization: `Bearer ${token}` } })).status, 401);
      const invalidSessionLogin = await request(`${web}/login`, { headers: { Cookie: `school_session=${token}` } });
      assert.equal(invalidSessionLogin.status, 200);
      assert.ok((await invalidSessionLogin.text()).includes('name="password"'));
    }
    stage = 'login throttling';
    const missingEmail = `missing-${randomUUID()}@example.test`;
    for (let attempt = 0; attempt < 11; attempt++) {
      const result = await request(`${api}/login`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: missingEmail, password }),
      });
      assert.equal(result.status, attempt < 10 ? 401 : 429);
    }
    console.log('PASS: password hashing; login; signed-in login redirect/navigation; account refresh; logout; signed-out form; replay/expiry denial; CSRF rejection; throttling.');
  } catch {
    console.error(`Authentication verification failed at: ${stage}. Details suppressed.`);
    process.exitCode = 1;
  } finally {
    if (createdId) {
      await database.user.deleteMany({ where: { id: createdId, email } });
      assert.equal(await database.session.count({ where: { userId: createdId } }), 0);
      console.log('Removed only this run’s synthetic user and sessions.');
    }
    await database.$disconnect();
  }
}
main().catch(() => { console.error('Authentication test setup or cleanup failed; details suppressed.'); process.exitCode = 1; });
