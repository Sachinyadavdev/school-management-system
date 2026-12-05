'use server';

import { cookies, headers } from 'next/headers';
import { redirect } from 'next/navigation';
import { apiUrl, sessionCookie } from './auth';

async function requireSameOrigin() {
  const request = await headers();
  const origin = request.get('origin');
  const host = request.get('host');
  // Also reject a missing Origin; do not loosen checks through forwarded headers.
  if (!origin || new URL(origin).host !== host) throw new Error('Invalid request origin.');
}

export async function login(formData: FormData) {
  await requireSameOrigin();
  const email = formData.get('email');
  const password = formData.get('password');
  if (typeof email !== 'string' || typeof password !== 'string'
    || email.length > 254 || password.length > 128) redirect('/login?error=invalid');
  let response: Response;
  try {
    response = await fetch(`${apiUrl()}/api/auth/login`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password }), cache: 'no-store',
      signal: AbortSignal.timeout(10000),
    });
  } catch { redirect('/login?error=unavailable'); }
  if (response.status === 401) redirect('/login?error=invalid');
  if (response.status === 429) redirect('/login?error=limited');
  if (!response.ok) redirect('/login?error=unavailable');
  const { token, expiresIn } = await response.json();
  (await cookies()).set(sessionCookie, token, {
    httpOnly: true, secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax', path: '/', maxAge: expiresIn,
  });
  redirect('/account');
}

export async function logout() {
  await requireSameOrigin();
  const cookieStore = await cookies();
  const token = cookieStore.get(sessionCookie)?.value;
  if (token) {
    let revoked = false;
    try {
      const response = await fetch(`${apiUrl()}/api/auth/logout`, {
        method: 'POST', headers: { Authorization: `Bearer ${token}` },
        cache: 'no-store', signal: AbortSignal.timeout(5000),
      });
      revoked = response.ok;
    } catch { /* Keep the cookie so revocation can be retried. */ }
    if (!revoked) redirect('/account?error=logout');
  }
  cookieStore.delete(sessionCookie);
  redirect('/login?signedOut=1');
}

export async function selectInstitution(formData: FormData) {
  await requireSameOrigin();
  const token = (await cookies()).get(sessionCookie)?.value;
  if (!token) redirect('/login');
  const target = formData.get('returnTo') === '/institutions' ? '/institutions' : '/account';
  const institutionId = formData.get('institutionId');
  if (typeof institutionId !== 'string' || institutionId.length !== 36) redirect(`${target}?institution=invalid`);
  let response: Response;
  try {
    response = await fetch(`${apiUrl()}/api/institutions/active`, {
      method: 'POST', headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ institutionId }), cache: 'no-store', signal: AbortSignal.timeout(5000),
    });
  } catch { redirect(`${target}?institution=unavailable`); }
  if (response.status === 401) redirect('/login');
  if (response.status === 403) redirect(`${target}?institution=forbidden`);
  if (response.status === 400) redirect(`${target}?institution=invalid`);
  if (!response.ok) redirect(`${target}?institution=unavailable`);
  redirect(`${target}?institution=updated`);
}

const campusCodePattern = /^[A-Z0-9][A-Z0-9_-]{0,23}$/;

export async function createCampus(formData: FormData) {
  await requireSameOrigin();
  const token = (await cookies()).get(sessionCookie)?.value;
  if (!token) redirect('/login');
  const institutionId = formData.get('institutionId');
  const rawCode = formData.get('code');
  const rawName = formData.get('name');
  const code = typeof rawCode === 'string' ? rawCode.trim().toUpperCase() : '';
  const name = typeof rawName === 'string' ? rawName.trim() : '';
  if (typeof institutionId !== 'string' || institutionId.length !== 36
    || !campusCodePattern.test(code) || name.length < 2 || name.length > 80) {
    redirect('/institutions?campus=invalid');
  }
  let response: Response;
  try {
    response = await fetch(`${apiUrl()}/api/institutions/campuses`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ institutionId, code, name }),
      cache: 'no-store',
      signal: AbortSignal.timeout(5000),
    });
  } catch { redirect('/institutions?campus=unavailable'); }
  if (response.status === 401) redirect('/login');
  if (response.status === 403) redirect('/institutions?campus=forbidden');
  if (response.status === 409) redirect('/institutions?campus=duplicate');
  if (response.status === 400) redirect('/institutions?campus=invalid');
  if (!response.ok) redirect('/institutions?campus=unavailable');
  redirect(`/institutions?campus=created&code=${encodeURIComponent(code)}`);
}
