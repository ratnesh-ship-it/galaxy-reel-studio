import { useState } from 'react';
import { Link } from '@tanstack/react-router';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Briefcase, FileText, Film, LayoutDashboard, MessageSquare, Settings, Trophy } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { supabase } from '@/integrations/supabase/client';
import { canMessage, contestsQuery, feeLabel, matchingCategories, projectsQuery, shortDate, skillsFirst, timeAgo, type PortfolioItem } from '@/lib/board';
import type { MemberProfile } from '@/hooks/use-member';
import { ProfileForm, SkillPicker } from './Account';
import { Countdown, RegisterButton, useContestEntries, useNow } from './Contests';
import { card, DashboardShell, SectionLink, SectionTitle, Stat, StatusBadge, type Section } from './DashboardShell';
import { Messages } from './Messages';
import { PortfolioCards, PortfolioForm } from './Portfolio';
import { ApplyButton, CategoryTag, Poster } from './ProjectBoard';

const sections: Section[] = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard }, { id: 'browse', label: 'Browse Projects', icon: Briefcase }, { id: 'applications', label: 'My Applications', icon: FileText },
  { id: 'contests', label: 'Contests', icon: Trophy }, { id: 'portfolio', label: 'Portfolio', icon: Film }, { id: 'messages', label: 'Messages', icon: MessageSquare }, { id: 'settings', label: 'Profile / Settings', icon: Settings },
];
export function CreatorDashboard({ section }: { section: string | undefined }) {
  const current = sections.find(s => s.id === section)?.id ?? 'overview';
  return <DashboardShell role="creator" sections={sections} current={current}>{profile => <CreatorArea profile={profile} current={current} />}</DashboardShell>;
}

