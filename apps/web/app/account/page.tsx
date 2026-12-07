import Link from 'next/link';
import { redirect } from 'next/navigation';
import {
  currentAccount, currentInstitutionContext, currentInstitutionDirectory,
  type Account, type InstitutionContext, type InstitutionDirectory,
} from '../auth';
import { createInstitution, logout, selectInstitution } from '../auth-actions';
import { ROLE_BADGE_CLASS, ROLE_LABELS } from '../roles';

export const dynamic = 'force-dynamic';

export default async function AccountPage({ searchParams }: {
  searchParams: Promise<{ error?: string; institution?: string; institutionCreated?: string; code?: string }>;
}) {
  let account: Account | null;
  try { account = await currentAccount(); } catch {
    return (
      <main>
        <header className="topbar">
          <Link href="/" className="brand">
            <span className="brand-mark" aria-hidden="true">SC</span>
            <span>School &amp; College</span>
          </Link>
          <nav aria-label="Account"><Link href="/">Home</Link></nav>
        </header>
        <section>
          <h1>Account unavailable</h1>
          <p role="alert" className="alert alert-danger">
            We cannot verify your session right now. Please refresh to try again.
          </p>
          <Link href="/" className="btn-link">Home</Link>
        </section>
      </main>
    );
  }
  if (!account) redirect('/login');
  let context: InstitutionContext | null = null;
  let contextUnavailable = false;
  try { context = await currentInstitutionContext(); } catch { contextUnavailable = true; }
  if (!contextUnavailable && !context) redirect('/login');

  let directory: InstitutionDirectory | null = null;
  try { directory = await currentInstitutionDirectory(); } catch { directory = null; }
  const activeRoles = directory?.institutions.find(
    (item) => item.id === context?.activeInstitution?.id,
  )?.currentUserRoles ?? [];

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
      <header className="topbar">
        <Link href="/" className="brand">
          <span className="brand-mark" aria-hidden="true">SC</span>
          <span>School &amp; College</span>
        </Link>
        <nav aria-label="Primary">
          <Link href="/">Home</Link>
          <Link href="/institutions">Institutions</Link>
          <Link href="/account" aria-current="page">My account</Link>
        </nav>
      </header>

      <div className="page-header">
        <p className="eyebrow">ACCOUNT &amp; CONTEXT</p>
        <h1>Your account</h1>
        <p className="intro">Manage your current session, create institutions, and switch between your authorized memberships.</p>
      </div>

      <div className="grid-2">
        <section aria-labelledby="profile-heading">
          <h2 id="profile-heading">Signed in as {account.name}</h2>
          <p className="muted" style={{ marginTop: 0 }}>{account.email}</p>
          <p>Your session stays active when you refresh this page.</p>
          {params.error === 'logout' && (
            <p role="alert" className="alert alert-danger">Sign-out could not be completed. Please try again.</p>
          )}
          <form action={logout}>
            <button type="submit" className="button-secondary">Sign out</button>
          </form>
        </section>

        <section aria-labelledby="institution-heading">
          <div className="card-header">
            <h2 id="institution-heading" style={{ margin: 0 }}>Active institution</h2>
            {context?.activeInstitution && (
              <span className={context.activeInstitution.type === 'SCHOOL' ? 'badge badge-school' : 'badge badge-college'}>
                {context.activeInstitution.type === 'SCHOOL' ? 'School' : 'College'}
              </span>
            )}
          </div>

          {contextUnavailable ? (
            <p role="alert" className="alert alert-danger">
              Your institutions are temporarily unavailable. Please refresh to try again.
            </p>
          ) : context && (
            <>
              <p id="active-institution">
                {context.activeInstitution
                  ? `Current institution: ${context.activeInstitution.name} (${context.activeInstitution.code})`
                  : 'No active institution selected.'}
              </p>
              {context.activeInstitution && (
                <div className="badge-row" style={{ marginBottom: 14 }}>
                  <span className="muted">Your roles:</span>
                  {activeRoles.length === 0 ? (
                    <span className="badge badge-code">No roles assigned</span>
                  ) : activeRoles.map((role) => (
                    <span key={role} className={`badge ${ROLE_BADGE_CLASS[role]}`}>{ROLE_LABELS[role]}</span>
                  ))}
                </div>
              )}
              {params.institution === 'updated' && (
                <p role="status" className="alert alert-success">Your active institution has been updated.</p>
              )}
              {institutionError && <p role="alert" className="alert alert-danger">{institutionError}</p>}
              {context.institutions.length === 0 ? (
                <p className="empty-box">
                  You do not have any institution memberships yet. Create an institution below or contact your administrator to request access.
                </p>
              ) : (
                <form id="institution-selector" action={selectInstitution} className="auth-form">
                  <div className="field">
                    <label htmlFor="institutionId">Institution</label>
                    <select id="institutionId" name="institutionId" defaultValue={context.activeInstitution?.id ?? ''} required>
                      <option value="" disabled>Choose an institution</option>
                      {context.institutions.map((institution) => (
                        <option key={institution.id} value={institution.id}>
                          {institution.name} ({institution.code}) — {institution.type === 'SCHOOL' ? 'School' : 'College'}
                        </option>
                      ))}
                    </select>
                  </div>
                  <button type="submit">Use institution</button>
                  <p className="muted" style={{ margin: 0 }}>
                    This choice applies to your current session. Your account stays the same.
                  </p>
                </form>
              )}
              <div className="actions-row">
                <Link href="/institutions" className="btn-link btn-link-secondary">
                  View institutions, roles &amp; office actions
                </Link>
              </div>
            </>
          )}
        </section>
      </div>

      <section aria-labelledby="add-institution-heading">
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
    </main>
  );
}
