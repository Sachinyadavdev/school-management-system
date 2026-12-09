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
            Unified academic administration for schools, colleges, and multi-campus organizations
            with isolated memberships and role-based permissions.
          </p>
          {typeof healthy === 'boolean' ? (
            <div className={healthy ? 'footer-status footer-status-ok' : 'footer-status footer-status-warn'}>
              <span className="status-dot" aria-hidden="true" />
              <span>{healthy ? 'All services operational' : 'Service attention required'}</span>
            </div>
          ) : (
            <div className="footer-status footer-status-neutral">
              <span className="status-dot" aria-hidden="true" />
              <span>Protected multi-institution workspace</span>
            </div>
          )}
        </div>

        <div>
          <p className="footer-heading">Platform</p>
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
          <p className="footer-heading">Institutions &amp; Roles</p>
          <div className="footer-tags">
            <span className="footer-tag">Schools</span>
            <span className="footer-tag">Colleges</span>
            <span className="footer-tag">Registrars</span>
            <span className="footer-tag">Faculty &amp; Students</span>
          </div>
        </div>
      </div>

      <div className="footer-bottom">
        <span>School and College Management System</span>
        <div className="footer-pills">
          <span className="footer-pill">School</span>
          <span className="footer-pill">College</span>
          <span className="footer-pill">Multi-Campus</span>
        </div>
      </div>
    </footer>
  );
}