function CreatorArea({ profile, current }: { profile: MemberProfile; current: string }) {
  const userId = profile.user_id; const client = useQueryClient(); const applicationsKey = ['member', userId, 'proposals'] as const;
  const applications = useQuery({ queryKey: applicationsKey, queryFn: async () => { const { data, error } = await supabase.from('project_proposals').select('id,project_id,message,status,created_at,projects(title,category,deadline,poster_name)').eq('creator_id', userId).order('created_at', { ascending: false }).order('id').limit(200); if (error) throw error; return data; } });
  const entries = useContestEntries(userId);
  const sent = applications.data ?? [];
  // Anyone who joined before skills existed is asked for them once.
  if (!profile.skills.length && current !== 'settings') return <SkillsSetup profile={profile} />;
  if (current === 'browse') return <Browse skills={profile.skills} />;
  if (current === 'applications') return <section>
    <SectionTitle title="My Applications" intro="Projects you applied to and where each proposal stands" />
    {applications.isPending ? <p className="text-muted-foreground">Loading…</p> : applications.isError ? <p role="alert">Your applications could not load</p> : !sent.length ? <div className={card}><p className="text-muted-foreground">You have not sent a proposal yet</p><Button asChild className="mt-6"><SectionLink role="creator" section="browse" className="">Browse Projects</SectionLink></Button></div> : <ul className="space-y-3">
      {sent.map(row => <li key={row.id} className="rounded-md border border-border bg-card p-5">
        <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-3"><Link to="/projects" search={{ p: row.project_id }} className="min-w-0 break-words text-lg font-semibold hover:text-brand-teal-bright">{row.projects?.title ?? 'Project'}</Link><StatusBadge value={row.status} /></div>
        <p className="mt-2 text-sm text-muted-foreground">{row.projects?.category} · Sent {timeAgo(row.created_at)}{row.projects?.deadline ? ` · Due ${shortDate(row.projects.deadline)}` : ''}</p>
        <p className="mt-3 line-clamp-3 whitespace-pre-wrap break-words text-sm text-muted-foreground">{row.message}</p>
        <div className="mt-4 flex flex-wrap gap-2">
          {canMessage(row.status) && <Button asChild size="sm" variant="outline"><SectionLink role="creator" section="messages" className="">Message the brand</SectionLink></Button>}
          {row.status === 'Pending' && <Button size="sm" variant="ghost" onClick={async () => { const { error } = await supabase.from('project_proposals').delete().eq('id', row.id); if (error) toast.error('Could not withdraw the proposal'); else { toast.success('Proposal withdrawn'); await client.invalidateQueries({ queryKey: ['member', userId] }); } }}>Withdraw</Button>}
        </div>
      </li>)}
    </ul>}
  </section>;
  if (current === 'contests') return <ContestsArea paid={new Map((entries.data ?? []).map(e => [e.contest_id, e.payment_status]))} />;
  if (current === 'portfolio') return <PortfolioArea userId={userId} />;
  if (current === 'messages') return <Messages userId={userId} loading={applications.isPending} emptyText="A conversation opens here when a brand shortlists or accepts your proposal" threads={sent.filter(p => canMessage(p.status)).map(p => ({ id: p.id, title: p.projects?.title ?? 'Project', subtitle: p.projects?.poster_name ? `With ${p.projects.poster_name}` : 'With the brand' }))} />;
  if (current === 'settings') return <section><SectionTitle title="Profile / Settings" intro="Your name, photo and the skills that decide which projects you see first" /><div className={`max-w-xl ${card}`}><ProfileForm profile={profile} onSaved={() => toast.success('Profile saved')} /><p className="mt-6 text-sm text-muted-foreground">Signed in as {profile.contact_email}</p></div></section>;
  return <section>
    <SectionTitle title={`Welcome, ${profile.display_name}`} intro="Your applications, contests and earnings" />
    <div className="grid gap-4 sm:grid-cols-3">
      <Stat label="Active applications" value={applications.isPending ? '—' : sent.filter(p => p.status === 'Pending' || p.status === 'Shortlisted').length} hint="Pending or shortlisted" />
      <Stat label="Contests joined" value={entries.isPending ? '—' : (entries.data ?? []).length} />
      <Stat label="Earnings" value="—" hint="Payments are not handled on JOMOVERSE yet" />
    </div>
    <div className={`mt-6 ${card}`}>
      <h2 className="text-xl font-semibold">Latest applications</h2>
      {!sent.length ? <p className="mt-4 text-muted-foreground">No applications yet</p> : <ul className="mt-4 divide-y divide-border">{sent.slice(0, 5).map(p => <li key={p.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 py-3"><div className="min-w-0"><p className="truncate font-medium">{p.projects?.title ?? 'Project'}</p><p className="truncate text-sm text-muted-foreground">Sent {timeAgo(p.created_at)}</p></div><StatusBadge value={p.status} /></li>)}</ul>}
      <div className="mt-6 flex flex-wrap gap-3"><Button asChild><SectionLink role="creator" section="browse" className="">Browse Projects</SectionLink></Button><Button asChild variant="outline"><SectionLink role="creator" section="portfolio" className="">Add portfolio work</SectionLink></Button></div>
    </div>
  </section>;
}

function SkillsSetup({ profile }: { profile: MemberProfile }) {
  const client = useQueryClient(); const [skills, setSkills] = useState<string[]>([]), [busy, setBusy] = useState(false);
  return <section className={`max-w-xl ${card}`}>
    <h1 className="text-3xl font-semibold">Choose your skills</h1><p className="mb-6 mt-2 text-muted-foreground">Pick what you create. You can change this later in Profile / Settings</p>
    <SkillPicker value={skills} onChange={setSkills} />
    <Button className="mt-6" disabled={busy || !skills.length} onClick={async () => { setBusy(true); const { error } = await supabase.from('member_profiles').update({ skills }).eq('user_id', profile.user_id); setBusy(false); if (error) toast.error('Your skills could not save'); else await client.invalidateQueries({ queryKey: ['member', profile.user_id] }); }}>{busy ? 'Saving…' : 'Continue'}</Button>
  </section>;
}

export function Browse({ skills }: { skills: string[] }) {
  const [all, setAll] = useState(false); const { data, isPending, isError } = useQuery(projectsQuery({}, 60));
  const mine = matchingCategories(skills); const ordered = skillsFirst(data?.rows ?? [], skills); const shown = all ? ordered : ordered.filter(p => mine.has(p.category));
  return <section>
    <SectionTitle title="Browse Projects" intro={`Open projects in your categories: ${[...mine].join(', ')}`} />
    <div className="mb-5 flex flex-wrap gap-2"><Button size="sm" variant={all ? 'outline' : 'default'} aria-pressed={!all} onClick={() => setAll(false)}>My categories</Button><Button size="sm" variant={all ? 'default' : 'outline'} aria-pressed={all} onClick={() => setAll(true)}>All projects</Button></div>
    {isPending ? <p className="text-muted-foreground">Loading projects…</p> : isError ? <p role="alert">The projects could not load</p> : !shown.length ? <p className={`${card} text-muted-foreground`}>{all ? 'No projects are open right now' : 'No open projects in your categories right now. Try All projects'}</p> : <ul className="space-y-4">
      {shown.map(p => <li key={p.id} className="rounded-md border border-border bg-card p-5">
        <div className="flex flex-wrap items-center gap-3"><CategoryTag>{p.category}</CategoryTag><span className="text-sm text-muted-foreground">Posted {timeAgo(p.created_at)}</span></div>
        <h2 className="mt-3 break-words text-xl font-semibold"><Link to="/projects" search={{ p: p.id }} className="hover:text-brand-teal-bright">{p.title}</Link></h2>
        <p className="mt-2 text-sm text-muted-foreground">{p.budget} · Due {shortDate(p.deadline)} · {p.duration_format}</p>
        <p className="mt-3 line-clamp-3 whitespace-pre-wrap break-words text-muted-foreground">{p.description}</p>
        <div className="mt-4 grid gap-4 border-t border-border pt-4 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center"><Poster project={p} /><ApplyButton project={p} /></div>
      </li>)}
    </ul>}
  </section>;
}

function ContestsArea({ paid }: { paid: Map<string, string> }) {
  const { data, isPending, isError } = useQuery(contestsQuery); const now = useNow(); const contests = data ?? [];
  const joined = contests.filter(c => paid.has(c.id));
  return <section>
    <SectionTitle title="Contests" intro="Contests posted by the JOMOVERSE team. Register here and follow the ones you entered" />
    <div className={card}><h2 className="text-xl font-semibold">Contests you entered</h2>
      {!joined.length ? <p className="mt-4 text-muted-foreground">You have not entered a contest yet</p> : <ul className="mt-4 divide-y divide-border">{joined.map(c => <li key={c.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 py-3"><div className="min-w-0"><Link to="/contests/$contestId" params={{ contestId: c.id }} className="block truncate font-medium hover:text-brand-teal-bright">{c.title}</Link><p className="truncate text-sm text-muted-foreground">Closes {shortDate(c.deadline)} · Fee {feeLabel(c.registration_fee_usd)}</p></div><StatusBadge value={paid.get(c.id) === 'Paid' ? 'Paid' : 'Fee unpaid'} /></li>)}</ul>}
    </div>
    <h2 className="mb-4 mt-8 text-xl font-semibold">Open contests</h2>
    {isPending ? <p className="text-muted-foreground">Loading contests…</p> : isError ? <p role="alert">The contests could not load</p> : !contests.length ? <p className={`${card} text-muted-foreground`}>No contests are open right now</p> : <ul className="space-y-4">
      {contests.map(c => <li key={c.id} className="rounded-md border border-border bg-card p-5">
        <h3 className="break-words text-xl font-semibold"><Link to="/contests/$contestId" params={{ contestId: c.id }} className="hover:text-brand-teal-bright">{c.title}</Link></h3>
        <p className="mt-2 line-clamp-2 text-brand-teal-bright">{c.prizes}</p>
        <p className="mt-2 text-sm text-muted-foreground">Fee {feeLabel(c.registration_fee_usd)} · {c.video_length} · Closes in <Countdown deadline={c.deadline} now={now} /></p>
        <div className="mt-4"><RegisterButton contest={c} now={now} /></div>
      </li>)}
    </ul>}
  </section>;
}

function PortfolioArea({ userId }: { userId: string }) {
  const client = useQueryClient(); const key = ['member', userId, 'portfolio'] as const;
  const { data, isPending, isError } = useQuery({ queryKey: key, queryFn: async (): Promise<PortfolioItem[]> => { const { data, error } = await supabase.from('portfolio_items').select('id,title,category,tags,link,media_path').eq('creator_id', userId).order('created_at', { ascending: false }).order('id').limit(100); if (error) throw error; return data; } });
  return <section>
    <SectionTitle title="Portfolio" intro="Your AI videos, films and ads. Brands see this when they review your proposals" />
    <div className={card}><h2 className="mb-5 text-xl font-semibold">Add work</h2><PortfolioForm userId={userId} queryKey={key} /></div>
    <div className={`mt-6 ${card}`}><h2 className="mb-5 text-xl font-semibold">Your work</h2>
      {isPending ? <p className="text-muted-foreground">Loading…</p> : isError ? <p role="alert">Your portfolio could not load</p> : !data.length ? <p className="text-muted-foreground">Nothing in your portfolio yet</p>
        : <PortfolioCards items={data} onRemove={async item => { const { error } = await supabase.from('portfolio_items').delete().eq('id', item.id); if (error) { toast.error('Could not remove the work'); return; } if (item.media_path) await supabase.storage.from('portfolio-media').remove([item.media_path]); toast.success('Removed from your portfolio'); await client.invalidateQueries({ queryKey: key }); }} />}
    </div>
  </section>;
}
