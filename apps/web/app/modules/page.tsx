import Link from 'next/link';
import { currentAccount, currentInstitutionContext } from '../auth';
import { SiteFooter } from '../site-footer';
import { SiteHeader } from '../site-header';

export const dynamic = 'force-dynamic';

export default async function ModulesPage() {
  const account = await currentAccount().catch(() => null);
  const context = account ? await currentInstitutionContext().catch(() => null) : null;
  const activeInstitution = context?.activeInstitution ?? null;

  return (
    <main>
      <SiteHeader activePath="/modules" account={account} activeInstitution={activeInstitution} />

      <div className="page-header">
        <p className="eyebrow">PLATFORM MODULES</p>
        <h1>Everything built for multi-campus administration</h1>
        <p className="intro">
          Explore the active capabilities powering schools, colleges, campus operations, and
          role-scoped office workflows.
        </p>
      </div>

      <div className="grid-2">
        <section className="feature-card">
          <span className="feature-icon" aria-hidden="true">01</span>
          <h2>Schools &amp; colleges directory</h2>
          <p className="muted" style={{ margin: 0 }}>
            Operate separate School and College institutions under a unified account while keeping
            every institution&apos;s data strictly isolated by server-verified membership.
          </p>
          <div className="badge-row" style={{ marginTop: 8 }}>
            <span className="badge badge-school">School</span>
            <span className="badge badge-college">College</span>
          </div>
        </section>

        <section className="feature-card">
          <span className="feature-icon" aria-hidden="true">02</span>
          <h2>Campus management</h2>
          <p className="muted" style={{ margin: 0 }}>
            Register campuses for each institution with per-institution unique campus codes, clear
            directory tables, and conflict-safe validation.
          </p>
          <div className="badge-row" style={{ marginTop: 8 }}>
            <span className="badge badge-code">Per-institution codes</span>
          </div>
        </section>

        <section className="feature-card">
          <span className="feature-icon" aria-hidden="true">03</span>
          <h2>Scoped role assignments</h2>
          <p className="muted" style={{ margin: 0 }}>
            Assign multiple roles per person within each institution—Institution Admin, Registrar,
            Teacher, Student, and Guardian—enforced on every request.
          </p>
          <div className="badge-row" style={{ marginTop: 8 }}>
            <span className="badge badge-admin">Admin</span>
            <span className="badge badge-registrar">Registrar</span>
            <span className="badge badge-teacher">Teacher</span>
            <span className="badge badge-student">Student</span>
            <span className="badge badge-guardian">Guardian</span>
          </div>
        </section>

        <section className="feature-card">
          <span className="feature-icon" aria-hidden="true">04</span>
          <h2>Office actions &amp; active context</h2>
          <p className="muted" style={{ margin: 0 }}>
            Switch your active institution per browser session without changing your login identity,
            and record Registrar or Admin office actions with audit attribution.
          </p>
          <div className="actions-row" style={{ marginTop: 8 }}>
            {account ? (
              <Link href="/institutions" className="btn-link">Open workspace</Link>
            ) : (
              <Link href="/login" className="btn-link">Sign in to access</Link>
            )}
          </div>
        </section>
      </div>

      <SiteFooter signedIn={Boolean(account)} />
    </main>
  );
}
