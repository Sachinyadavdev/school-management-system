import Link from 'next/link';
import {
  currentAccount, currentInstitutionDirectory, type InstitutionDirectory,
} from './auth';
import { ROLE_BADGE_CLASS, ROLE_LABELS } from './roles';

export const dynamic = 'force-dynamic';

async function healthStatus() {
  let response: Response;
  try {
    response = await fetch(`${process.env.API_URL ?? 'http://127.0.0.1:3001'}/api/health`, {
      cache: 'no-store', signal: AbortSignal.timeout(5000),
    });
  } catch {
    return {
      label: 'API unreachable',
      detail: 'The API did not respond. Check that it is running on port 3001.',
      healthy: false,
      code: 'Offline',
    };
  }
  const body = await response.json().catch(() => null);
  if (response.status === 503 && body?.database === 'unavailable') {
    return {
      label: 'Database unavailable',
      detail: 'The API is running, but its database check failed.',
      healthy: false,
      code: 'HTTP 503',
    };
  }
  if (response.ok && body?.status === 'ok' && body?.database === 'available') {
    return {
      label: 'All systems operational',
      detail: 'The API successfully queried PostgreSQL.',
      healthy: true,
      code: 'HTTP 200',
    };
  }
  return {
    label: 'Unexpected API response',
    detail: `The health endpoint returned HTTP ${response.status}.`,
    healthy: false,
    code: `HTTP ${response.status}`,
  };
}

