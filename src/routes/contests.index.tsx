import { createFileRoute } from '@tanstack/react-router';
import { useSuspenseQuery } from '@tanstack/react-query';
import { Button } from '@/components/ui/button';
import { Container, Label } from '@/components/site/ui';
import { ContestGrid } from '@/components/board/Contests';
import { contestsQuery } from '@/lib/board';

const title = 'AI Creator Contests — JOMOVERSE', description = 'Enter JOMOVERSE contests for AI creators: make an AI video to the brief and compete for prizes.';
export const Route = createFileRoute('/contests/')({
  loader: ({ context }) => context.queryClient.ensureQueryData(contestsQuery),
  head: () => ({ meta: [{ title }, { name: 'description', content: description }, { property: 'og:title', content: title }, { property: 'og:description', content: description }, { property: 'og:type', content: 'website' }, { name: 'twitter:card', content: 'summary' }] }),
  errorComponent: ({ reset }) => <Container className="py-24"><p role="alert">The contests could not load.</p><Button className="mt-6" onClick={reset}>Try again</Button></Container>,
  notFoundComponent: () => <Container className="py-24"><p>This page could not be found.</p></Container>,
  component: ContestsPage,
});
function ContestsPage() {
  const { data } = useSuspenseQuery(contestsQuery);
  return <Container className="py-12 md:py-16">
    <Label>— Contests</Label>
    <h1 className="type-section mt-6">Contests for AI Creators</h1>
    <p className="mt-4 max-w-[60ch] text-[18px] text-muted-foreground">Create to the brief, submit before the deadline and compete for the prize</p>
    <div className="mt-10">{data.length ? <ContestGrid contests={data} /> : <p className="py-8 text-xl">No contests are open right now</p>}</div>
  </Container>;
}
