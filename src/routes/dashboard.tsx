import { createFileRoute, useNavigate } from '@tanstack/react-router';
import { useEffect } from 'react';
import { ProfileForm } from '@/components/board/Account';
import { RoleEntryButton } from '@/components/board/RoleEntry';
import { card } from '@/components/board/DashboardShell';
import { Container } from '@/components/site/ui';
import { useProfile } from '@/hooks/use-member';

const title = 'Dashboard — JOMOVERSE', description = 'Your JOMOVERSE dashboard for projects, proposals, contests and your profile.';
export const Route = createFileRoute('/dashboard')({
  head: () => ({ meta: [{ title }, { name: 'description', content: description }, { property: 'og:title', content: title }, { property: 'og:description', content: description }, { property: 'og:type', content: 'website' }, { name: 'twitter:card', content: 'summary' }, { name: 'robots', content: 'noindex' }] }),
  component: DashboardEntry,
});
/** Sends each signed-in person to the dashboard for their role. */
function DashboardEntry() {
  const { session, profile, loading, error } = useProfile(); const navigate = useNavigate(); const type = profile?.account_type;
  useEffect(() => { if (type === 'brand') void navigate({ to: '/dashboard/brand', replace: true }); else if (type) void navigate({ to: '/dashboard/creator', replace: true }); }, [type]);
  return <Container className="py-12 md:py-20">
    {loading ? <p className="text-muted-foreground">Loading…</p>
      : !session ? <div className={`mx-auto max-w-xl ${card}`}><h1 className="text-3xl font-semibold">Explore JOMOVERSE</h1><p className="my-6 text-muted-foreground">Choose a role to explore without an account.</p><RoleEntryButton>Choose Brand or Creator</RoleEntryButton></div>
      : error ? <p role="alert">Your account could not load. Please refresh the page.</p>
      : !profile ? <div className={`mx-auto max-w-xl ${card}`}><h1 className="text-3xl font-semibold">Set up your profile</h1><p className="mb-8 mt-2 text-muted-foreground">This is how you appear on JOMOVERSE</p><ProfileForm /></div>
      : <p className="text-muted-foreground">Opening your dashboard…</p>}
  </Container>;
}
