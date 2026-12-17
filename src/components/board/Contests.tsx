import { useEffect, useState } from 'react';
import { Link } from '@tanstack/react-router';
import { Button } from '@/components/ui/button';
import { countdown, feeLabel, type Contest } from '@/lib/board';
import { useMediaUrls, useProfile } from '@/hooks/use-member';

/** Current time, ticking each second; null until the page is running in the browser. */
export function useNow() { const [now, setNow] = useState<number | null>(null); useEffect(() => { setNow(Date.now()); const timer = setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(timer); }, []); return now; }
export function Countdown({ deadline, now }: { deadline: string; now: number | null }) { return <span className="tabular-nums" aria-live="off">{now === null ? '—' : countdown(deadline, now)}</span>; }
export function ContestBanner({ url, title, priority = false }: { url: string | undefined; title: string; priority?: boolean }) {
  return <div className="aspect-[16/9] w-full overflow-hidden rounded-md bg-secondary">{url && <img src={url} alt={`${title} banner`} width={1280} height={720} loading={priority ? 'eager' : 'lazy'} fetchPriority={priority ? 'high' : 'auto'} className="h-full w-full object-cover" />}</div>;
}
export function ContestGrid({ contests }: { contests: Contest[] }) {
  const urls = useMediaUrls(contests.map(c => c.banner_path)); const now = useNow();
  return <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">{contests.map(c => {
    const closed = now !== null && new Date(c.deadline).getTime() <= now;
    return <article key={c.id} className="flex min-w-0 flex-col rounded-md border border-border bg-card p-5 transition-colors hover:border-muted-foreground">
      <Link to="/contests/$contestId" params={{ contestId: c.id }} aria-label={c.title}><ContestBanner url={urls[c.banner_path ?? '']} title={c.title} /></Link>
      <h2 className="mt-5 break-words text-2xl font-semibold leading-snug"><Link to="/contests/$contestId" params={{ contestId: c.id }} className="hover:text-brand-teal-bright">{c.title}</Link></h2>
      <dl className="mt-4 space-y-3 text-sm">
        <div><dt className="text-xs uppercase tracking-[0.16em] text-muted-foreground">Prize</dt><dd className="mt-1 line-clamp-2 text-base text-brand-teal-bright">{c.prizes}</dd></div>
        <div className="grid grid-cols-2 gap-4"><div><dt className="text-xs uppercase tracking-[0.16em] text-muted-foreground">Registration fee</dt><dd className="mt-1 text-base">{feeLabel(c.registration_fee_usd)}</dd></div><div><dt className="text-xs uppercase tracking-[0.16em] text-muted-foreground">Closes in</dt><dd className="mt-1 text-base"><Countdown deadline={c.deadline} now={now} /></dd></div></div>
      </dl>
      <div className="mt-6 flex-1" />
      {closed ? <Button disabled className="w-full">Registration closed</Button> : <Button asChild className="w-full"><Link to="/contests/$contestId" params={{ contestId: c.id }}>Register – {feeLabel(c.registration_fee_usd)}</Link></Button>}
    </article>;
  })}</div>;
}
/** Registration needs a creator login and the fee. */
export function RegisterButton({ contest, now }: { contest: Contest; now: number | null }) {
  const { session, profile, loading } = useProfile(); const [notice, setNotice] = useState(false);
  const label = `Register – ${feeLabel(contest.registration_fee_usd)}`;
  if (now !== null && new Date(contest.deadline).getTime() <= now) return <Button disabled>Registration closed</Button>;
  if (loading) return <Button disabled>{label}</Button>;
  if (!session) return <div><Button asChild><Link to="/account" search={{ redirect: `/contests/${contest.id}` }}>{label}</Link></Button><p className="mt-3 text-sm text-muted-foreground">Sign in as an AI creator to register</p></div>;
  if (!profile) return <div><Button asChild><Link to="/dashboard">{label}</Link></Button><p className="mt-3 text-sm text-muted-foreground">Finish your profile first</p></div>;
  if (profile.account_type !== 'creator') return <div><Button disabled>{label}</Button><p className="mt-3 text-sm text-muted-foreground">Contests are for AI creator accounts</p></div>;
  return <div><Button onClick={() => setNotice(true)}>{label}</Button>{notice && <p role="status" className="mt-3 max-w-md text-sm text-brand-teal-bright">Online payment for contest registration is not open yet. Please check back soon</p>}</div>;
}
