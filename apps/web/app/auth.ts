import 'server-only';
import { cookies } from 'next/headers';

export const sessionCookie = 'school_session';
export const apiUrl = () => process.env.API_URL ?? 'http://127.0.0.1:3001';
export type Account = { id: string; name: string; email: string };

export async function currentAccount(): Promise<Account | null> {
  const token = (await cookies()).get(sessionCookie)?.value;
  if (!token) return null;
  const response = await fetch(`${apiUrl()}/api/auth/me`, {
    headers: { Authorization: `Bearer ${token}` }, cache: 'no-store',
    signal: AbortSignal.timeout(5000),
  });
  if (response.status === 401) return null;
  if (!response.ok) throw new Error('Account service unavailable.');
  return response.json();
}
