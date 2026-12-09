import Link from 'next/link';
import type { Account, Institution } from './auth';

export type NavPath =
  | '/'
  | '/modules'
  | '/about'
  | '/contact'
  | '/institutions'
  | '/account'
  | '/login';

function initialsFor(name: string) {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'U';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export function SiteHeader({
  activePath,
  account,
  activeInstitution,
}: {
  activePath: NavPath;
  account: Account | null;
  activeInstitution?: Institution | null;
}) {
  const navItems: Array<{ href: NavPath; label: string }> = account
    ? [
        { href: '/', label: 'Home' },
        { href: '/modules', label: 'Modules' },
        { href: '/institutions', label: 'Institutions' },
        { href: '/about', label: 'About' },
        { href: '/contact', label: 'Contact' },
        { href: '/account', label: 'My account' },
      ]
    : [
        { href: '/', label: 'Home' },
        { href: '/modules', label: 'Modules' },
        { href: '/about', label: 'About' },
        { href: '/contact', label: 'Contact' },
      ];

  return (
    <header className="site-header">
      <div className="header-inner">
        <Link href="/" className="brand">
          <span className="brand-mark" aria-hidden="true">SC</span>
          <span className="brand-text">
            <span className="brand-title">School &amp; College</span>
            <span className="brand-sub">Management System</span>
          </span>
        </Link>

        <nav className="nav-desktop" aria-label="Account">
          <div className="nav-menu">
            {navItems.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className="nav-link"
                aria-current={activePath === item.href ? 'page' : undefined}
              >
                {item.label}
              </Link>
            ))}
          </div>
        </nav>

        <div className="header-actions">
          {account ? (
            <>
              {activeInstitution ? (
                <Link href="/account" className="context-pill" title="Switch active institution">
                  <span
                    className={
                      activeInstitution.type === 'SCHOOL'
                        ? 'context-dot context-dot-school'
                        : 'context-dot context-dot-college'
                    }
                    aria-hidden="true"
                  />
                  <span>{activeInstitution.code}</span>
                </Link>
              ) : (
                <Link href="/account" className="context-pill context-pill-empty">
                  <span>Select institution</span>
                </Link>
              )}
              <Link href="/account" className="user-chip" aria-label={`Account profile for ${account.name}`}>
                <span className="user-avatar" aria-hidden="true">{initialsFor(account.name)}</span>
                <span className="user-name">{account.name}</span>
              </Link>
            </>
          ) : (
            <Link href="/login" className="nav-cta" aria-current={activePath === '/login' ? 'page' : undefined}>
              Sign in
            </Link>
          )}

          <details className="mobile-menu">
            <summary className="mobile-menu-toggle" aria-label="Toggle navigation menu">
              <span className="hamburger-icon" aria-hidden="true">
                <span />
                <span />
                <span />
              </span>
              <span>Menu</span>
            </summary>
            <div className="mobile-menu-panel">
              {account && (
                <div className="mobile-menu-profile">
                  <strong>{account.name}</strong>
                  <span className="muted">{account.email}</span>
                  {activeInstitution && (
                    <span className="badge badge-code" style={{ width: 'fit-content', marginTop: 4 }}>
                      {activeInstitution.name} ({activeInstitution.code})
                    </span>
                  )}
                </div>
              )}
              <nav className="mobile-menu-links" aria-label="Mobile navigation">
                {navItems.map((item) => (
                  <Link
                    key={item.href}
                    href={item.href}
                    className="mobile-nav-link"
                    aria-current={activePath === item.href ? 'page' : undefined}
                  >
                    {item.label}
                  </Link>
                ))}
                {!account && (
                  <Link
                    href="/login"
                    className="mobile-nav-link"
                    aria-current={activePath === '/login' ? 'page' : undefined}
                  >
                    Sign in
                  </Link>
                )}
              </nav>
            </div>
          </details>
        </div>
      </div>
    </header>
  );
}
