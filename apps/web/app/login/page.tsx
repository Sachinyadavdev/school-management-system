import Link from 'next/link';
import { redirect } from 'next/navigation';
import { login } from '../auth-actions';
import { currentAccount } from '../auth';

export default async function Login({ searchParams }: {
  searchParams: Promise<{ error?: string; signedOut?: string }>;
}) {
  let account;
  try { account = await currentAccount(); } catch {
    return (
      <main>
        <header className="topbar">
          <Link href="/" className="brand">
            <span className="brand-mark" aria-hidden="true">SC</span>
            <span>School &amp; College</span>
          </Link>
          <nav aria-label="Account">
            <Link href="/">Home</Link>
          </nav>
        </header>
        <section className="auth-wrap">
          <h1>Sign-in unavailable</h1>
          <p role="alert" className="alert alert-danger">We cannot check your session right now. Please try again.</p>
          <Link href="/login" className="btn-link">Try again</Link>
        </section>
      </main>
    );
  }
  if (account) redirect('/account');
  const params = await searchParams;
  const message = params.error === 'invalid' ? 'Invalid email or password.'
    : params.error === 'limited' ? 'Too many sign-in attempts. Please try again later.'
    : params.error ? 'Sign-in is temporarily unavailable. Please try again.' : null;
  return (
    <main>
      <header className="topbar">
        <Link href="/" className="brand">
          <span className="brand-mark" aria-hidden="true">SC</span>
          <span>School &amp; College</span>
        </Link>
        <nav aria-label="Account">
          <Link href="/">Home</Link>
          <Link href="/login" aria-current="page">Sign in</Link>
        </nav>
      </header>

      <section className="auth-wrap">
        <p className="eyebrow">AUTHENTICATION</p>
        <h1>Sign in</h1>
        <p className="intro" style={{ marginBottom: 20 }}>
          Access your School and College Management System account.
        </p>
        {message && <p role="alert" className="alert alert-danger">{message}</p>}
        {params.signedOut === '1' && <p role="status" className="alert alert-success">You have signed out.</p>}
        <form action={login} className="auth-form">
          <div className="field">
            <label htmlFor="email">Email</label>
            <input id="email" name="email" type="email" autoComplete="username" maxLength={254} required />
          </div>
          <div className="field">
            <label htmlFor="password">Password</label>
            <input id="password" name="password" type="password" autoComplete="current-password" maxLength={128} required />
          </div>
          <button type="submit">Sign in</button>
        </form>
      </section>
    </main>
  );
}
