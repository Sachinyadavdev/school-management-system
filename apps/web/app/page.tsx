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
  return <main>
    <nav aria-label="Account">{!account && <Link href="/login">Sign in</Link>}<Link href="/account">My account</Link></nav>
    <p className="eyebrow">PROJECT FOUNDATION</p>
    <h1>School and College Management System</h1>
    <p className="intro">One foundation for schools, colleges, and their campuses.</p>
    <section aria-labelledby="health-title">
      <h2 id="health-title">System health</h2>
      <p className={health.healthy ? 'status healthy' : 'status unavailable'}>{health.label}</p>
      <p>{health.detail}</p>
      <p className="muted">Checked on this request. Refresh to check again.</p>
    </section>
    <footer>Next: institution membership.</footer>
  </main>;
}
