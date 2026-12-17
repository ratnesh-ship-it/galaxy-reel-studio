import { createFileRoute } from '@tanstack/react-router';
import { Dashboard } from '@/components/board/Dashboard';
import { Container } from '@/components/site/ui';

const title = 'Dashboard — JOMOVERSE', description = 'Post projects, follow your proposals and manage your JOMOVERSE profile.';
export const Route = createFileRoute('/dashboard')({
  head: () => ({ meta: [{ title }, { name: 'description', content: description }, { property: 'og:title', content: title }, { property: 'og:description', content: description }, { property: 'og:type', content: 'website' }, { name: 'twitter:card', content: 'summary' }, { name: 'robots', content: 'noindex' }] }),
  component: () => <Container className="py-12 md:py-20"><Dashboard /></Container>,
});
