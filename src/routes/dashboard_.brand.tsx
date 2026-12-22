import { createFileRoute } from '@tanstack/react-router';
import { BrandDashboard } from '@/components/board/BrandDashboard';
import { Container } from '@/components/site/ui';

const title = 'Brand Dashboard — JOMOVERSE', description = 'Post projects, review creator proposals and manage your JOMOVERSE brand profile.';
export const Route = createFileRoute('/dashboard_/brand')({
  validateSearch: (s: Record<string, unknown>): { s?: string } => { const value = s['s']; return typeof value === 'string' && value ? { s: value.slice(0, 40) } : {}; },
  head: () => ({ meta: [{ title }, { name: 'description', content: description }, { property: 'og:title', content: title }, { property: 'og:description', content: description }, { property: 'og:type', content: 'website' }, { name: 'twitter:card', content: 'summary' }, { name: 'robots', content: 'noindex' }] }),
  component: Page,
});
function Page() { const { s } = Route.useSearch(); return <Container className="py-10 md:py-14"><BrandDashboard section={s} /></Container>; }
