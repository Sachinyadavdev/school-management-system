import 'server-only';
import { cookies } from 'next/headers';

export const sessionCookie = 'school_session';
export const apiUrl = () => process.env.API_URL ?? 'http://127.0.0.1:3001';
export type Account = { id: string; name: string; email: string };
export type Institution = { id: string; code: string; name: string; type: 'SCHOOL' | 'COLLEGE' };
export type InstitutionContext = { institutions: Institution[]; activeInstitution: Institution | null };
export type Campus = { id: string; code: string; name: string; createdAt: string };
export type InstitutionMember = { id: string; userId: string; name: string; email: string; createdAt: string };
export type InstitutionDirectoryItem = Institution & { campuses: Campus[]; memberships: InstitutionMember[] };
export type InstitutionDirectory = { institutions: InstitutionDirectoryItem[]; activeInstitutionId: string | null };

async function authenticatedGet<T>(path: string): Promise<T | null> {
  const token = (await cookies()).get(sessionCookie)?.value;
  if (!token) return null;
  const response = await fetch(`${apiUrl()}${path}`, {
    headers: { Authorization: `Bearer ${token}` }, cache: 'no-store',
    signal: AbortSignal.timeout(5000),
  });
  if (response.status === 401) return null;
  if (!response.ok) throw new Error('Account service unavailable.');
  return response.json();
}

export const currentAccount = () => authenticatedGet<Account>('/api/auth/me');
export const currentInstitutionContext = () => authenticatedGet<InstitutionContext>('/api/institutions/context');
export const currentInstitutionDirectory = () => authenticatedGet<InstitutionDirectory>('/api/institutions/directory');
