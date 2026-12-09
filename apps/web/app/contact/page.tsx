import Link from 'next/link';
import { currentAccount, currentInstitutionContext } from '../auth';
import { SiteFooter } from '../site-footer';
import { SiteHeader } from '../site-header';

export const dynamic = 'force-dynamic';

export default async function ContactPage() {
  const account = await currentAccount().catch(() => null);
  const context = account ? await currentInstitutionContext().catch(() => null) : null;
  const activeInstitution = context?.activeInstitution ?? null;

  return (
    <main>
      <SiteHeader activePath="/contact" account={account} activeInstitution={activeInstitution} />

      <div className="page-header">
        <p className="eyebrow">CONTACT &amp; SUPPORT</p>
        <h1>Get help with institution access and onboarding</h1>
        <p className="intro">
          Reach out to your Institution Administrator for membership or role updates, or review
          the support channels below.
        </p>
      </div>

      <div className="grid-2">
        <section>
          <h2>Membership &amp; role requests</h2>
          <p className="muted">
            Access to an existing school or college is granted by that institution&apos;s{' '}
            <strong>Institution Admin</strong>. Share your registered account email with your
            administrator so they can assign your membership and roles (Registrar, Teacher, Student,
            or Guardian).
          </p>
          {account ? (
            <div className="actions-row">
              <Link href="/institutions" className="btn-link">Manage institutions</Link>
            </div>
          ) : (
            <div className="actions-row">
              <Link href="/login" className="btn-link">Sign in to your account</Link>
            </div>
          )}
        </section>

        <section>
          <h2>Administrative support</h2>
          <ul className="workflow-list">
            <li className="workflow-step">
              <span className="step-num" aria-hidden="true">A</span>
              <div>
                <strong>Account &amp; Sign-in Help</strong>
                <div className="muted">Contact your campus IT desk or Institution Admin for account provisioning.</div>
              </div>
            </li>
            <li className="workflow-step">
              <span className="step-num" aria-hidden="true">B</span>
              <div>
                <strong>Campus &amp; Registrar Setup</strong>
                <div className="muted">Registrars and Institution Admins can register campuses directly in the workspace.</div>
              </div>
            </li>
            <li className="workflow-step">
              <span className="step-num" aria-hidden="true">C</span>
              <div>
                <strong>Explore Platform Modules</strong>
                <div className="muted">
                  Review available capabilities on the <Link href="/modules">Modules</Link> page.
                </div>
              </div>
            </li>
          </ul>
        </section>
      </div>

      <SiteFooter signedIn={Boolean(account)} />
    </main>
  );
}
