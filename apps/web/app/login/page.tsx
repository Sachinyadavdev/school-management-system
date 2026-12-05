import Link from 'next/link';
import { redirect } from 'next/navigation';
import { login } from '../auth-actions';
import { currentAccount } from '../auth';

export default async function Login({ searchParams }: {
  searchParams: Promise<{ error?: string; signedOut?: string }>;
}) {
  let account;
  try { account = await currentAccount(); } catch {
    return <main>
      <Link href="/">Home</Link>
      <h1>Sign-in unavailable</h1>
      <p role="alert">We cannot check your session right now. Please try again.</p>
      <Link href="/login">Try again</Link>
    </main>;
  }
  if (account) redirect('/account');
  const params = await searchParams;
  const message = params.error === 'invalid' ? 'Invalid email or password.'
    : params.error === 'limited' ? 'Too many sign-in attempts. Please try again later.'
    : params.error ? 'Sign-in is temporarily unavailable. Please try again.' : null;
  return <main>
    <Link href="/">Home</Link>
    <h1>Sign in</h1>
    <p className="intro">Access your School and College Management System account.</p>
    <section>
      {message && <p role="alert" className="unavailable">{message}</p>}
      {params.signedOut === '1' && <p role="status">You have signed out.</p>}
      <form action={login} className="auth-form">
        <label htmlFor="email">Email</label>
        <input id="email" name="email" type="email" autoComplete="username" maxLength={254} required />
        <label htmlFor="password">Password</label>
        <input id="password" name="password" type="password" autoComplete="current-password" maxLength={128} required />
        <button type="submit">Sign in</button>
      </form>
    </section>
  </main>;
}
