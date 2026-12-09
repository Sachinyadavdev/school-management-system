import Link from 'next/link';
import { redirect } from 'next/navigation';
import { login } from '../auth-actions';
import { currentAccount } from '../auth';
import { SiteFooter } from '../site-footer';
import { SiteHeader } from '../site-header';
import { LoginSubmitButton, PasswordInput } from './login-controls';

export default async function Login({ searchParams }: {
  searchParams: Promise<{ error?: string; signedOut?: string }>;
}) {
  let account;
  try {
    account = await currentAccount();
  } catch {
    return (
      <main>
        <SiteHeader activePath="/login" account={null} />
        <div className="auth-stage">
          <section className="auth-card auth-card-solo" aria-labelledby="login-unavailable-title">
            <p className="eyebrow">AUTHENTICATION</p>
            <h1 id="login-unavailable-title">Sign-in unavailable</h1>
            <p role="alert" className="alert alert-danger auth-alert-error">
              We cannot check your session right now. Please try again.
            </p>
            <div className="actions-row">
              <Link href="/login" className="btn-link">Try again</Link>
              <Link href="/" className="btn-link btn-link-secondary">Back to home</Link>
            </div>
          </section>
        </div>
        <SiteFooter signedIn={false} />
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
      <SiteHeader activePath="/login" account={null} />

      <div className="auth-stage">
        <div className="auth-shell">
          <aside className="auth-showcase" aria-label="Workspace overview">
            <div className="auth-orb auth-orb-1" aria-hidden="true" />
            <div className="auth-orb auth-orb-2" aria-hidden="true" />
            <div className="auth-grid-overlay" aria-hidden="true" />

            <div className="auth-showcase-inner">
              <div className="auth-live-pill">
                <span className="auth-live-dot" aria-hidden="true" />
                <span>Protected Institutional Access</span>
              </div>

              <h2 className="auth-showcase-title">
                One workspace for schools, colleges, and multi-campus teams.
              </h2>
              <p className="auth-showcase-copy">
                Sign in with your institution account to switch campuses, manage academic records,
                and work within server-enforced role permissions.
              </p>

              <ul className="auth-highlights">
                <li className="auth-highlight-item" style={{ animationDelay: '120ms' }}>
                  <span className="auth-highlight-icon" aria-hidden="true">
                    <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.75" width="18" height="18">
                      <path d="M10 2.5 16.5 5v4.6c0 3.9-2.7 7.1-6.5 7.9-3.8-.8-6.5-4-6.5-7.9V5L10 2.5Z" strokeLinejoin="round" />
                      <path d="m7.3 10.2 1.9 1.9 3.6-3.8" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                  </span>
                  <div>
                    <strong>Server-enforced session security</strong>
                    <span>HttpOnly sessions with CSRF checks and rate-limited sign-in.</span>
                  </div>
                </li>

                <li className="auth-highlight-item" style={{ animationDelay: '220ms' }}>
                  <span className="auth-highlight-icon" aria-hidden="true">
                    <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.75" width="18" height="18">
                      <path d="M3.5 16.5h13M5 16.5V7.8L10 4.5l5 3.3v8.7" strokeLinecap="round" strokeLinejoin="round" />
                      <path d="M8.5 16.5v-4h3v4" strokeLinejoin="round" />
                    </svg>
                  </span>
                  <div>
                    <strong>Institution &amp; campus isolation</strong>
                    <span>Clean separation across every authorized school and college.</span>
                  </div>
                </li>

                <li className="auth-highlight-item" style={{ animationDelay: '320ms' }}>
                  <span className="auth-highlight-icon" aria-hidden="true">
                    <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.75" width="18" height="18">
                      <circle cx="7.5" cy="7" r="2.5" />
                      <path d="M3.2 15.5c.6-2.3 2.2-3.5 4.3-3.5s3.7 1.2 4.3 3.5" strokeLinecap="round" />
                      <path d="M13 8.5h4m-2-2v4" strokeLinecap="round" />
                    </svg>
                  </span>
                  <div>
                    <strong>Scoped role permissions</strong>
                    <span>Tailored tools for admins, registrars, faculty, students, and guardians.</span>
                  </div>
                </li>
              </ul>

              <div className="auth-showcase-footer">
                <span className="auth-chip">Schools</span>
                <span className="auth-chip">Colleges</span>
                <span className="auth-chip">5 Scoped Roles</span>
                <span className="auth-chip">8h Session TTL</span>
              </div>
            </div>
          </aside>

          <section className="auth-card" aria-labelledby="login-heading">
            <div className="auth-card-accent" aria-hidden="true" />
            <div className="auth-card-head">
              <div className="auth-brand-badge" aria-hidden="true">SC</div>
              <div>
                <p className="eyebrow" style={{ marginBottom: 4 }}>AUTHENTICATION</p>
                <h1 id="login-heading" className="auth-title">Sign in</h1>
              </div>
            </div>

            <p className="intro auth-subtitle">
              Access your School and College Management System account.
            </p>

            {message && (
              <p role="alert" className="alert alert-danger auth-alert auth-alert-error">
                {message}
              </p>
            )}
            {params.signedOut === '1' && (
              <p role="status" className="alert alert-success auth-alert auth-alert-success">
                You have signed out.
              </p>
            )}

            <form action={login} className="auth-form">
              <div className="field auth-field" style={{ animationDelay: '100ms' }}>
                <label htmlFor="email">Email address</label>
                <div className="input-shell">
                  <span className="input-icon" aria-hidden="true">
                    <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.7" width="18" height="18">
                      <rect x="2.75" y="4.5" width="14.5" height="11" rx="2.25" />
                      <path d="m3.5 5.5 6.5 5 6.5-5" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                  </span>
                  <input
                    id="email"
                    name="email"
                    type="email"
                    autoComplete="username"
                    placeholder="name@institution.edu"
                    maxLength={254}
                    required
                  />
                </div>
              </div>

              <div className="field auth-field" style={{ animationDelay: '170ms' }}>
                <label htmlFor="password">Password</label>
                <PasswordInput />
              </div>

              <div className="auth-submit-wrap" style={{ animationDelay: '240ms' }}>
                <LoginSubmitButton />
              </div>
            </form>

            <div className="auth-card-foot">
              <p className="muted" style={{ margin: 0 }}>
                Use the credentials provisioned by your institution administrator.
              </p>
              <div className="auth-foot-links">
                <Link href="/modules">Explore modules</Link>
                <span aria-hidden="true">·</span>
                <Link href="/contact">Need help?</Link>
              </div>
            </div>
          </section>
        </div>
      </div>

      <SiteFooter signedIn={false} />
    </main>
  );
}
