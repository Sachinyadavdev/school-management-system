import Link from 'next/link';
import { redirect } from 'next/navigation';
import {
  currentAccount, currentInstitutionContext, currentInstitutionDirectory,
  type Account, type InstitutionContext, type InstitutionDirectory,
} from '../auth';
import { createInstitution, logout, selectInstitution } from '../auth-actions';
import { ROLE_BADGE_CLASS, ROLE_LABELS } from '../roles';
import { SiteFooter } from '../site-footer';
import { SiteHeader } from '../site-header';

export const dynamic = 'force-dynamic';

function initialsFor(name: string) {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'U';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export default async function AccountPage({ searchParams }: {
  searchParams: Promise<{ error?: string; institution?: string; institutionCreated?: string; code?: string }>;
}) {
  let account: Account | null;
  try {
    account = await currentAccount();
  } catch {
    return (
      <main>
        <SiteHeader activePath="/account" account={null} />
        <section className="dash-card">
          <h1>Account unavailable</h1>
          <p role="alert" className="alert alert-danger">
            We cannot verify your session right now. Please refresh to try again.
          </p>
          <Link href="/" className="btn-link">Home</Link>
        </section>
        <SiteFooter signedIn={false} />
      </main>
    );
  }
  if (!account) redirect('/login');

  let context: InstitutionContext | null = null;
  let contextUnavailable = false;
  try {
    context = await currentInstitutionContext();
  } catch {
    contextUnavailable = true;
  }
  if (!contextUnavailable && !context) redirect('/login');

  let directory: InstitutionDirectory | null = null;
  try {
    directory = await currentInstitutionDirectory();
  } catch {
    directory = null;
  }

  const institutions = directory?.institutions ?? [];
  const activeInstitution = context?.activeInstitution ?? null;
  const activeDirectoryItem = institutions.find((item) => item.id === activeInstitution?.id) ?? null;
  const activeRoles = activeDirectoryItem?.currentUserRoles ?? [];

  const schoolCount = institutions.filter((item) => item.type === 'SCHOOL').length;
  const collegeCount = institutions.filter((item) => item.type === 'COLLEGE').length;
  const totalCampuses = institutions.reduce((sum, item) => sum + item.campuses.length, 0);
  const totalMemberships = institutions.reduce((sum, item) => sum + item.memberships.length, 0);
  const recentActions = (
    activeDirectoryItem
      ? activeDirectoryItem.officeActions.map((action) => ({
          ...action,
          institutionCode: activeDirectoryItem.code,
          institutionName: activeDirectoryItem.name,
        }))
      : institutions.flatMap((institution) =>
          institution.officeActions.map((action) => ({
            ...action,
            institutionCode: institution.code,
            institutionName: institution.name,
          })),
        )
  )
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
    .slice(0, 5);

  const uniqueRoleCount = new Set(institutions.flatMap((item) => item.currentUserRoles)).size;

  const params = await searchParams;
  const institutionError = params.institution === 'forbidden' ? 'You do not have access to that institution.'
    : params.institution === 'invalid' ? 'Choose an institution from your memberships.'
    : params.institution === 'unavailable' ? 'Your institution could not be changed. Please try again.' : null;
  const createdMessage = params.institutionCreated === 'created'
    ? { kind: 'success', text: `Institution ${params.code ?? ''} created and added to your memberships.`.trim() }
    : params.institutionCreated === 'duplicate'
      ? { kind: 'danger', text: 'An institution with that code already exists.' }
      : params.institutionCreated === 'invalid'
        ? { kind: 'danger', text: 'Enter a valid institution code (2–24 letters, numbers, hyphens, or underscores), name (2–80 characters), and type.' }
        : params.institutionCreated === 'unavailable'
          ? { kind: 'danger', text: 'The institution could not be created right now. Please try again.' }
          : null;

  return (
    <main>
      <SiteHeader activePath="/account" account={account} activeInstitution={activeInstitution} />

      <section className="dash-hero" aria-labelledby="dashboard-title">
        <div className="dash-hero-main">
          <div className="dash-session-pill">
            <span className="auth-live-dot" aria-hidden="true" />
            <span>Authenticated Session · 8h TTL</span>
          </div>
          <p className="eyebrow" style={{ marginBottom: 6 }}>WORKSPACE DASHBOARD</p>
          <h1 id="dashboard-title" className="dash-title">Your account</h1>
          <p className="dash-subtitle">
            Welcome back, <strong>{account.name}</strong>. Monitor your authorized schools and colleges,
            switch your active institutional context, and launch campus operations.
          </p>
          <div className="actions-row" style={{ marginTop: 18 }}>
            <Link href="/institutions" className="btn-link">
              Open institutions &amp; roles
            </Link>
            <Link href="/modules" className="btn-link btn-link-secondary">
              Explore modules
            </Link>
          </div>
        </div>

        <aside className="dash-profile-card" aria-labelledby="profile-heading">
          <div className="dash-profile-top">
            <div className="dash-avatar" aria-hidden="true">{initialsFor(account.name)}</div>
            <div style={{ minWidth: 0 }}>
              <p className="stat-label" style={{ marginBottom: 2 }}>Signed in as</p>
              <h2 id="profile-heading" className="dash-profile-name">Signed in as {account.name}</h2>
              <p className="dash-profile-email">{account.email}</p>
            </div>
          </div>

          <div className="dash-profile-meta">
            <div>
              <span className="dash-meta-label">Active context</span>
              <span className="dash-meta-value">
                {activeInstitution ? `${activeInstitution.name} (${activeInstitution.code})` : 'Not selected'}
              </span>
            </div>
            <div>
              <span className="dash-meta-label">Session persistence</span>
              <span className="dash-meta-value">Active across refreshes</span>
            </div>
          </div>

          {params.error === 'logout' && (
            <p role="alert" className="alert alert-danger" style={{ margin: '0 0 10px' }}>
              Sign-out could not be completed. Please try again.
            </p>
          )}

          {/* Keep logout as the first form on /account so auth tests target it reliably. */}
          <form action={logout} className="dash-logout-form">
            <button type="submit" className="dash-logout-btn">Sign out</button>
          </form>
        </aside>
      </section>

      <section className="dash-kpi-grid" aria-label="Workspace metrics">
        <article className="dash-kpi-card" style={{ animationDelay: '40ms' }}>
          <div className="dash-kpi-head">
            <span className="stat-label">Authorized institutions</span>
            <span className="dash-kpi-icon" aria-hidden="true">
              <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.75" width="18" height="18">
                <path d="M3.5 16.5h13M5 16.5V7.8L10 4.5l5 3.3v8.7" strokeLinecap="round" strokeLinejoin="round" />
                <path d="M8.5 16.5v-4h3v4" strokeLinejoin="round" />
              </svg>
            </span>
          </div>
          <p className="dash-kpi-value">{institutions.length}</p>
          <p className="dash-kpi-note">{schoolCount} Schools · {collegeCount} Colleges</p>
        </article>

        <article className="dash-kpi-card" style={{ animationDelay: '90ms' }}>
          <div className="dash-kpi-head">
            <span className="stat-label">Active institution</span>
            <span className="dash-kpi-icon" aria-hidden="true">
              <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.75" width="18" height="18">
                <circle cx="10" cy="10" r="6.5" />
                <path d="m7.5 10.2 1.8 1.8 3.4-3.6" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </span>
          </div>
          <p className="dash-kpi-value dash-kpi-value-code">
            {activeInstitution ? activeInstitution.code : 'Unselected'}
          </p>
          <p className="dash-kpi-note">
            {activeInstitution
              ? `${activeInstitution.type === 'SCHOOL' ? 'School' : 'College'} scope active`
              : 'Select a context below'}
          </p>
        </article>

        <article className="dash-kpi-card" style={{ animationDelay: '140ms' }}>
          <div className="dash-kpi-head">
            <span className="stat-label">Scoped roles</span>
            <span className="dash-kpi-icon" aria-hidden="true">
              <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.75" width="18" height="18">
                <path d="M10 2.5 16.5 5v4.6c0 3.9-2.7 7.1-6.5 7.9-3.8-.8-6.5-4-6.5-7.9V5L10 2.5Z" strokeLinejoin="round" />
              </svg>
            </span>
          </div>
          <p className="dash-kpi-value">{activeInstitution ? activeRoles.length : uniqueRoleCount}</p>
          <p className="dash-kpi-note">
            {activeInstitution ? 'Roles in active institution' : `${uniqueRoleCount} unique across memberships`}
          </p>
        </article>

        <article className="dash-kpi-card" style={{ animationDelay: '190ms' }}>
          <div className="dash-kpi-head">
            <span className="stat-label">Campuses &amp; members</span>
            <span className="dash-kpi-icon" aria-hidden="true">
              <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.75" width="18" height="18">
                <circle cx="7.5" cy="7" r="2.5" />
                <path d="M3.2 15.5c.6-2.3 2.2-3.5 4.3-3.5s3.7 1.2 4.3 3.5" strokeLinecap="round" />
                <path d="M13 8.5h4m-2-2v4" strokeLinecap="round" />
              </svg>
            </span>
          </div>
          <p className="dash-kpi-value">{activeDirectoryItem ? activeDirectoryItem.campuses.length : totalCampuses}</p>
          <p className="dash-kpi-note">
            {activeDirectoryItem
              ? `${activeDirectoryItem.memberships.length} members in active`
              : `${totalMemberships} total memberships`}
          </p>
        </article>
      </section>

      <div className="dash-main-grid">
        <div className="dash-column">
          <section className="dash-card" aria-labelledby="institution-heading">
            <div className="card-header">
              <div>
                <p className="eyebrow" style={{ marginBottom: 4 }}>CONTEXT SWITCHER</p>
                <h2 id="institution-heading" style={{ margin: 0 }}>Active institution</h2>
              </div>
              {activeInstitution && (
                <div className="badge-row">
                  <span className={activeInstitution.type === 'SCHOOL' ? 'badge badge-school' : 'badge badge-college'}>
                    {activeInstitution.type === 'SCHOOL' ? 'School' : 'College'}
                  </span>
                  <span className="badge badge-code">{activeInstitution.code}</span>
                </div>
              )}
            </div>

            {contextUnavailable ? (
              <p role="alert" className="alert alert-danger">
                Your institutions are temporarily unavailable. Please refresh to try again.
              </p>
            ) : context && (
              <>
                <div className="dash-context-banner">
                  <p id="active-institution" style={{ margin: 0, fontWeight: 650 }}>
                    {context.activeInstitution
                      ? `Current institution: ${context.activeInstitution.name} (${context.activeInstitution.code})`
                      : 'No active institution selected.'}
                  </p>
                  {context.activeInstitution && (
                    <div className="badge-row" style={{ marginTop: 10 }}>
                      <span className="muted">Your roles:</span>
                      {activeRoles.length === 0 ? (
                        <span className="badge badge-code">No roles assigned</span>
                      ) : activeRoles.map((role) => (
                        <span key={role} className={`badge ${ROLE_BADGE_CLASS[role]}`}>{ROLE_LABELS[role]}</span>
                      ))}
                    </div>
                  )}
                </div>

                {params.institution === 'updated' && (
                  <p role="status" className="alert alert-success">Your active institution has been updated.</p>
                )}
                {institutionError && <p role="alert" className="alert alert-danger">{institutionError}</p>}

                {context.institutions.length === 0 ? (
                  <p className="empty-box" style={{ marginTop: 14 }}>
                    You do not have any institution memberships yet. Create an institution below or contact your administrator to request access.
                  </p>
                ) : (
                  <form id="institution-selector" action={selectInstitution} className="auth-form" style={{ marginTop: 16 }}>
                    <div className="field">
                      <label htmlFor="institutionId">Switch active institution</label>
                      <select id="institutionId" name="institutionId" defaultValue={context.activeInstitution?.id ?? ''} required>
                        <option value="" disabled>Choose an institution</option>
                        {context.institutions.map((institution) => (
                          <option key={institution.id} value={institution.id}>
                            {institution.name} ({institution.code}) — {institution.type === 'SCHOOL' ? 'School' : 'College'}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div className="dash-form-actions">
                      <button type="submit">Use institution</button>
                      <Link href="/institutions" className="btn-link btn-link-secondary">
                        View institutions, roles &amp; office actions
                      </Link>
                    </div>
                    <p className="muted" style={{ margin: 0 }}>
                      This choice applies to your current session. Your account stays the same.
                    </p>
                  </form>
                )}
              </>
            )}
          </section>

          <section className="dash-card" aria-labelledby="directory-preview-heading">
            <div className="card-header">
              <div>
                <p className="eyebrow" style={{ marginBottom: 4 }}>ORGANIZATIONS</p>
                <h2 id="directory-preview-heading" style={{ margin: 0 }}>Your institutions</h2>
              </div>
              <Link href="/institutions" className="btn-link btn-link-secondary">Manage directory</Link>
            </div>

            {institutions.length === 0 ? (
              <div className="empty-box">
                No institutions assigned yet. Use the <strong>Add institution</strong> panel to create your first school or college.
              </div>
            ) : (
              <div className="dash-inst-list">
                {institutions.map((institution) => {
                  const isActive = institution.id === activeInstitution?.id;
                  return (
                    <div key={institution.id} className={isActive ? 'dash-inst-row dash-inst-row-active' : 'dash-inst-row'}>
                      <div className="dash-inst-main">
                        <div className="badge-row" style={{ marginBottom: 6 }}>
                          <span className={institution.type === 'SCHOOL' ? 'badge badge-school' : 'badge badge-college'}>
                            {institution.type === 'SCHOOL' ? 'School' : 'College'}
                          </span>
                          <span className="badge badge-code">{institution.code}</span>
                          {isActive && <span className="badge badge-active">Active</span>}
                        </div>
                        <h3 style={{ marginBottom: 4 }}>{institution.name}</h3>
                        <p className="muted" style={{ margin: 0 }}>
                          {institution.campuses.length} {institution.campuses.length === 1 ? 'campus' : 'campuses'}
                          {' · '}
                          {institution.memberships.length} {institution.memberships.length === 1 ? 'member' : 'members'}
                          {' · '}
                          {institution.officeActions.length} office {institution.officeActions.length === 1 ? 'action' : 'actions'}
                        </p>
                      </div>
                      <div className="badge-row">
                        {institution.currentUserRoles.length === 0 ? (
                          <span className="badge badge-code">Member</span>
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

          <section className="dash-card" aria-labelledby="activity-heading">
            <div className="card-header">
              <div>
                <p className="eyebrow" style={{ marginBottom: 4 }}>AUDIT STREAM</p>
                <h2 id="activity-heading" style={{ margin: 0 }}>Recent office actions</h2>
              </div>
              <Link href="/institutions" className="btn-link btn-link-secondary">Open office console</Link>
            </div>

            {recentActions.length === 0 ? (
              <div className="empty-box">
                No office actions recorded yet for your {activeInstitution ? 'active institution' : 'institutions'}.
              </div>
            ) : (
              <ul className="office-log" style={{ marginTop: 0 }}>
                {recentActions.map((item) => (
                  <li key={item.id} className="dash-activity-item">
                    <div className="dash-activity-head">
                      <strong>{item.action}</strong>
                      <span className="badge badge-code">{item.institutionCode}</span>
                    </div>
                    <p className="muted" style={{ margin: '4px 0 0' }}>
                      By {item.performedBy.name} · {new Date(item.createdAt).toLocaleString()}
                      {item.notes ? ` — ${item.notes}` : ''}
                    </p>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>

        <div className="dash-column">
          <section className="dash-card" aria-labelledby="quick-actions-heading">
            <p className="eyebrow" style={{ marginBottom: 4 }}>SHORTCUTS</p>
            <h2 id="quick-actions-heading">Quick navigation</h2>
            <div className="dash-quick-grid">
              <Link href="/institutions" className="dash-quick-tile">
                <strong>Institutions &amp; campuses</strong>
                <span>Create campuses, inspect members, and manage active context.</span>
              </Link>
              <Link href="/institutions" className="dash-quick-tile">
                <strong>Role &amp; office controls</strong>
                <span>Assign scoped roles and execute guarded office operations.</span>
              </Link>
              <Link href="/modules" className="dash-quick-tile">
                <strong>Platform modules</strong>
                <span>Review available school and college workflow modules.</span>
              </Link>
              <Link href="/" className="dash-quick-tile">
                <strong>System overview</strong>
                <span>Check live PostgreSQL health and platform status.</span>
              </Link>
            </div>
          </section>

          <section className="dash-card" aria-labelledby="add-institution-heading">
            <p className="eyebrow" style={{ marginBottom: 4 }}>PROVISIONING</p>
            <h2 id="add-institution-heading">Add institution</h2>
            <p className="muted" style={{ marginTop: 0 }}>
              Create a new school or college institution. Your account is automatically granted{' '}
              <strong>Institution Admin</strong> membership to the new institution so you can select it above,
              assign roles, and manage campuses.
            </p>
            {createdMessage && (
              <p role={createdMessage.kind === 'danger' ? 'alert' : 'status'}
                 className={createdMessage.kind === 'danger' ? 'alert alert-danger' : 'alert alert-success'}>
                {createdMessage.text}
              </p>
            )}
            <form id="add-institution-form" action={createInstitution} className="auth-form">
              <input type="hidden" name="returnTo" value="/account" />
              <div className="field">
                <label htmlFor="inst-type">Institution type</label>
                <select id="inst-type" name="type" defaultValue="SCHOOL" required>
                  <option value="SCHOOL">School</option>
                  <option value="COLLEGE">College</option>
                </select>
              </div>
              <div className="field">
                <label htmlFor="inst-code">Institution code</label>
                <input
                  id="inst-code"
                  name="code"
                  type="text"
                  placeholder="NORTH-SCHOOL"
                  minLength={2}
                  maxLength={24}
                  pattern="[A-Za-z0-9][A-Za-z0-9_-]{1,23}"
                  required
                />
              </div>
              <div className="field">
                <label htmlFor="inst-name">Institution name</label>
                <input
                  id="inst-name"
                  name="name"
                  type="text"
                  placeholder="North Public School"
                  minLength={2}
                  maxLength={80}
                  required
                />
              </div>
              <button type="submit">Add institution</button>
            </form>
          </section>
        </div>
      </div>

      <SiteFooter signedIn />
    </main>
  );
}