export default async function Home() {
  const [health, account] = await Promise.all([healthStatus(), currentAccount().catch(() => null)]);
  let directory: InstitutionDirectory | null = null;
  if (account) {
    directory = await currentInstitutionDirectory().catch(() => null);
  }

  const institutions = directory?.institutions ?? [];
  const activeInstitution = institutions.find((item) => item.id === directory?.activeInstitutionId) ?? null;
  const totalCampuses = institutions.reduce((sum, item) => sum + item.campuses.length, 0);
  const totalOfficeActions = institutions.reduce((sum, item) => sum + item.officeActions.length, 0);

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

      <section className="hero-panel" aria-labelledby="hero-title">
        <div>
          <div className={health.healthy ? 'status-pill status-pill-healthy' : 'status-pill status-pill-danger'}>
            <span className="status-dot" aria-hidden="true" />
            <span>{health.label}</span>
          </div>
          <p className="eyebrow">UNIFIED ACADEMIC OPERATIONS</p>
          <h1 id="hero-title">School and College Management System</h1>
          <p className="intro">
            One multi-institution platform for schools, colleges, and their campuses—built with
            server-enforced memberships, scoped role permissions, and live PostgreSQL verification.
          </p>
          <div className="actions-row" style={{ marginTop: 22 }}>
            {account ? (
              <>
                <Link href="/institutions" className="btn-link">Open institutions &amp; roles</Link>
                <Link href="/account" className="btn-link btn-link-secondary">
                  Switch active institution
                </Link>
              </>
            ) : (
              <>
                <Link href="/login" className="btn-link">Sign in to workspace</Link>
                <Link href="/account" className="btn-link btn-link-secondary">Account portal</Link>
              </>
            )}
          </div>
        </div>

        <aside className="hero-side-card" aria-label={account ? 'Your workspace summary' : 'Platform readiness'}>
          {account ? (
            <>
              <div>
                <p className="stat-label">Signed-in workspace</p>
                <h2 style={{ marginBottom: 4 }}>{account.name}</h2>
                <p className="muted" style={{ margin: 0 }}>{account.email}</p>
              </div>

              <div>
                <p className="stat-label">Active institution</p>
                {activeInstitution ? (
                  <>
                    <div className="badge-row" style={{ marginBottom: 8 }}>
                      <span className={activeInstitution.type === 'SCHOOL' ? 'badge badge-school' : 'badge badge-college'}>
                        {activeInstitution.type === 'SCHOOL' ? 'School' : 'College'}
                      </span>
                      <span className="badge badge-code">{activeInstitution.code}</span>
                    </div>
                    <p style={{ margin: '0 0 8px', fontWeight: 700 }}>{activeInstitution.name}</p>
                    <div className="badge-row">
                      {activeInstitution.currentUserRoles.length === 0 ? (
                        <span className="badge badge-code">No roles assigned</span>
                      ) : activeInstitution.currentUserRoles.map((role) => (
                        <span key={role} className={`badge ${ROLE_BADGE_CLASS[role]}`}>
                          {ROLE_LABELS[role]}
                        </span>
                      ))}
                    </div>
                  </>
                ) : (
                  <p className="muted" style={{ margin: 0 }}>
                    No active institution selected yet.{' '}
                    <Link href="/account">Choose one on My account</Link>.
                  </p>
                )}
              </div>

              <div className="mini-metrics">
                <div className="mini-metric">
                  <div className="mini-metric-value">{institutions.length}</div>
                  <div className="mini-metric-label">Institutions</div>
                </div>
                <div className="mini-metric">
                  <div className="mini-metric-value">{totalCampuses}</div>
                  <div className="mini-metric-label">Campuses</div>
                </div>
                <div className="mini-metric">
                  <div className="mini-metric-value">{totalOfficeActions}</div>
                  <div className="mini-metric-label">Actions</div>
                </div>
              </div>
            </>
          ) : (
            <>
              <div>
                <p className="stat-label">Platform readiness</p>
                <h2 style={{ marginBottom: 6 }}>Foundation services online</h2>
                <p className="muted" style={{ margin: 0 }}>
                  Every session authenticates against PostgreSQL, enforces same-origin server actions,
                  and scopes every record to the caller&apos;s authorized institution and role.
                </p>
              </div>
              <div className="badge-row">
                <span className="badge badge-school">School</span>
                <span className="badge badge-college">College</span>
                <span className="badge badge-admin">Institution Admin</span>
                <span className="badge badge-registrar">Registrar</span>
              </div>
              <div className="mini-metrics">
                <div className="mini-metric">
                  <div className="mini-metric-value">2</div>
                  <div className="mini-metric-label">Org types</div>
                </div>
                <div className="mini-metric">
                  <div className="mini-metric-value">5</div>
                  <div className="mini-metric-label">Scoped roles</div>
                </div>
                <div className="mini-metric">
                  <div className="mini-metric-value">8h</div>
                  <div className="mini-metric-label">Session TTL</div>
                </div>
              </div>
            </>
          )}
        </aside>
      </section>

      {account && (
        <section aria-labelledby="your-institutions-title">
          <div className="card-header">
            <div>
              <h2 id="your-institutions-title" style={{ margin: 0 }}>Your authorized institutions</h2>
              <p className="muted" style={{ margin: '4px 0 0' }}>
                Scoped strictly to your active account memberships.
              </p>
            </div>
            <Link href="/institutions" className="btn-link btn-link-secondary">Manage all</Link>
          </div>
          {institutions.length === 0 ? (
            <div className="empty-box">
              You do not belong to any institutions yet.{' '}
              <Link href="/institutions">Add an institution</Link> or open{' '}
              <Link href="/account">My account</Link> to get started.
            </div>
          ) : (
            <div className="grid-2" style={{ margin: 0 }}>
              {institutions.slice(0, 4).map((institution) => {
                const isActive = institution.id === activeInstitution?.id;
                return (
                  <div key={institution.id} className="card" style={{ padding: 18 }}>
                    <div className="badge-row" style={{ marginBottom: 8 }}>
                      <span className={institution.type === 'SCHOOL' ? 'badge badge-school' : 'badge badge-college'}>
                        {institution.type === 'SCHOOL' ? 'School' : 'College'}
                      </span>
                      <span className="badge badge-code">{institution.code}</span>
                      {isActive && <span className="badge badge-active">Active</span>}
                    </div>
                    <h3 style={{ marginBottom: 6 }}>{institution.name}</h3>
                    <p className="muted" style={{ margin: '0 0 10px' }}>
                      {institution.campuses.length} {institution.campuses.length === 1 ? 'campus' : 'campuses'} ·{' '}
                      {institution.memberships.length} {institution.memberships.length === 1 ? 'member' : 'members'}
                    </p>
                    <div className="badge-row">
                      {institution.currentUserRoles.length === 0 ? (
                        <span className="badge badge-code">No roles</span>
                      ) : institution.currentUserRoles.map((role) => (
                        <span key={role} className={`badge ${ROLE_BADGE_CLASS[role]}`}>
                          {ROLE_LABELS[role]}
                        </span>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      )}

      <div className="grid-3" aria-label="Core capabilities">
        <article className="feature-card">
          <span className="feature-icon" aria-hidden="true">01</span>
          <h2>Schools, colleges &amp; campuses</h2>
          <p className="muted" style={{ margin: 0 }}>
            Operate both <strong>School</strong> and <strong>College</strong> institutions in one system.
            Campus codes (such as <code>MAIN</code>) are isolated and unique within each institution.
          </p>
        </article>

        <article className="feature-card">
          <span className="feature-icon" aria-hidden="true">02</span>
          <h2>Hardened authentication</h2>
          <p className="muted" style={{ margin: 0 }}>
            Credentials use salted OWASP scrypt hashes, opaque 256-bit tokens are stored as SHA-256
            digests, and sign-out revokes sessions immediately in PostgreSQL.
          </p>
        </article>

        <article className="feature-card">
          <span className="feature-icon" aria-hidden="true">03</span>
          <h2>Scoped role permissions</h2>
          <p className="muted" style={{ margin: 0 }}>
            Assign multiple roles per member—<strong>Institution Admin</strong>, <strong>Registrar</strong>,{' '}
            <strong>Teacher</strong>, <strong>Student</strong>, and <strong>Guardian</strong>—with server-side checks.
          </p>
        </article>
      </div>

      <div className="grid-2">
        <section aria-labelledby="health-title">
          <div className="card-header">
            <h2 id="health-title" style={{ margin: 0 }}>System health</h2>
            <span className="badge badge-code">{health.code}</span>
          </div>
          <p className={health.healthy ? 'status healthy' : 'status unavailable'}>{health.label}</p>
          <p style={{ margin: '0 0 8px' }}>{health.detail}</p>
          <p className="muted" style={{ margin: 0 }}>Checked on this request. Refresh to check again.</p>
          <div className="actions-row">
            <Link href="/" className="btn-link btn-link-secondary">Refresh check</Link>
          </div>
        </section>

        <section aria-labelledby="workflow-title">
          <h2 id="workflow-title">Workspace workflow</h2>
          <ol className="workflow-list">
            <li className="workflow-step">
              <span className="step-num" aria-hidden="true">1</span>
              <div>
                <strong>{account ? 'Authenticated session' : 'Sign in to your account'}</strong>
                <div className="muted">
                  {account
                    ? `Signed in as ${account.email}.`
                    : 'Use your email and password on the Sign in screen to start a session.'}
                </div>
              </div>
            </li>
            <li className="workflow-step">
              <span className="step-num" aria-hidden="true">2</span>
              <div>
                <strong>Select or add an institution</strong>
                <div className="muted">
                  Switch your active School or College on <Link href="/account">My account</Link> without
                  changing your identity.
                </div>
              </div>
            </li>
            <li className="workflow-step">
              <span className="step-num" aria-hidden="true">3</span>
              <div>
                <strong>Manage campuses, roles &amp; office actions</strong>
                <div className="muted">
                  Open <Link href="/institutions">Institutions</Link> to add campuses, assign roles, and
                  record Registrar actions.
                </div>
              </div>
            </li>
          </ol>
        </section>
      </div>

      <footer className="site-footer">
        <span>School and College Management System · PostgreSQL + Prisma + NestJS + Next.js</span>
        <div className="footer-links">
          <Link href="/">Home</Link>
          {account ? <Link href="/institutions">Institutions</Link> : <Link href="/login">Sign in</Link>}
          <Link href="/account">My account</Link>
        </div>
      </footer>
    </main>
  );
}
