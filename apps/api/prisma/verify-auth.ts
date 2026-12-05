import assert from 'node:assert/strict';
import { randomBytes, randomUUID } from 'node:crypto';
import { createDatabase } from '../src/database';
import { hashPassword, verifyPassword } from '../src/auth/password';
import { tokenHash } from '../src/auth/auth.service';

const web = 'http://127.0.0.1:3000';
const api = 'http://127.0.0.1:3001/api/auth';
const request = (url: string, options: RequestInit = {}) => fetch(url, {
  ...options, redirect: 'manual', signal: AbortSignal.timeout(20000),
});

async function form(html: string, path: string, fields: Record<string, string>, cookie?: string, origin = web) {
  const action = /name="(\$ACTION_ID_[^"]+)"/.exec(html)?.[1];
  assert.ok(action, 'Server action form must be rendered');
  const body = new FormData();
  body.set(action, '');
  for (const [name, value] of Object.entries(fields)) body.set(name, value);
  return request(`${web}${path}`, {
    method: 'POST', body, headers: { Origin: origin, ...(cookie ? { Cookie: cookie } : {}) },
  });
}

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

    stage = 'expired and forged sessions';
    const expiredToken = randomBytes(32).toString('hex');
    await database.session.create({ data: {
      userId: createdId, tokenHash: tokenHash(expiredToken), expiresAt: new Date(Date.now() - 1000),
    } });
    for (const token of [expiredToken, randomBytes(32).toString('hex')]) {
      assert.equal((await request(`${api}/me`, { headers: { Authorization: `Bearer ${token}` } })).status, 401);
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
    console.log('PASS: password hashing; login; cookie flags; account refresh; logout; replay/expiry denial; CSRF rejection; throttling.');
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
