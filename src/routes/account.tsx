import { createFileRoute, useRouter } from '@tanstack/react-router';
import { useEffect } from 'react';
import { NewPasswordForm, RETURN_KEY, SignInPanel } from '@/components/board/Account';
import { Container } from '@/components/site/ui';
import { useSession } from '@/hooks/use-member';
import { safeReturnPath } from '@/lib/board';

const title = 'Sign in — JOMOVERSE', description = 'Sign in to post projects, send proposals and enter contests on JOMOVERSE.';
export const Route = createFileRoute('/account')({
  validateSearch: (s: Record<string, unknown>): { redirect?: string; reset?: string } => {
    const out: { redirect?: string; reset?: string } = {};
    const redirect = safeReturnPath(s['redirect']); if (redirect) out.redirect = redirect;
    if (s['reset'] !== undefined && s['reset'] !== '') out.reset = '1';
    return out;
  },
  head: () => ({ meta: [{ title }, { name: 'description', content: description }, { property: 'og:title', content: title }, { property: 'og:description', content: description }, { property: 'og:type', content: 'website' }, { name: 'twitter:card', content: 'summary' }, { name: 'robots', content: 'noindex' }] }),
  component: AccountPage,
});
function AccountPage() {
  const { redirect, reset } = Route.useSearch(); const session = useSession(); const router = useRouter();
  const leave = () => { const stored = safeReturnPath(sessionStorage.getItem(RETURN_KEY)); sessionStorage.removeItem(RETURN_KEY); router.history.replace(redirect ?? stored ?? '/dashboard'); };
  // After a successful sign-in, continue to where the person was heading.
  useEffect(() => { if (session && !reset) leave(); }, [session, reset]);
  return <Container className="py-16 md:py-24">
    {session === undefined ? <p className="text-muted-foreground">Loading…</p>
      : session && reset ? <NewPasswordForm onDone={leave} />
      : session ? <p className="text-muted-foreground">Signing you in…</p>
      : <SignInPanel redirect={redirect} />}
  </Container>;
}
