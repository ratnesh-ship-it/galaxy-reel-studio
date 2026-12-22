import { createFileRoute } from '@tanstack/react-router';
import { CreatorDashboard } from '@/components/board/CreatorDashboard';
import { Container } from '@/components/site/ui';

const title = 'AI Creator Dashboard — JOMOVERSE', description = 'Browse projects, track applications and contests, and manage your JOMOVERSE portfolio.';
export const Route = createFileRoute('/dashboard_/creator')({
  validateSearch: (s: Record<string, unknown>): { s?: string } => { const value = s['s']; return typeof value === 'string' && value ? { s: value.slice(0, 40) } : {}; },
  head: () => ({ meta: [{ title }, { name: 'description', content: description }, { property: 'og:title', content: title }, { property: 'og:description', content: description }, { property: 'og:type', content: 'website' }, { name: 'twitter:card', content: 'summary' }, { name: 'robots', content: 'noindex' }] }),
  component: Page,
});
function Page() { const { s } = Route.useSearch(); return <Container className="py-10 md:py-14"><CreatorDashboard section={s} /></Container>; }
