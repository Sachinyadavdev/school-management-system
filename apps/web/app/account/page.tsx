import Link from 'next/link';
import { redirect } from 'next/navigation';
import { currentAccount, currentInstitutionContext, type Account, type InstitutionContext } from '../auth';
import { logout, selectInstitution } from '../auth-actions';

export const dynamic = 'force-dynamic';

export default async function AccountPage({ searchParams }: {
  searchParams: Promise<{ error?: string; institution?: string }>;
}) {
  let account: Account | null;
  try { account = await currentAccount(); } catch {
    return <main><h1>Account unavailable</h1><p role="alert">We cannot verify your session right now. Please refresh to try again.</p><Link href="/">Home</Link></main>;
  }
  if (!account) redirect('/login');
  let context: InstitutionContext | null = null;
  let contextUnavailable = false;
  try { context = await currentInstitutionContext(); } catch { contextUnavailable = true; }
  if (!contextUnavailable && !context) redirect('/login');
  const params = await searchParams;
  const institutionError = params.institution === 'forbidden' ? 'You do not have access to that institution.'
    : params.institution === 'invalid' ? 'Choose an institution from your memberships.'
    : params.institution === 'unavailable' ? 'Your institution could not be changed. Please try again.' : null;
  return <main>
    <Link href="/">Home</Link>
    <h1>Your account</h1>
    <section>
      <h2>Signed in as {account.name}</h2>
      <p>{account.email}</p>
      <p>Your session stays active when you refresh this page.</p>
      {params.error === 'logout' && <p role="alert" className="unavailable">Sign-out could not be completed. Please try again.</p>}
      <form action={logout}><button type="submit">Sign out</button></form>
    </section>
    <section aria-labelledby="institution-heading">
      <h2 id="institution-heading">Active institution</h2>
      {contextUnavailable ? <p role="alert">Your institutions are temporarily unavailable. Please refresh to try again.</p>
        : context && <>
          <p id="active-institution">{context.activeInstitution
            ? `Current institution: ${context.activeInstitution.name} (${context.activeInstitution.code})`
            : 'No active institution selected.'}</p>
          {params.institution === 'updated' && <p role="status">Your active institution has been updated.</p>}
          {institutionError && <p role="alert" className="unavailable">{institutionError}</p>}
          {context.institutions.length === 0
            ? <p>You do not have any institution memberships yet. Contact your administrator to request access.</p>
            : <form id="institution-selector" action={selectInstitution} className="auth-form">
              <label htmlFor="institutionId">Institution</label>
              <select id="institutionId" name="institutionId" defaultValue={context.activeInstitution?.id ?? ''} required>
                <option value="" disabled>Choose an institution</option>
                {context.institutions.map((institution) => <option key={institution.id} value={institution.id}>
                  {institution.name} ({institution.code}) — {institution.type === 'SCHOOL' ? 'School' : 'College'}
                </option>)}
              </select>
              <button type="submit">Use institution</button>
              <p className="muted">This choice applies to your current session. Your account stays the same.</p>
            </form>}
        </>}
    </section>
  </main>;
}
