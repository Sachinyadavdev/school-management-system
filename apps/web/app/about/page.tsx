import Link from 'next/link';
import { currentAccount, currentInstitutionContext } from '../auth';
import { SiteFooter } from '../site-footer';
import { SiteHeader } from '../site-header';

export const dynamic = 'force-dynamic';

export default async function AboutPage() {
  const account = await currentAccount().catch(() => null);
  const context = account ? await currentInstitutionContext().catch(() => null) : null;
  const activeInstitution = context?.activeInstitution ?? null;

  return (
    <main>
      <SiteHeader activePath="/about" account={account} activeInstitution={activeInstitution} />

      <div className="page-header">
        <p className="eyebrow">ABOUT THE PLATFORM</p>
        <h1>Built to unify school and college administration</h1>
        <p className="intro">
          The School and College Management System provides one cohesive workspace for K–12 schools,
          colleges, and multi-campus institutions without compromising data boundaries.
        </p>
      </div>

      <div className="grid-2">
        <section>
          <h2>Unified multi-institution design</h2>
          <p className="muted">
            Administrators, registrars, faculty, students, and guardians often interact with more than
            one campus or institution. Accounts remain independent of individual institutions, allowing
            authorized members to switch context seamlessly while keeping permissions strictly scoped.
          </p>
        </section>

        <section>
          <h2>Server-enforced boundaries</h2>
          <p className="muted">
            Every institution lookup, campus creation, role assignment, and office action is verified
            against live database memberships and scoped roles on the server—ensuring users only see
            and act within the institutions they belong to.
          </p>
        </section>
      </div>

      <section>
        <h2>Ready to get started?</h2>
        <p className="muted" style={{ marginBottom: 16 }}>
          {account
            ? 'Open your workspace to manage institutions, campuses, and scoped role assignments.'
            : 'Sign in with your institutional account to access your schools, colleges, and campuses.'}
        </p>
        <div className="actions-row" style={{ marginTop: 0 }}>
          {account ? (
            <>
              <Link href="/institutions" className="btn-link">Open institutions</Link>
              <Link href="/account" className="btn-link btn-link-secondary">My account</Link>
            </>
          ) : (
            <>
              <Link href="/login" className="btn-link">Sign in</Link>
              <Link href="/contact" className="btn-link btn-link-secondary">Contact support</Link>
            </>
          )}
        </div>
      </section>

      <SiteFooter signedIn={Boolean(account)} />
    </main>
  );
}
