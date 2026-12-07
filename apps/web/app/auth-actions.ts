'use server';

import { cookies, headers } from 'next/headers';
import { redirect } from 'next/navigation';
import { apiUrl, sessionCookie } from './auth';
import { INSTITUTION_ROLES, type InstitutionRole } from './roles';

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

const institutionCodePattern = /^[A-Z0-9][A-Z0-9_-]{1,23}$/;
const campusCodePattern = /^[A-Z0-9][A-Z0-9_-]{0,23}$/;
const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export async function createInstitution(formData: FormData) {
  await requireSameOrigin();
  const token = (await cookies()).get(sessionCookie)?.value;
  if (!token) redirect('/login');
  const target = formData.get('returnTo') === '/account' ? '/account' : '/institutions';
  const rawCode = formData.get('code');
  const rawName = formData.get('name');
  const type = formData.get('type');
  const code = typeof rawCode === 'string' ? rawCode.trim().toUpperCase() : '';
  const name = typeof rawName === 'string' ? rawName.trim() : '';
  if (!institutionCodePattern.test(code) || name.length < 2 || name.length > 80
    || (type !== 'SCHOOL' && type !== 'COLLEGE')) {
    redirect(`${target}?institutionCreated=invalid`);
  }
  let response: Response;
  try {
    response = await fetch(`${apiUrl()}/api/institutions`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ code, name, type }),
      cache: 'no-store',
      signal: AbortSignal.timeout(5000),
    });
  } catch { redirect(`${target}?institutionCreated=unavailable`); }
  if (response.status === 401) redirect('/login');
  if (response.status === 409) redirect(`${target}?institutionCreated=duplicate`);
  if (response.status === 400) redirect(`${target}?institutionCreated=invalid`);
  if (!response.ok) redirect(`${target}?institutionCreated=unavailable`);
  redirect(`${target}?institutionCreated=created&code=${encodeURIComponent(code)}`);
}

export async function addMembership(formData: FormData) {
  await requireSameOrigin();
  const token = (await cookies()).get(sessionCookie)?.value;
  if (!token) redirect('/login');
  const institutionId = formData.get('institutionId');
  const rawEmail = formData.get('email');
  const email = typeof rawEmail === 'string' ? rawEmail.trim().toLowerCase() : '';
  const selectedRoles = formData.getAll('roles').filter(
    (entry): entry is InstitutionRole => typeof entry === 'string' && INSTITUTION_ROLES.includes(entry as InstitutionRole),
  );
  if (typeof institutionId !== 'string' || institutionId.length !== 36
    || email.length > 254 || !emailPattern.test(email)) {
    redirect('/institutions?membership=invalid');
  }
  let response: Response;
  try {
    response = await fetch(`${apiUrl()}/api/institutions/memberships`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ institutionId, email, roles: [...new Set(selectedRoles)] }),
      cache: 'no-store',
      signal: AbortSignal.timeout(5000),
    });
  } catch { redirect('/institutions?membership=unavailable'); }
  if (response.status === 401) redirect('/login');
  if (response.status === 403) redirect('/institutions?membership=forbidden');
  if (response.status === 404) redirect('/institutions?membership=notfound');
  if (response.status === 409) redirect('/institutions?membership=duplicate');
  if (response.status === 400) redirect('/institutions?membership=invalid');
  if (!response.ok) redirect('/institutions?membership=unavailable');
  redirect('/institutions?membership=added');
}

export async function removeMembership(formData: FormData) {
  await requireSameOrigin();
  const token = (await cookies()).get(sessionCookie)?.value;
  if (!token) redirect('/login');
  const membershipId = formData.get('membershipId');
  if (typeof membershipId !== 'string' || membershipId.length !== 36) {
    redirect('/institutions?membership=invalid');
  }
  let response: Response;
  try {
    response = await fetch(`${apiUrl()}/api/institutions/memberships/${encodeURIComponent(membershipId)}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${token}` },
      cache: 'no-store',
      signal: AbortSignal.timeout(5000),
    });
  } catch { redirect('/institutions?membership=unavailable'); }
  if (response.status === 401) redirect('/login');
  if (response.status === 403) redirect('/institutions?membership=forbidden');
  if (response.status === 400) redirect('/institutions?membership=invalid');
  if (!response.ok) redirect('/institutions?membership=unavailable');
  redirect('/institutions?membership=removed');
}

export async function assignRole(formData: FormData) {
  await requireSameOrigin();
  const token = (await cookies()).get(sessionCookie)?.value;
  if (!token) redirect('/login');
  const membershipId = formData.get('membershipId');
  const role = formData.get('role');
  if (typeof membershipId !== 'string' || membershipId.length !== 36
    || typeof role !== 'string' || !INSTITUTION_ROLES.includes(role as InstitutionRole)) {
    redirect('/institutions?role=invalid');
  }
  let response: Response;
  try {
    response = await fetch(`${apiUrl()}/api/institutions/roles`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ membershipId, role }),
      cache: 'no-store',
      signal: AbortSignal.timeout(5000),
    });
  } catch { redirect('/institutions?role=unavailable'); }
  if (response.status === 401) redirect('/login');
  if (response.status === 403) redirect('/institutions?role=forbidden');
  if (response.status === 409) redirect('/institutions?role=duplicate');
  if (response.status === 400) redirect('/institutions?role=invalid');
  if (!response.ok) redirect('/institutions?role=unavailable');
  redirect('/institutions?role=assigned');
}

export async function removeRole(formData: FormData) {
  await requireSameOrigin();
  const token = (await cookies()).get(sessionCookie)?.value;
  if (!token) redirect('/login');
  const roleId = formData.get('roleId');
  if (typeof roleId !== 'string' || roleId.length !== 36) {
    redirect('/institutions?role=invalid');
  }
  let response: Response;
  try {
    response = await fetch(`${apiUrl()}/api/institutions/roles/${encodeURIComponent(roleId)}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${token}` },
      cache: 'no-store',
      signal: AbortSignal.timeout(5000),
    });
  } catch { redirect('/institutions?role=unavailable'); }
  if (response.status === 401) redirect('/login');
  if (response.status === 403) redirect('/institutions?role=forbidden');
  if (response.status === 400) redirect('/institutions?role=lastadmin');
  if (!response.ok) redirect('/institutions?role=unavailable');
  redirect('/institutions?role=removed');
}

export async function executeOfficeAction(formData: FormData) {
  await requireSameOrigin();
  const token = (await cookies()).get(sessionCookie)?.value;
  if (!token) redirect('/login');
  const institutionId = formData.get('institutionId');
  const rawAction = formData.get('action');
  const rawNotes = formData.get('notes');
  const action = typeof rawAction === 'string' ? rawAction.trim() : '';
  const notes = typeof rawNotes === 'string' ? rawNotes.trim() : '';
  if (typeof institutionId !== 'string' || institutionId.length !== 36
    || action.length < 2 || action.length > 80 || notes.length > 240) {
    redirect('/institutions?office=invalid');
  }
  let response: Response;
  try {
    response = await fetch(`${apiUrl()}/api/institutions/office-actions`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ institutionId, action, notes: notes || null }),
      cache: 'no-store',
      signal: AbortSignal.timeout(5000),
    });
  } catch { redirect('/institutions?office=unavailable'); }
  if (response.status === 401) redirect('/login');
  if (response.status === 403) redirect('/institutions?office=forbidden');
  if (response.status === 400) redirect('/institutions?office=invalid');
  if (!response.ok) redirect('/institutions?office=unavailable');
  redirect('/institutions?office=executed');
}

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
