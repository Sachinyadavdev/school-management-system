import Link from 'next/link';
import { redirect } from 'next/navigation';
import {
  currentAccount, currentInstitutionDirectory, type Account, type InstitutionDirectory,
} from '../auth';
import {
  addMembership, assignRole, createCampus, createInstitution, executeOfficeAction,
  removeMembership, removeRole, selectInstitution,
} from '../auth-actions';
import { DashboardShell } from '../dashboard-shell';
import {
  canManageInstitution, canPerformOfficeActions, INSTITUTION_ROLES, ROLE_BADGE_CLASS, ROLE_LABELS,
} from '../roles';
import { SiteFooter } from '../site-footer';
import { SiteHeader } from '../site-header';

export const dynamic = 'force-dynamic';

export default async function InstitutionsPage({ searchParams }: {
  searchParams: Promise<{
    campus?: string;
    code?: string;
    institution?: string;
    institutionCreated?: string;
    membership?: string;
    role?: string;
    office?: string;
  }>;
}) {
  let account: Account | null;
  try { account = await currentAccount(); } catch {
    return (
      <main>
        <SiteHeader activePath="/institutions" account={null} />
        <section className="dash-card">
          <h1>Institutions unavailable</h1>
          <p role="alert" className="alert alert-danger">
            We cannot verify your session right now. Please refresh to try again.
          </p>
          <Link href="/institutions" className="btn-link">Try again</Link>
        </section>
        <SiteFooter signedIn={false} />
      </main>
    );
  }
  if (!account) redirect('/login');

  let directory: InstitutionDirectory | null = null;
  let unavailable = false;
  try { directory = await currentInstitutionDirectory(); } catch { unavailable = true; }
  if (!unavailable && !directory) redirect('/login');

  const params = await searchParams;
  const createdMessage = params.institutionCreated === 'created'
    ? { kind: 'success', text: `Institution ${params.code ?? ''} created with Institution Admin access.`.trim() }
    : params.institutionCreated === 'duplicate'
      ? { kind: 'danger', text: 'An institution with that code already exists.' }
      : params.institutionCreated === 'invalid'
        ? { kind: 'danger', text: 'Enter a valid institution code (2–24 letters, numbers, hyphens, or underscores), name (2–80 characters), and type.' }
        : params.institutionCreated === 'unavailable'
          ? { kind: 'danger', text: 'The institution could not be created right now. Please try again.' }
          : null;

  const membershipMessage = params.membership === 'added'
    ? { kind: 'success', text: 'Membership added to the selected institution.' }
    : params.membership === 'removed'
      ? { kind: 'success', text: 'Membership removed.' }
      : params.membership === 'duplicate'
        ? { kind: 'danger', text: 'That user is already a member of this institution.' }
        : params.membership === 'notfound'
          ? { kind: 'danger', text: 'No account was found for that email address.' }
          : params.membership === 'forbidden'
            ? { kind: 'danger', text: 'You do not have Institution Admin permission to manage memberships for that institution.' }
            : params.membership === 'invalid'
              ? { kind: 'danger', text: 'Select an authorized institution and enter a valid user email.' }
              : params.membership === 'unavailable'
                ? { kind: 'danger', text: 'Membership changes could not be saved right now. Please try again.' }
                : null;

  const roleMessage = params.role === 'assigned'
    ? { kind: 'success', text: 'Role assigned to member.' }
    : params.role === 'removed'
      ? { kind: 'success', text: 'Role removed from member.' }
      : params.role === 'duplicate'
        ? { kind: 'danger', text: 'That member already holds this role in this institution.' }
        : params.role === 'lastadmin'
          ? { kind: 'danger', text: 'An institution must retain at least one Institution Admin.' }
          : params.role === 'forbidden'
            ? { kind: 'danger', text: 'You do not have Institution Admin permission to manage roles for that institution.' }
            : params.role === 'invalid'
              ? { kind: 'danger', text: 'Select a valid member and role.' }
              : params.role === 'unavailable'
                ? { kind: 'danger', text: 'Role changes could not be saved right now. Please try again.' }
                : null;

  const officeMessage = params.office === 'executed'
    ? { kind: 'success', text: 'Office action recorded for the selected institution.' }
    : params.office === 'forbidden'
      ? { kind: 'danger', text: 'Permission denied: only a Registrar or Institution Admin in that institution can perform office actions.' }
      : params.office === 'invalid'
        ? { kind: 'danger', text: 'Enter a valid office action title (2–80 characters) and optional notes (up to 240 characters).' }
        : params.office === 'unavailable'
          ? { kind: 'danger', text: 'The office action could not be saved right now. Please try again.' }
          : null;

  const campusMessage = params.campus === 'created'
    ? { kind: 'success', text: `Campus ${params.code ?? ''} added to the selected institution.`.trim() }
    : params.campus === 'duplicate'
      ? { kind: 'danger', text: 'Campus code already exists in this institution.' }
      : params.campus === 'forbidden'
        ? { kind: 'danger', text: 'Permission denied: only a Registrar or Institution Admin in that institution can add campuses.' }
        : params.campus === 'invalid'
          ? { kind: 'danger', text: 'Enter a valid institution, campus code (1–24 letters, numbers, hyphens, or underscores), and name (2–80 characters).' }
          : params.campus === 'unavailable'
            ? { kind: 'danger', text: 'The campus could not be saved right now. Please try again.' }
            : null;

  const institutionMessage = params.institution === 'updated'
    ? { kind: 'success', text: 'Active institution updated.' }
    : params.institution === 'forbidden'
      ? { kind: 'danger', text: 'You do not have access to that institution.' }
      : params.institution === 'invalid'
        ? { kind: 'danger', text: 'Choose a valid institution from your memberships.' }
        : params.institution === 'unavailable'
          ? { kind: 'danger', text: 'Your active institution could not be updated. Please try again.' }
          : null;

  const institutions = directory?.institutions ?? [];
  const activeInstitution = institutions.find((item) => item.id === directory?.activeInstitutionId) ?? null;
  const activeRoles = activeInstitution?.currentUserRoles ?? [];
  const totalCampuses = institutions.reduce((sum, item) => sum + item.campuses.length, 0);
  const totalOfficeActions = institutions.reduce((sum, item) => sum + item.officeActions.length, 0);
  const totalMembers = institutions.reduce((sum, item) => sum + item.memberships.length, 0);
  const officeCapableInstitutions = institutions.filter((item) => canPerformOfficeActions(item.currentUserRoles));
  const adminInstitutions = institutions.filter((item) => canManageInstitution(item.currentUserRoles));
  const defaultOfficeInstitutionId =
    (activeInstitution && canPerformOfficeActions(activeInstitution.currentUserRoles) ? activeInstitution.id : null)
    ?? officeCapableInstitutions[0]?.id ?? '';
  const defaultAdminInstitutionId =
    (activeInstitution && canManageInstitution(activeInstitution.currentUserRoles) ? activeInstitution.id : null)
    ?? adminInstitutions[0]?.id ?? '';

  return (
    <DashboardShell
      activePath="/institutions"
      account={account}
      activeInstitution={activeInstitution}
      activeRoles={activeRoles}
    >
      <section className="dash-banner" aria-labelledby="institutions-title">
        <div className="dash-banner-content">
          <div className="dash-session-pill">
            <span className="auth-live-dot" aria-hidden="true" />
            <span>Server-Enforced Institution &amp; Role Scope</span>
          </div>
          <p className="eyebrow" style={{ marginBottom: 6 }}>INSTITUTIONS, ROLES &amp; OFFICE PERMISSIONS</p>
          <h1 id="institutions-title" className="dash-title">Institutions, roles, and campuses</h1>
          <p className="dash-subtitle">
            Signed in as <strong>{account.name}</strong>. Manage school and college institutions, assign
            multiple scoped roles per person, and execute Registrar office actions enforced on the server.
          </p>
        </div>
        <div className="dash-banner-actions">
          <Link href="/account" className="btn-link btn-link-secondary">
            Dashboard overview
          </Link>
        </div>
      </section>

      {[createdMessage, membershipMessage, roleMessage, officeMessage, campusMessage, institutionMessage]
        .filter((msg): msg is NonNullable<typeof msg> => msg !== null)
        .map((msg, idx) => (
          <p key={idx} role={msg.kind === 'danger' ? 'alert' : 'status'}
             className={msg.kind === 'danger' ? 'alert alert-danger' : 'alert alert-success'}
             style={{ marginTop: 0 }}>
            {msg.text}
          </p>
        ))}

      {unavailable ? (
        <section className="dash-card">
          <p role="alert" className="alert alert-danger" style={{ margin: 0 }}>
            Your institutions and roles are temporarily unavailable. Please refresh to try again.
          </p>
        </section>
      ) : (
        <>
          <section className="dash-kpi-grid" aria-label="Institution summary">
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
              <p className="dash-kpi-note">{totalMembers} total memberships</p>
            </article>

            <article className="dash-kpi-card" style={{ animationDelay: '90ms' }}>
              <div className="dash-kpi-head">
                <span className="stat-label">Campuses</span>
                <span className="dash-kpi-icon" aria-hidden="true">
                  <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.75" width="18" height="18">
                    <path d="M10 2.8c2.9 0 5.2 2.2 5.2 5.1 0 3.7-5.2 9.3-5.2 9.3S4.8 11.6 4.8 7.9c0-2.9 2.3-5.1 5.2-5.1Z" />
                    <circle cx="10" cy="7.9" r="1.8" />
                  </svg>
                </span>
              </div>
              <p className="dash-kpi-value">{totalCampuses}</p>
              <p className="dash-kpi-note">Across authorized institutions</p>
            </article>

            <article className="dash-kpi-card" style={{ animationDelay: '140ms' }}>
              <div className="dash-kpi-head">
                <span className="stat-label">Office actions</span>
                <span className="dash-kpi-icon" aria-hidden="true">
                  <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.75" width="18" height="18">
                    <path d="M6 3.5h8a1.5 1.5 0 0 1 1.5 1.5v10A1.5 1.5 0 0 1 14 16.5H6A1.5 1.5 0 0 1 4.5 15V5A1.5 1.5 0 0 1 6 3.5Z" />
                    <path d="M7.5 8h5M7.5 11.5h3.5" strokeLinecap="round" />
                  </svg>
                </span>
              </div>
              <p className="dash-kpi-value">{totalOfficeActions}</p>
              <p className="dash-kpi-note">Audited registrar operations</p>
            </article>

            <article className="dash-kpi-card" style={{ animationDelay: '190ms' }}>
              <div className="dash-kpi-head">
                <span className="stat-label">Active context</span>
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
                {activeInstitution ? activeInstitution.name : 'Choose an institution below'}
              </p>
            </article>
          </section>

          <div className="dash-stack">
            <section className="dash-card" aria-labelledby="add-institution-heading">
              <p className="eyebrow" style={{ marginBottom: 4 }}>PROVISIONING</p>
              <h2 id="add-institution-heading">Add institution</h2>
              <p className="muted" style={{ marginTop: 0 }}>
                Create a new School or College. Your account receives <strong>Institution Admin</strong> membership
                automatically for the institution you create.
              </p>
              <form id="add-institution-form" action={createInstitution} className="auth-form" style={{ maxWidth: '100%' }}>
                <input type="hidden" name="returnTo" value="/institutions" />
                <div className="dash-form-grid-3">
                  <div className="field">
                    <label htmlFor="dir-inst-type">Institution type</label>
                    <select id="dir-inst-type" name="type" defaultValue="SCHOOL" required>
                      <option value="SCHOOL">School</option>
                      <option value="COLLEGE">College</option>
                    </select>
                  </div>
                  <div className="field">
                    <label htmlFor="dir-inst-code">Institution code</label>
                    <input
                      id="dir-inst-code"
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
                    <label htmlFor="dir-inst-name">Institution name</label>
                    <input
                      id="dir-inst-name"
                      name="name"
                      type="text"
                      placeholder="North Public School"
                      minLength={2}
                      maxLength={80}
                      required
                    />
                  </div>
                </div>
                <div>
                  <button type="submit">Add institution</button>
                </div>
              </form>
            </section>

            {institutions.length === 0 ? (
              <section className="dash-card">
                <h2>No institutions assigned</h2>
                <p className="empty-box">
                  You do not have any institution memberships yet. Use <strong>Add institution</strong> above or
                  contact an institution administrator to grant your account access.
                </p>
                <div className="actions-row">
                  <Link href="/account" className="btn-link btn-link-secondary">Back to account</Link>
                </div>
              </section>
            ) : (
              <>
                <div className="grid-2" style={{ margin: 0 }}>
                  <section className="dash-card" aria-labelledby="office-action-heading">
                    <p className="eyebrow" style={{ marginBottom: 4 }}>OPERATIONS</p>
                    <h2 id="office-action-heading">Office actions (Registrar &amp; Admin)</h2>
                    <p className="muted" style={{ marginTop: 0 }}>
                      Record an authorized office action for an institution where you hold{' '}
                      <strong>Registrar</strong> or <strong>Institution Admin</strong>. Students, Teachers,
                      Guardians, and administrators from other institutions are denied on the server.
                    </p>
                    {officeCapableInstitutions.length === 0 ? (
                      <p role="status" className="empty-box" style={{ marginBottom: 0 }}>
                        Restricted: your current roles do not permit office actions. Requires{' '}
                        <strong>Registrar</strong> or <strong>Institution Admin</strong> in the target institution.
                      </p>
                    ) : (
                      <form id="office-action-form" action={executeOfficeAction} className="auth-form">
                        <div className="field">
                          <label htmlFor="office-institution">Institution</label>
                          <select id="office-institution" name="institutionId" defaultValue={defaultOfficeInstitutionId} required>
                            {officeCapableInstitutions.map((institution) => (
                              <option key={institution.id} value={institution.id}>
                                {institution.name} ({institution.code}) — {institution.type === 'SCHOOL' ? 'School' : 'College'}
                              </option>
                            ))}
                          </select>
                        </div>
                        <div className="field">
                          <label htmlFor="office-action-title">Action title</label>
                          <input
                            id="office-action-title"
                            name="action"
                            type="text"
                            placeholder="Verify enrollment roster"
                            minLength={2}
                            maxLength={80}
                            required
                          />
                        </div>
                        <div className="field">
                          <label htmlFor="office-action-notes">Notes (optional)</label>
                          <input
                            id="office-action-notes"
                            name="notes"
                            type="text"
                            placeholder="Term readiness confirmed by registrar"
                            maxLength={240}
                          />
                        </div>
                        <button type="submit">Execute office action</button>
                      </form>
                    )}
                  </section>

                  <section className="dash-card" aria-labelledby="add-campus-heading">
                    <p className="eyebrow" style={{ marginBottom: 4 }}>CAMPUS DIRECTORY</p>
                    <h2 id="add-campus-heading">Add campus (Registrar &amp; Admin)</h2>
                    <p className="muted" style={{ marginTop: 0 }}>
                      Campus codes are unique within each institution. Requires <strong>Registrar</strong> or{' '}
                      <strong>Institution Admin</strong> in the target institution.
                    </p>
                    {officeCapableInstitutions.length === 0 ? (
                      <p role="status" className="empty-box" style={{ marginBottom: 0 }}>
                        Restricted: adding campuses requires <strong>Registrar</strong> or{' '}
                        <strong>Institution Admin</strong> in the target institution.
                      </p>
                    ) : (
                      <form id="add-campus-form" action={createCampus} className="auth-form">
                        <div className="field">
                          <label htmlFor="campus-institution">Institution</label>
                          <select id="campus-institution" name="institutionId" defaultValue={defaultOfficeInstitutionId} required>
                            {officeCapableInstitutions.map((institution) => (
                              <option key={institution.id} value={institution.id}>
                                {institution.name} ({institution.code}) — {institution.type === 'SCHOOL' ? 'School' : 'College'}
                              </option>
                            ))}
                          </select>
                        </div>
                        <div className="field">
                          <label htmlFor="campus-code">Campus code</label>
                          <input
                            id="campus-code"
                            name="code"
                            type="text"
                            placeholder="MAIN"
                            maxLength={24}
                            pattern="[A-Za-z0-9][A-Za-z0-9_-]{0,23}"
                            required
                          />
                        </div>
                        <div className="field">
                          <label htmlFor="campus-name">Campus name</label>
                          <input
                            id="campus-name"
                            name="name"
                            type="text"
                            placeholder="Main Campus"
                            minLength={2}
                            maxLength={80}
                            required
                          />
                        </div>
                        <button type="submit">Add campus</button>
                      </form>
                    )}
                  </section>
                </div>

                <section className="dash-card" aria-labelledby="add-membership-heading">
                  <p className="eyebrow" style={{ marginBottom: 4 }}>ACCESS CONTROL</p>
                  <h2 id="add-membership-heading">Grant institution membership &amp; roles (Institution Admin)</h2>
                  <p className="muted" style={{ marginTop: 0 }}>
                    Add an existing user by email and assign one or more scoped roles in your administered institution.
                  </p>
                  {adminInstitutions.length === 0 ? (
                    <p role="status" className="empty-box" style={{ marginBottom: 0 }}>
                      Restricted: only an <strong>Institution Admin</strong> can grant memberships or assign roles.
                    </p>
                  ) : (
                    <form id="add-membership-form" action={addMembership} className="auth-form" style={{ maxWidth: '100%' }}>
                      <div className="grid-2" style={{ margin: 0 }}>
                        <div className="field">
                          <label htmlFor="member-institution">Institution</label>
                          <select id="member-institution" name="institutionId" defaultValue={defaultAdminInstitutionId} required>
                            {adminInstitutions.map((institution) => (
                              <option key={institution.id} value={institution.id}>
                                {institution.name} ({institution.code}) — {institution.type === 'SCHOOL' ? 'School' : 'College'}
                              </option>
                            ))}
                          </select>
                        </div>
                        <div className="field">
                          <label htmlFor="member-email">User email</label>
                          <input
                            id="member-email"
                            name="email"
                            type="email"
                            placeholder="user@example.com"
                            maxLength={254}
                            required
                          />
                        </div>
                      </div>
                      <div className="field">
                        <span style={{ fontSize: '0.9rem', fontWeight: 650 }}>Initial roles (select zero or more)</span>
                        <div className="checkbox-grid">
                          {INSTITUTION_ROLES.map((role) => (
                            <label key={role} className="checkbox-item">
                              <input type="checkbox" name="roles" value={role} />
                              <span>{ROLE_LABELS[role]}</span>
                            </label>
                          ))}
                        </div>
                      </div>
                      <div>
                        <button type="submit">Add member</button>
                      </div>
                    </form>
                  )}
                </section>

                <div className="grid-2" style={{ margin: 0 }}>
                  {institutions.map((institution) => {
                    const isActive = institution.id === activeInstitution?.id;
                    const isAdmin = canManageInstitution(institution.currentUserRoles);
                    return (
                      <section key={institution.id} className="dash-card" aria-labelledby={`inst-${institution.id}`}>
                        <div className="card-header">
                          <div>
                            <div className="badge-row" style={{ marginBottom: 8 }}>
                              <span className={institution.type === 'SCHOOL' ? 'badge badge-school' : 'badge badge-college'}>
                                {institution.type === 'SCHOOL' ? 'School' : 'College'}
                              </span>
                              <span className="badge badge-code">{institution.code}</span>
                              {isActive && <span className="badge badge-active">Active</span>}
                            </div>
                            <h2 id={`inst-${institution.id}`} style={{ margin: 0 }}>{institution.name}</h2>
                            <div className="badge-row" style={{ marginTop: 10 }}>
                              <span className="muted">Your roles:</span>
                              {institution.currentUserRoles.length === 0 ? (
                                <span className="badge badge-code">None</span>
                              ) : institution.currentUserRoles.map((role) => (
                                <span key={role} className={`badge ${ROLE_BADGE_CLASS[role]}`}>
                                  {ROLE_LABELS[role]}
                                </span>
                              ))}
                            </div>
                          </div>
                          {!isActive && (
                            <form action={selectInstitution}>
                              <input type="hidden" name="institutionId" value={institution.id} />
                              <input type="hidden" name="returnTo" value="/institutions" />
                              <button type="submit" className="button-secondary button-sm">Set active</button>
                            </form>
                          )}
                        </div>

                        <h3 style={{ marginTop: 12 }}>Campuses</h3>
                        {institution.campuses.length === 0 ? (
                          <p className="empty-box">
                            No campuses added to this institution yet.
                          </p>
                        ) : (
                          <table className="campus-table">
                            <thead>
                              <tr>
                                <th>Code</th>
                                <th>Campus name</th>
                              </tr>
                            </thead>
                            <tbody>
                              {institution.campuses.map((campus) => (
                                <tr key={campus.id}>
                                  <td><span className="badge badge-code">{campus.code}</span></td>
                                  <td>{campus.name}</td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        )}

                        <h3 style={{ marginTop: 20 }}>Recent office actions</h3>
                        {institution.officeActions.length === 0 ? (
                          <p className="empty-box">No office actions recorded yet.</p>
                        ) : (
                          <ul className="office-log">
                            {institution.officeActions.map((entry) => (
                              <li key={entry.id}>
                                <strong>{entry.action}</strong>
                                {entry.notes && <div className="muted">{entry.notes}</div>}
                                <div className="muted">By {entry.performedBy.name} ({entry.performedBy.email})</div>
                              </li>
                            ))}
                          </ul>
                        )}

                        <h3 style={{ marginTop: 20 }}>Members &amp; scoped roles</h3>
                        <table className="campus-table">
                          <thead>
                            <tr>
                              <th>Member &amp; roles</th>
                              {isAdmin && <th>Manage</th>}
                            </tr>
                          </thead>
                          <tbody>
                            {institution.memberships.map((member) => (
                              <tr key={member.id}>
                                <td>
                                  <strong>{member.name}</strong>
                                  <div className="muted">{member.email}</div>
                                  <div className="badge-row" style={{ marginTop: 8 }}>
                                    {member.roles.length === 0 ? (
                                      <span className="badge badge-code">No roles</span>
                                    ) : member.roles.map((entry) => (
                                      <span key={entry.id} className="role-chip">
                                        <span className={`badge ${ROLE_BADGE_CLASS[entry.role]}`}>
                                          {ROLE_LABELS[entry.role]}
                                        </span>
                                        {isAdmin && (
                                          <form action={removeRole} style={{ display: 'inline' }}>
                                            <input type="hidden" name="roleId" value={entry.id} />
                                            <button
                                              type="submit"
                                              className="role-remove-btn"
                                              aria-label={`Remove ${ROLE_LABELS[entry.role]} from ${member.name}`}
                                            >
                                              ×
                                            </button>
                                          </form>
                                        )}
                                      </span>
                                    ))}
                                  </div>
                                  {isAdmin && (
                                    <form action={assignRole} className="inline-form">
                                      <input type="hidden" name="membershipId" value={member.id} />
                                      <select
                                        name="role"
                                        aria-label={`Assign role to ${member.name}`}
                                        defaultValue="REGISTRAR"
                                      >
                                        {INSTITUTION_ROLES.map((role) => (
                                          <option key={role} value={role}>{ROLE_LABELS[role]}</option>
                                        ))}
                                      </select>
                                      <button type="submit" className="button-secondary button-sm">Assign role</button>
                                    </form>
                                  )}
                                </td>
                                {isAdmin && (
                                  <td>
                                    <form action={removeMembership}>
                                      <input type="hidden" name="membershipId" value={member.id} />
                                      <button type="submit" className="button-secondary button-sm">Remove</button>
                                    </form>
                                  </td>
                                )}
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </section>
                    );
                  })}
                </div>
              </>
            )}
          </div>
        </>
      )}
    </DashboardShell>
  );
}
