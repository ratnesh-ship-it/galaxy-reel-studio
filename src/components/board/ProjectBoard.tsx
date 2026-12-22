import { useState } from 'react';
import { Link } from '@tanstack/react-router';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { CalendarDays, Clock, Film, Wallet } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog';
import { supabase } from '@/integrations/supabase/client';
import { acceptsProposals, proposalSchema, referenceList, shortDate, timeAgo, type Project } from '@/lib/board';
import { safePortfolio } from '@/lib/creators';
import { useMediaUrls, useProfile } from '@/hooks/use-member';
import { Field, PhotoCircle } from './Account';

export function CategoryTag({ children }: { children: string }) { return <span className="inline-flex rounded-sm border border-brand-teal-bright/40 px-2 py-0.5 text-xs font-medium uppercase tracking-[0.12em] text-brand-teal-bright">{children}</span>; }
/** Poster identity: the person only — name, photo and role, never a company. */
export function Poster({ project, size = 32 }: { project: Project; size?: number }) {
  return <div className="grid min-w-0 grid-cols-[auto_minmax(0,1fr)] items-center gap-3"><PhotoCircle path={project.poster_photo_path} name={project.poster_name} size={size} /><div className="min-w-0"><p className="truncate text-sm font-medium">{project.poster_name}</p>{project.poster_role && <p className="truncate text-xs text-muted-foreground">{project.poster_role}</p>}</div></div>;
}
export function ProjectCardBody({ project, active }: { project: Project; active: boolean }) {
  return <article className={`rounded-md border bg-card p-5 transition-colors ${active ? 'border-brand-teal-bright' : 'border-border hover:border-muted-foreground'}`}>
    <div className="flex items-center justify-between gap-3"><CategoryTag>{project.category}</CategoryTag><span className="shrink-0 text-xs text-muted-foreground">{timeAgo(project.created_at)}</span></div>
    <h3 className="mt-3 line-clamp-2 text-lg font-semibold leading-snug">{project.title}</h3>
    <p className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-sm text-muted-foreground"><span className="inline-flex items-center gap-1.5"><Wallet size={14} aria-hidden />{project.budget}</span><span className="inline-flex items-center gap-1.5"><CalendarDays size={14} aria-hidden />Due {shortDate(project.deadline)}</span></p>
    <div className="mt-4 border-t border-border pt-4"><Poster project={project} /></div>
  </article>;
}
export function ProjectDetail({ project }: { project: Project }) {
  const links = referenceList(project.reference_links); const images = useMediaUrls(project.reference_files);
  return <article className="rounded-md border border-border bg-card p-6 md:p-8">
    <div className="flex flex-wrap items-center gap-3"><CategoryTag>{project.category}</CategoryTag><span className="text-sm text-muted-foreground">Posted {timeAgo(project.created_at)}</span>{project.status !== 'Open' && <span className="text-sm text-muted-foreground">· {project.status}</span>}</div>
    <h2 className="mt-4 break-words text-3xl font-semibold leading-tight md:text-4xl">{project.title}</h2>
    <dl className="mt-8 grid gap-px overflow-hidden rounded-md border border-border bg-border sm:grid-cols-3">
      {([[Wallet, 'Budget', project.budget], [CalendarDays, 'Deadline', shortDate(project.deadline)], [Film, 'Duration / format', project.duration_format]] as const).map(([Icon, label, value]) => <div key={label} className="bg-card p-4"><dt className="flex items-center gap-2 text-xs uppercase tracking-[0.16em] text-muted-foreground"><Icon size={14} aria-hidden />{label}</dt><dd className="mt-2 break-words text-lg">{value}</dd></div>)}
    </dl>
    <h3 className="mt-10 text-xs uppercase tracking-[0.16em] text-muted-foreground">Description</h3>
    <p className="mt-3 whitespace-pre-wrap break-words text-[17px] leading-relaxed">{project.description}</p>
    <h3 className="mt-10 text-xs uppercase tracking-[0.16em] text-muted-foreground">Requirements</h3>
    <ul className="mt-3 space-y-2 text-[17px]"><li>Category: {project.category}</li><li>Video duration / format: {project.duration_format}</li><li>Deliver by {shortDate(project.deadline)}</li><li>Budget: {project.budget}</li></ul>
    {(links.length > 0 || project.reference_files.length > 0) && <><h3 className="mt-10 text-xs uppercase tracking-[0.16em] text-muted-foreground">References</h3>
      {links.length > 0 && <ul className="mt-3 space-y-2 text-[17px]">{links.map(link => { const href = safePortfolio(link); return <li key={link} className="break-all">{href ? <a href={href} target="_blank" rel="noopener noreferrer" className="text-brand-teal-bright hover:underline">{link}</a> : link}</li>; })}</ul>}
      {project.reference_files.length > 0 && <ul className="mt-4 grid gap-3 sm:grid-cols-2">{project.reference_files.map((path, i) => <li key={path} className="aspect-video overflow-hidden rounded-md bg-secondary">{images[path] && <img src={images[path]} alt={`Reference image ${i + 1}`} width={640} height={360} loading="lazy" className="h-full w-full object-cover" />}</li>)}</ul>}</>}
    <h3 className="mt-10 text-xs uppercase tracking-[0.16em] text-muted-foreground">Posted by</h3>
    <div className="mt-3"><Poster project={project} size={48} /></div>
    <div className="mt-10 border-t border-border pt-8"><ApplyButton project={project} /></div>
  </article>;
}

