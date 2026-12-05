import Link from 'next/link';
import { currentAccount } from './auth';

export const dynamic = 'force-dynamic';

async function healthStatus() {
  let response: Response;
  try {
    response = await fetch(`${process.env.API_URL ?? 'http://127.0.0.1:3001'}/api/health`, {
      cache: 'no-store', signal: AbortSignal.timeout(5000),
    });
  } catch {
    return { label: 'API unreachable', detail: 'The API did not respond. Check that it is running on port 3001.', healthy: false };
  }
  const body = await response.json().catch(() => null);
  if (response.status === 503 && body?.database === 'unavailable') {
    return { label: 'Database unavailable', detail: 'The API is running, but its database check failed.', healthy: false };
  }
  if (response.ok && body?.status === 'ok' && body?.database === 'available') {
    return { label: 'All systems operational', detail: 'The API successfully queried PostgreSQL.', healthy: true };
  }
  return { label: 'Unexpected API response', detail: `The health endpoint returned HTTP ${response.status}.`, healthy: false };
}

export default async function Home() {
  const [health, account] = await Promise.all([healthStatus(), currentAccount().catch(() => null)]);
  return (
    <main>
      <header className="topbar">
        <Link href="/" className="brand">
          <span className="brand-mark" aria-hidden="true">SC</span>
          <span>School &amp; College</span>
        </Link>
        <nav aria-label="Account">
          <Link href="/" aria-current="page">Home</Link>
          {account ? (
            <>
              <Link href="/institutions">Institutions</Link>
              <Link href="/account">My account</Link>
            </>
          ) : (
            <>
              <Link href="/login">Sign in</Link>
              <Link href="/account">My account</Link>
            </>
          )}
        </nav>
      </header>

      <div className="page-header">
        <p className="eyebrow">PROJECT FOUNDATION</p>
        <h1>School and College Management System</h1>
        <p className="intro">
          One unified workspace for schools, colleges, and their campuses—backed by server-enforced
          institution memberships and live PostgreSQL health checks.
        </p>
        <div className="actions-row">
          {account ? (
            <>
              <Link href="/institutions" className="btn-link">Explore institutions &amp; campuses</Link>
              <Link href="/account" className="btn-link btn-link-secondary">My account</Link>
            </>
          ) : (
            <Link href="/login" className="btn-link">Sign in to workspace</Link>
          )}
        </div>
      </div>

      <div className="grid-2">
        <section aria-labelledby="health-title">
          <h2 id="health-title">System health</h2>
          <p className={health.healthy ? 'status healthy' : 'status unavailable'}>{health.label}</p>
          <p>{health.detail}</p>
          <p className="muted">Checked on this request. Refresh to check again.</p>
        </section>

        <section aria-labelledby="institutions-overview-title">
          <h2 id="institutions-overview-title">Institutions &amp; campuses</h2>
          <p className="muted">
            Supports both <strong>School</strong> and <strong>College</strong> institution types. Each
            institution maintains its own unique campus codes (such as <code>MAIN</code>).
          </p>
          <div className="badge-row" style={{ marginTop: 14 }}>
            <span className="badge badge-school">School</span>
            <span className="badge badge-college">College</span>
            <span className="badge badge-code">MAIN</span>
          </div>
        </section>
      </div>

      <footer>School and College Management System · Foundation workspace</footer>
    </main>
  );
}
