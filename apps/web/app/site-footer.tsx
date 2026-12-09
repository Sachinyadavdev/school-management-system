import Link from 'next/link';

export function SiteFooter({
  signedIn,
  healthy,
}: {
  signedIn: boolean;
  healthy?: boolean;
}) {
  const workspaceHref = signedIn ? '/institutions' : '/login';

  return (
    <footer className="site-footer" aria-label="Site footer">
      <div className="footer-grid">
        <div className="footer-brand-col">
          <Link href="/" className="footer-brand">
            <span className="brand-mark" aria-hidden="true">SC</span>
            <span>School &amp; College Management System</span>
          </Link>
          <p className="footer-desc">
            Unified operations for schools, colleges, and their campuses—built with isolated
            institution memberships, scoped role permissions, and PostgreSQL persistence.
          </p>
          {typeof healthy === 'boolean' ? (
            <div className={healthy ? 'footer-status footer-status-ok' : 'footer-status footer-status-warn'}>
              <span className="status-dot" aria-hidden="true" />
              <span>{healthy ? 'PostgreSQL & API operational' : 'Service attention required'}</span>
            </div>
          ) : (
            <div className="footer-status footer-status-neutral">
              <span className="status-dot" aria-hidden="true" />
              <span>Server-enforced session &amp; institution scope</span>
            </div>
          )}
        </div>

        <div>
          <p className="footer-heading">Explore</p>
          <ul className="footer-list">
            <li><Link href="/">Home</Link></li>
            <li><Link href="/modules">Modules</Link></li>
            <li><Link href="/about">About</Link></li>
            <li><Link href="/contact">Contact</Link></li>
          </ul>
        </div>

        <div>
          <p className="footer-heading">Workspace</p>
          <ul className="footer-list">
            {signedIn ? (
              <>
                <li><Link href="/institutions">Institutions &amp; roles</Link></li>
                <li><Link href="/account">My account</Link></li>
              </>
            ) : (
              <li><Link href="/login">Sign in</Link></li>
            )}
            <li><Link href={workspaceHref}>Campus directory</Link></li>
          </ul>
        </div>

        <div>
          <p className="footer-heading">Platform stack</p>
          <div className="footer-tags">
            <span className="footer-tag">Next.js App Router</span>
            <span className="footer-tag">NestJS API</span>
            <span className="footer-tag">Prisma + PostgreSQL</span>
            <span className="footer-tag">OWASP scrypt</span>
          </div>
        </div>
      </div>

      <div className="footer-bottom">
        <span>School and College Management System · Foundation Workspace</span>
        <div className="footer-pills">
          <span className="footer-pill">School</span>
          <span className="footer-pill">College</span>
          <span className="footer-pill">5 Scoped Roles</span>
        </div>
      </div>
    </footer>
  );
}
