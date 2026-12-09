import Link from 'next/link';
import {
  currentAccount, currentInstitutionDirectory, type InstitutionDirectory,
} from './auth';
import { ROLE_BADGE_CLASS, ROLE_LABELS } from './roles';
import { SiteFooter } from './site-footer';
import { SiteHeader } from './site-header';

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
      detail: 'The backend service did not respond.',
      healthy: false,
    };
  }
  const body = await response.json().catch(() => null);
  if (response.status === 503 && body?.database === 'unavailable') {
    return {
      label: 'Database unavailable',
      detail: 'The service is running, but database connectivity failed.',
      healthy: false,
    };
  }
  if (response.ok && body?.status === 'ok' && body?.database === 'available') {
    return {
      label: 'All systems operational',
      detail: 'Core services and PostgreSQL are connected and healthy.',
      healthy: true,
    };
  }
  return {
    label: 'Service degraded',
    detail: `Health check returned status ${response.status}.`,
    healthy: false,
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
      <SiteHeader activePath="/" account={account} activeInstitution={activeInstitution} />

      <section className="hero-panel" aria-labelledby="hero-title">
        <div>
          <div className={health.healthy ? 'status-pill status-pill-healthy' : 'status-pill status-pill-danger'}>
            <span className="status-dot" aria-hidden="true" />
            <span>{health.healthy ? 'School & College Operations Platform' : health.label}</span>
          </div>
          <h1 id="hero-title">Run schools, colleges, and campuses in one unified workspace.</h1>
          <p className="intro">
            Manage institutions, organize campus directories, switch active contexts effortlessly,
            and enforce role-based office permissions across every team.
          </p>
          <div className="actions-row" style={{ marginTop: 22 }}>
            {account ? (
              <>
                <Link href="/institutions" className="btn-link">Open institutions</Link>
                <Link href="/account" className="btn-link btn-link-secondary">
                  My account
                </Link>
              </>
            ) : (
              <>
                <Link href="/login" className="btn-link">Sign in</Link>
                <Link href="/modules" className="btn-link btn-link-secondary">Explore modules</Link>
              </>
            )}
          </div>
        </div>

        <aside className="hero-side-card" aria-label={account ? 'Your workspace summary' : 'Platform highlights'}>
          {account ? (
            <>
              <div>
                <p className="stat-label">Active workspace</p>
                <h2 style={{ marginBottom: 4 }}>{account.name}</h2>
                <p className="muted" style={{ margin: 0 }}>{account.email}</p>
              </div>

              <div>
                <p className="stat-label">Current institution</p>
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
                    No active institution selected.{' '}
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
                <p className="stat-label">Built for institutions</p>
                <h2 style={{ marginBottom: 6 }}>Structured multi-campus control</h2>
                <p className="muted" style={{ margin: 0 }}>
                  Keep school and college operations cleanly separated while giving leadership,
                  registrars, teachers, students, and guardians clear access.
                </p>
              </div>
              <div className="badge-row">
                <span className="badge badge-school">Schools</span>
                <span className="badge badge-college">Colleges</span>
                <span className="badge badge-admin">Admins</span>
                <span className="badge badge-registrar">Registrars</span>
              </div>
              <div className="actions-row" style={{ marginTop: 0 }}>
                <Link href="/about" className="btn-link btn-link-secondary" style={{ width: '100%' }}>
                  Learn about the platform
                </Link>
              </div>
            </>
          )}
        </aside>
      </section>

      {account && (
        <section aria-labelledby="your-institutions-title">
          <div className="card-header">
            <div>
              <h2 id="your-institutions-title" style={{ margin: 0 }}>Your institutions</h2>
              <p className="muted" style={{ margin: '4px 0 0' }}>
                Quick overview of the schools and colleges assigned to your account.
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

      <div className="grid-3" aria-label="Platform highlights">
        <article className="feature-card">
          <span className="feature-icon" aria-hidden="true">01</span>
          <h2>Institution &amp; campus control</h2>
          <p className="muted" style={{ margin: 0 }}>
            Operate independent <strong>School</strong> and <strong>College</strong> institutions with
            dedicated campus directories and strict per-institution isolation.
          </p>
        </article>

        <article className="feature-card">
          <span className="feature-icon" aria-hidden="true">02</span>
          <h2>Role-based workspaces</h2>
          <p className="muted" style={{ margin: 0 }}>
            Support multiple roles per person across <strong>Admin</strong>, <strong>Registrar</strong>,{' '}
            <strong>Teacher</strong>, <strong>Student</strong>, and <strong>Guardian</strong> scopes.
          </p>
        </article>

        <article className="feature-card">
          <span className="feature-icon" aria-hidden="true">03</span>
          <h2>Seamless context switching</h2>
          <p className="muted" style={{ margin: 0 }}>
            Switch active institutions per session while keeping personal account identity separate and
            every action verified on the server.
          </p>
        </article>
      </div>

      <div className="grid-2">
        <section aria-labelledby="roles-overview-title">
          <div className="card-header">
            <h2 id="roles-overview-title" style={{ margin: 0 }}>Built for every campus role</h2>
            <Link href="/modules" className="btn-link btn-link-secondary button-sm">View modules</Link>
          </div>
          <div className="badge-row" style={{ marginBottom: 14 }}>
            <span className="badge badge-admin">Institution Admin</span>
            <span className="badge badge-registrar">Registrar</span>
            <span className="badge badge-teacher">Teacher</span>
            <span className="badge badge-student">Student</span>
            <span className="badge badge-guardian">Guardian</span>
          </div>
          <p className="muted" style={{ margin: 0 }}>
            Administrators manage memberships and roles, registrars oversee campuses and official
            office actions, and faculty, students, and guardians receive tailored access.
          </p>
        </section>

        <section aria-labelledby="health-title">
          <div className="card-header">
            <h2 id="health-title" style={{ margin: 0 }}>Service status</h2>
            <Link href="/" className="btn-link btn-link-secondary button-sm">Refresh</Link>
          </div>
          <p className={health.healthy ? 'status healthy' : 'status unavailable'}>{health.label}</p>
          <p className="muted" style={{ margin: 0 }}>{health.detail}</p>
        </section>
      </div>

      <SiteFooter signedIn={Boolean(account)} healthy={health.healthy} />
    </main>
  );
}
