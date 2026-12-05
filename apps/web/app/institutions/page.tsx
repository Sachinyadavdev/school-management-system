import Link from 'next/link';
import { redirect } from 'next/navigation';
import {
  currentAccount, currentInstitutionDirectory, type Account, type InstitutionDirectory,
} from '../auth';
import { createCampus, selectInstitution } from '../auth-actions';

export const dynamic = 'force-dynamic';

export default async function InstitutionsPage({ searchParams }: {
  searchParams: Promise<{ campus?: string; code?: string; institution?: string }>;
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
          <nav aria-label="Primary"><Link href="/">Home</Link></nav>
        </header>
        <section>
          <h1>Institutions unavailable</h1>
          <p role="alert" className="alert alert-danger">
            We cannot verify your session right now. Please refresh to try again.
          </p>
          <Link href="/institutions" className="btn-link">Try again</Link>
        </section>
      </main>
    );
  }
  if (!account) redirect('/login');

  let directory: InstitutionDirectory | null = null;
  let unavailable = false;
  try { directory = await currentInstitutionDirectory(); } catch { unavailable = true; }
  if (!unavailable && !directory) redirect('/login');

  const params = await searchParams;
  const campusMessage = params.campus === 'created'
    ? { kind: 'success', text: `Campus ${params.code ?? ''} added to the selected institution.`.trim() }
    : params.campus === 'duplicate'
      ? { kind: 'danger', text: 'Campus code already exists in this institution.' }
      : params.campus === 'forbidden'
        ? { kind: 'danger', text: 'You do not have access to that institution.' }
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
  const totalCampuses = institutions.reduce((sum, item) => sum + item.campuses.length, 0);
  const schoolCount = institutions.filter((item) => item.type === 'SCHOOL').length;
  const collegeCount = institutions.filter((item) => item.type === 'COLLEGE').length;
  const defaultInstitutionId = activeInstitution?.id ?? institutions[0]?.id ?? '';

  return (
    <main>
      <header className="topbar">
        <Link href="/" className="brand">
          <span className="brand-mark" aria-hidden="true">SC</span>
          <span>School &amp; College</span>
        </Link>
        <nav aria-label="Primary">
          <Link href="/">Home</Link>
          <Link href="/institutions" aria-current="page">Institutions</Link>
          <Link href="/account">My account</Link>
        </nav>
      </header>

      <div className="page-header">
        <p className="eyebrow">INSTITUTIONS &amp; CAMPUSES</p>
        <h1>Institutions and campuses</h1>
        <p className="intro">
          Signed in as <strong>{account.name}</strong>. Review your authorized school and college
          institutions and manage campuses scoped to each institution.
        </p>
      </div>

      {campusMessage && (
        <p role={campusMessage.kind === 'danger' ? 'alert' : 'status'}
           className={campusMessage.kind === 'danger' ? 'alert alert-danger' : 'alert alert-success'}>
          {campusMessage.text}
        </p>
      )}
      {institutionMessage && (
        <p role={institutionMessage.kind === 'danger' ? 'alert' : 'status'}
           className={institutionMessage.kind === 'danger' ? 'alert alert-danger' : 'alert alert-success'}>
          {institutionMessage.text}
        </p>
      )}

      {unavailable ? (
        <section>
          <p role="alert" className="alert alert-danger">
            Your institutions and campuses are temporarily unavailable. Please refresh to try again.
          </p>
        </section>
      ) : (
        <>
          <div className="stats-row" aria-label="Institution summary">
            <div className="stat-card">
              <p className="stat-label">Authorized institutions</p>
              <p className="stat-value">{institutions.length}</p>
            </div>
            <div className="stat-card">
              <p className="stat-label">Schools / Colleges</p>
              <p className="stat-value">{schoolCount} / {collegeCount}</p>
            </div>
            <div className="stat-card">
              <p className="stat-label">Total campuses</p>
              <p className="stat-value">{totalCampuses}</p>
            </div>
            <div className="stat-card">
              <p className="stat-label">Active context</p>
              <p className="stat-value-sm">
                {activeInstitution ? `${activeInstitution.name} (${activeInstitution.code})` : 'None selected'}
              </p>
            </div>
          </div>

          {institutions.length === 0 ? (
            <section>
              <h2>No institutions assigned</h2>
              <p className="empty-box">
                You do not have any institution memberships yet. Contact your administrator to request access.
              </p>
              <div className="actions-row">
                <Link href="/account" className="btn-link btn-link-secondary">Back to account</Link>
              </div>
            </section>
          ) : (
            <>
              <section aria-labelledby="add-campus-heading">
                <h2 id="add-campus-heading">Add campus to an authorized institution</h2>
                <p className="muted" style={{ marginTop: 0 }}>
                  Campus codes are unique within each institution. Both a school and a college can each have a{' '}
                  <code>MAIN</code> campus, while duplicate codes inside the same institution are rejected.
                </p>
                <form id="add-campus-form" action={createCampus} className="auth-form">
                  <div className="field">
                    <label htmlFor="campus-institution">Institution</label>
                    <select id="campus-institution" name="institutionId" defaultValue={defaultInstitutionId} required>
                      {institutions.map((institution) => (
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
              </section>

              <div className="grid-2">
                {institutions.map((institution) => {
                  const isActive = institution.id === activeInstitution?.id;
                  return (
                    <section key={institution.id} aria-labelledby={`inst-${institution.id}`}>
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
                        </div>
                        {!isActive && (
                          <form action={selectInstitution}>
                            <input type="hidden" name="institutionId" value={institution.id} />
                            <input type="hidden" name="returnTo" value="/institutions" />
                            <button type="submit" className="button-secondary button-sm">Set active</button>
                          </form>
                        )}
                      </div>

                      {institution.campuses.length === 0 ? (
                        <p className="empty-box" style={{ marginBottom: 0 }}>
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
                    </section>
                  );
                })}
              </div>
            </>
          )}
        </>
      )}
    </main>
  );
}
