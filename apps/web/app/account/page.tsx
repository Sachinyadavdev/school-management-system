import Link from 'next/link';
import { redirect } from 'next/navigation';
import { currentAccount, type Account } from '../auth';
import { logout } from '../auth-actions';

export const dynamic = 'force-dynamic';

export default async function AccountPage({ searchParams }: {
  searchParams: Promise<{ error?: string }>;
}) {
  let account: Account | null;
  try { account = await currentAccount(); } catch {
    return <main><h1>Account unavailable</h1><p role="alert">We cannot verify your session right now. Please refresh to try again.</p><Link href="/">Home</Link></main>;
  }
  if (!account) redirect('/login');
  const params = await searchParams;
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
  </main>;
}
