import { createFileRoute, Link } from '@tanstack/react-router';
import { useSuspenseQuery } from '@tanstack/react-query';
import { Button } from '@/components/ui/button';
import { Container } from '@/components/site/ui';
import { ContestBanner, Countdown, RegisterButton, useNow } from '@/components/board/Contests';
import { contestsQuery, feeLabel, shortDate } from '@/lib/board';
import { useMediaUrls } from '@/hooks/use-member';

export const Route = createFileRoute('/contests/$contestId')({
  loader: async ({ context, params }) => { const contests = await context.queryClient.ensureQueryData(contestsQuery); return { contest: contests.find(c => c.id === params.contestId) ?? null }; },
  head: ({ loaderData }) => { const c = loaderData?.contest; const title = c ? `${c.title} — JOMOVERSE Contest` : 'Contest — JOMOVERSE'; const description = c ? `Prize: ${c.prizes}. Registration ${feeLabel(c.registration_fee_usd)}. ${c.brief}`.slice(0, 155) : 'A JOMOVERSE contest for AI creators.'; return { meta: [{ title }, { name: 'description', content: description }, { property: 'og:title', content: title }, { property: 'og:description', content: description }, { property: 'og:type', content: 'website' }, { name: 'twitter:card', content: 'summary' }, ...(c ? [] : [{ name: 'robots', content: 'noindex' }])] }; },
  errorComponent: ({ reset }) => <Container className="py-24"><p role="alert">This contest could not load.</p><Button className="mt-6" onClick={reset}>Try again</Button></Container>,
  notFoundComponent: () => <Container className="py-24"><p>This contest could not be found.</p></Container>,
  component: ContestPage,
});
const heading = 'text-xs uppercase tracking-[0.16em] text-muted-foreground';
function ContestPage() {
  const { contestId } = Route.useParams(); const { data } = useSuspenseQuery(contestsQuery); const now = useNow();
  const c = data.find(v => v.id === contestId); const urls = useMediaUrls([c?.banner_path]);
  if (!c) return <Container className="py-24"><h1 className="type-section">This contest is not open</h1><Button asChild variant="outline" className="mt-8"><Link to="/contests">Back to contests</Link></Button></Container>;
  return <Container className="py-12 md:py-16">
    <Link to="/contests" className="text-brand-teal-bright">← All Contests</Link>
    <div className="mt-8 grid gap-10 lg:grid-cols-[minmax(0,1fr)_360px] lg:items-start">
      <div className="min-w-0">
        <ContestBanner url={urls[c.banner_path ?? '']} title={c.title} priority />
        <h1 className="type-question mt-8 break-words">{c.title}</h1>
        <p className="mt-3 text-muted-foreground">{c.kind === 'event' ? 'Event' : 'Contest'}{c.city ? ` · ${c.city}` : ''}{c.venue ? ` · ${c.venue}` : ''}{c.starts_at ? ` · Starts ${shortDate(c.starts_at)}` : ''}</p>
        <h2 className={`mt-10 ${heading}`}>Brief</h2><p className="mt-3 whitespace-pre-wrap break-words text-[17px] leading-relaxed">{c.brief}</p>
        <h2 className={`mt-10 ${heading}`}>Prizes</h2><p className="mt-3 whitespace-pre-wrap break-words text-xl text-brand-teal-bright">{c.prizes}</p>
        <h2 className={`mt-10 ${heading}`}>Rules</h2><p className="mt-3 whitespace-pre-wrap break-words text-[17px] leading-relaxed">{c.rules}</p>
        <h2 className={`mt-10 ${heading}`}>Timeline</h2>
        <ol className="mt-4 space-y-4 border-l border-border pl-5 text-[17px]">
          <li><span className="block text-sm text-muted-foreground">{shortDate(c.created_at)}</span>Registration opens</li>
          <li><span className="block text-sm text-muted-foreground">{shortDate(c.deadline)}</span>Registration and submissions close</li>
        </ol>
      </div>
      <aside className="rounded-md border border-border bg-card p-6 lg:sticky lg:top-24">
        <dl className="space-y-5">
          <div><dt className={heading}>Registration fee</dt><dd className="mt-1 text-2xl font-semibold">{feeLabel(c.registration_fee_usd)}</dd></div>
          <div><dt className={heading}>Closes in</dt><dd className="mt-1 text-2xl font-semibold"><Countdown deadline={c.deadline} now={now} /></dd></div>
          <div><dt className={heading}>{c.kind === 'event' ? 'Event duration / format' : 'Video length'}</dt><dd className="mt-1 break-words text-lg">{c.video_length}</dd></div>
        </dl>
        <div className="mt-8"><RegisterButton contest={c} now={now} /></div>
      </aside>
    </div>
  </Container>;
}
