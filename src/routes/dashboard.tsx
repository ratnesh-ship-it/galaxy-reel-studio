import { createFileRoute } from '@tanstack/react-router';
import { DashboardRoleEntry } from '@/components/board/RoleEntry';
import { Container } from '@/components/site/ui';

const title = 'Dashboard — JOMOVERSE', description = 'Your JOMOVERSE dashboard for projects, proposals, contests and your profile.';
export const Route = createFileRoute('/dashboard')({
  head: () => ({ meta: [{ title }, { name: 'description', content: description }, { property: 'og:title', content: title }, { property: 'og:description', content: description }, { property: 'og:type', content: 'website' }, { name: 'twitter:card', content: 'summary' }, { name: 'robots', content: 'noindex' }] }),
  component: DashboardEntry,
});
/** The generic dashboard entry asks which existing dashboard to open. */
function DashboardEntry() {
  return <Container className="py-12 md:py-20"><DashboardRoleEntry /></Container>;
}