export function ApplyButton({ project }: { project: Project }) {
  const { session, profile, loading } = useProfile(); const client = useQueryClient(); const userId = session?.user.id;
  const [open, setOpen] = useState(false), [busy, setBusy] = useState(false), [error, setError] = useState('');
  const appliedKey = ['member', userId ?? 'none', 'applied', project.id] as const;
  const { data: applied } = useQuery({ queryKey: appliedKey, enabled: !!userId && profile?.account_type === 'creator', queryFn: async () => { const { data, error } = await supabase.from('project_proposals').select('id').eq('project_id', project.id).eq('creator_id', userId ?? '').maybeSingle(); if (error) throw error; return !!data; } });
  const label = 'Apply / Send Proposal';
  if (loading) return <Button disabled>{label}</Button>;
  if (!session) return <div><Button asChild><Link to="/account" search={{ redirect: `/projects?p=${project.id}`, role: 'creator' }}>{label}</Link></Button><p className="mt-3 text-sm text-muted-foreground">Sign in as an AI creator to apply</p></div>;
  if (!profile) return <div><Button asChild><Link to="/dashboard">{label}</Link></Button><p className="mt-3 text-sm text-muted-foreground">Finish your profile first</p></div>;
  if (profile.account_type !== 'creator') return <div><Button disabled>{label}</Button><p className="mt-3 text-sm text-muted-foreground">Proposals are for AI creator accounts</p></div>;
  if (applied) return <p role="status" className="text-brand-teal-bright">Proposal sent. Follow it under My Applications in your dashboard</p>;
  if (!acceptsProposals(project)) return <div><Button disabled>{label}</Button><p className="mt-3 text-sm text-muted-foreground">This project is no longer taking proposals</p></div>;
  return <><Button onClick={() => setOpen(true)}>{label}</Button>
    <Dialog open={open} onOpenChange={setOpen}><DialogContent className="max-h-[90dvh] overflow-y-auto"><DialogTitle>Send a proposal</DialogTitle><DialogDescription>{project.title}</DialogDescription>
      <form className="space-y-4" onSubmit={async e => {
        e.preventDefault(); if (busy) return;
        const parsed = proposalSchema.safeParse(Object.fromEntries(new FormData(e.currentTarget)));
        if (!parsed.success) { setError(parsed.error.issues[0]?.message ?? 'Check your answers.'); return; }
        setBusy(true); setError('');
        const { error: err } = await supabase.from('project_proposals').insert({ project_id: project.id, message: parsed.data.message, portfolio_link: parsed.data.portfolio_link || null });
        setBusy(false);
        if (err && err.code !== '23505') { setError('Your proposal could not send. Please try again.'); return; }
        client.setQueryData(appliedKey, true); await client.invalidateQueries({ queryKey: ['member', userId ?? 'none', 'proposals'] }); setOpen(false);
      }}>
        <Field label="Your proposal"><Textarea name="message" required maxLength={3000} className="min-h-36" placeholder="How you would approach this project, timing and relevant work" /></Field>
        <Field label="Portfolio or sample link"><Input name="portfolio_link" maxLength={500} placeholder="e.g. yoursite.com or a video link" /></Field>
        {error && <p role="alert" className="text-sm text-brand-teal-bright">{error}</p>}
        <Button className="w-full" disabled={busy}>{busy ? 'Sending…' : 'Send proposal'}</Button>
      </form>
    </DialogContent></Dialog></>;
}
