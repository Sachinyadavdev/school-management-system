import Link from 'next/link';
import type { ReactNode } from 'react';
import type { Account, Institution } from './auth';
import { logout } from './auth-actions';
import { ROLE_BADGE_CLASS, ROLE_LABELS, type InstitutionRole } from './roles';
import { SiteFooter } from './site-footer';
import { SiteHeader } from './site-header';

function initialsFor(name: string) {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'U';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export function DashboardShell({
  activePath,
  account,
  activeInstitution,
  activeRoles = [],
  logoutError = false,
  children,
}: {
  activePath: '/account' | '/institutions';
  account: Account;
  activeInstitution: Institution | null;
  activeRoles?: InstitutionRole[];
  logoutError?: boolean;
  children: ReactNode;
}) {
  const sectionLinks = activePath === '/account'
    ? [
        { href: '#institution-heading', label: 'Switch institution' },
        { href: '#directory-preview-heading', label: 'Your institutions' },
        { href: '#activity-heading', label: 'Recent office actions' },
        { href: '#add-institution-heading', label: 'Add institution' },
      ]
    : [
        { href: '#add-institution-heading', label: 'Add institution' },
        { href: '#office-action-heading', label: 'Office actions' },
        { href: '#add-campus-heading', label: 'Add campus' },
        { href: '#add-membership-heading', label: 'Members & roles' },
      ];

  return (
    <main className="dash-page-main">
      <SiteHeader
        activePath={activePath}
        account={account}
        activeInstitution={activeInstitution}
      />

      <div className="dash-shell">
        <aside className="dash-sidebar" aria-label="Workspace sidebar">
          <div className="dash-sidebar-card">
            <div className="dash-sidebar-context">
              <p className="stat-label" style={{ marginBottom: 6 }}>Active workspace</p>
              {activeInstitution ? (
                <>
                  <div className="badge-row" style={{ marginBottom: 6 }}>
                    <span className={activeInstitution.type === 'SCHOOL' ? 'badge badge-school' : 'badge badge-college'}>
                      {activeInstitution.type === 'SCHOOL' ? 'School' : 'College'}
                    </span>
                    <span className="badge badge-code">{activeInstitution.code}</span>
                  </div>
                  <p className="dash-sidebar-inst-name">{activeInstitution.name}</p>
                  {activeRoles.length > 0 && (
                    <div className="badge-row" style={{ marginTop: 8 }}>
                      {activeRoles.map((role) => (
                        <span key={role} className={`badge ${ROLE_BADGE_CLASS[role]}`}>
                          {ROLE_LABELS[role]}
                        </span>
                      ))}
                    </div>
                  )}
                </>
              ) : (
                <p className="muted" style={{ margin: 0, fontSize: '0.84rem' }}>
                  No active institution selected.{' '}
                  {activePath !== '/account' && <Link href="/account">Select one</Link>}
                </p>
              )}
            </div>

            <nav className="dash-side-nav" aria-label="Dashboard navigation">
              <p className="dash-side-label">Workspace</p>
              <Link
                href="/account"
                className="dash-side-link"
                aria-current={activePath === '/account' ? 'page' : undefined}
              >
                <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.75" width="18" height="18" aria-hidden="true">
                  <rect x="3" y="3" width="6" height="6" rx="1.5" />
                  <rect x="11" y="3" width="6" height="6" rx="1.5" />
                  <rect x="3" y="11" width="6" height="6" rx="1.5" />
                  <rect x="11" y="11" width="6" height="6" rx="1.5" />
                </svg>
                <span>Dashboard overview</span>
              </Link>
              <Link
                href="/institutions"
                className="dash-side-link"
                aria-current={activePath === '/institutions' ? 'page' : undefined}
              >
                <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.75" width="18" height="18" aria-hidden="true">
                  <path d="M3.5 16.5h13M5 16.5V7.8L10 4.5l5 3.3v8.7" strokeLinecap="round" strokeLinejoin="round" />
                  <path d="M8.5 16.5v-4h3v4" strokeLinejoin="round" />
                </svg>
                <span>Institutions &amp; roles</span>
              </Link>

              <p className="dash-side-label" style={{ marginTop: 14 }}>On this page</p>
              <div className="dash-side-sublinks">
                {sectionLinks.map((item) => (
                  <a key={item.href} href={item.href} className="dash-side-sublink">
                    <span className="dash-side-dot" aria-hidden="true" />
                    <span>{item.label}</span>
                  </a>
                ))}
              </div>

              <p className="dash-side-label" style={{ marginTop: 14 }}>Platform</p>
              <Link href="/modules" className="dash-side-link">
                <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.75" width="18" height="18" aria-hidden="true">
                  <path d="M4 6.5 10 3l6 3.5-6 3.5-6-3.5Z" strokeLinejoin="round" />
                  <path d="M4 10.5 10 14l6-3.5M4 14l6 3.5 6-3.5" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
                <span>Modules</span>
              </Link>
              <Link href="/" className="dash-side-link">
                <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.75" width="18" height="18" aria-hidden="true">
                  <path d="M3.5 9.5 10 4l6.5 5.5v7a1 1 0 0 1-1 1h-11a1 1 0 0 1-1-1v-7Z" strokeLinejoin="round" />
                </svg>
                <span>Platform home</span>
              </Link>
            </nav>

            <div className="dash-profile-card">
              <div className="dash-profile-top">
                <div className="dash-avatar" aria-hidden="true">{initialsFor(account.name)}</div>
                <div style={{ minWidth: 0 }}>
                  <p className="stat-label" style={{ marginBottom: 2 }}>Signed in as</p>
                  <p className="dash-profile-name" style={{ fontWeight: 700 }}>{account.name}</p>
                  <p className="dash-profile-email">{account.email}</p>
                </div>
              </div>
              {logoutError && (
                <p role="alert" className="alert alert-danger" style={{ margin: 0 }}>
                  Sign-out could not be completed. Please try again.
                </p>
              )}
              {/* Keep logout as the first form in the DOM so auth tests target it reliably. */}
              <form action={logout} className="dash-logout-form">
                <button type="submit" className="dash-logout-btn">Sign out</button>
              </form>
            </div>
          </div>
        </aside>

        <div className="dash-workspace">
          {children}
        </div>
      </div>

      <SiteFooter signedIn />
    </main>
  );
}
