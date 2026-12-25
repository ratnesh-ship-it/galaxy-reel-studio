import { useState } from 'react';
import { Link } from '@tanstack/react-router';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { FolderKanban, Inbox, LayoutDashboard, MessageSquare, PlusCircle, Settings, Trophy } from 'lucide-react';
import { toast } from 'sonner';
import { z } from 'zod';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from '@/components/ui/alert-dialog';
import { supabase } from '@/integrations/supabase/client';
import { budgetRanges } from '@/config/budget';
import { canMessage, MAX_REFERENCE_FILES, portfolioItemSchema, projectCategories, projectFields, projectSchema, projectStatuses, shortDate, timeAgo, type PortfolioItem, type Project } from '@/lib/board';
import { uploadImage, type MemberProfile } from '@/hooks/use-member';
import { Field, ProfileForm } from './Account';
import { card, DashboardShell, SectionLink, SectionTitle, Stat, StatusBadge, type Section } from './DashboardShell';
import { Messages } from './Messages';
import { ExternalLink, PortfolioCards } from './Portfolio';
import { BrandContests } from './BrandContests';

const sections: Section[] = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard }, { id: 'post', label: 'Post a Project', icon: PlusCircle }, { id: 'projects', label: 'My Projects', icon: FolderKanban },
  { id: 'proposals', label: 'Proposals', icon: Inbox }, { id: 'contests', label: 'Contests & Events', icon: Trophy }, { id: 'publish', label: 'Create Contest / Event', icon: PlusCircle }, { id: 'messages', label: 'Messages', icon: MessageSquare }, { id: 'settings', label: 'Profile / Settings', icon: Settings },
];
type BrandProposal = { id: string; project_id: string; project_title: string; message: string; portfolio_link: string | null; status: string; created_at: string; creator_code: string; creator_skills: string[]; portfolio: PortfolioItem[] };
const portfolioList = z.array(portfolioItemSchema).catch([]);

export function BrandDashboard({ section }: { section: string | undefined }) {
  const current = sections.find(s => s.id === section)?.id ?? 'overview';
  return <DashboardShell role="brand" sections={sections} current={current}>{profile => <BrandArea profile={profile} current={current} />}</DashboardShell>;
}

function BrandArea({ profile, current }: { profile: MemberProfile; current: string }) {
  const userId = profile.user_id; const client = useQueryClient();
  const projectsKey = ['member', userId, 'projects'] as const, proposalsKey = ['member', userId, 'brand-proposals'] as const;
  const projects = useQuery({ queryKey: projectsKey, queryFn: async (): Promise<Project[]> => { const { data, error } = await supabase.from('projects').select(projectFields).eq('owner_id', userId).order('created_at', { ascending: false }).order('id').limit(200); if (error) throw error; return data; } });
  // Applicants are read as a creator code, proposal, skills and portfolio only: no name or contact details.
  const proposals = useQuery({ queryKey: proposalsKey, queryFn: async (): Promise<BrandProposal[]> => { const { data, error } = await supabase.rpc('brand_proposals'); if (error) throw error; return data.map(row => ({ ...row, portfolio: portfolioList.parse(row.portfolio) })); } });
  const refresh = async () => { await client.invalidateQueries({ queryKey: projectsKey }); await client.invalidateQueries({ queryKey: proposalsKey }); await client.invalidateQueries({ queryKey: ['projects'] }); await client.invalidateQueries({ queryKey: ['project'] }); };
  const rows = projects.data ?? [], received = proposals.data ?? [];
  if (current === 'contests' || current === 'publish') return <BrandContests userId={userId} />;
  if (projects.isError || proposals.isError) return <p role="alert">Your dashboard could not load. Please refresh the page.</p>;
  if (current === 'post') return <section><SectionTitle title="Post a Project" intro="Ask AI creators for videos, films or ads. It appears on the Projects page as soon as you post it" /><div className={card}><ProjectForm userId={userId} onDone={async () => { toast.success('Project posted'); await refresh(); }} /><p className="mt-6 text-sm text-muted-foreground">Your company name is never shown. Creators see only your name, photo and role</p></div></section>;
  if (current === 'projects') return <MyProjects userId={userId} loading={projects.isPending} projects={rows} proposals={received} refresh={refresh} />;
  if (current === 'proposals') return <Proposals loading={proposals.isPending} proposals={received} refresh={refresh} />;
  if (current === 'messages') return <Messages userId={userId} loading={proposals.isPending} emptyText="Shortlist or accept a proposal to start a conversation with that creator" threads={received.filter(p => canMessage(p.status)).map(p => ({ id: p.id, title: `Creator ${p.creator_code}`, subtitle: p.project_title }))} />;
  if (current === 'settings') return <section><SectionTitle title="Profile / Settings" intro="Your name, photo and role appear with your projects. Your company name is never shown" /><div className={`max-w-xl ${card}`}><ProfileForm profile={profile} onSaved={() => toast.success('Profile saved')} /><p className="mt-6 text-sm text-muted-foreground">Signed in as {profile.contact_email}</p></div></section>;
  const live = rows.filter(p => !p.admin_hidden);
  return <section>
    <SectionTitle title={`Welcome, ${profile.display_name}`} intro="Your projects and the proposals they have received" />
    <div className="grid gap-4 sm:grid-cols-3">
      <Stat label="Active projects" value={projects.isPending ? '—' : live.filter(p => p.status !== 'Closed').length} hint="Open or in progress" />
      <Stat label="Proposals received" value={proposals.isPending ? '—' : received.length} />
      <Stat label="Projects completed" value={projects.isPending ? '—' : rows.filter(p => p.status === 'Closed').length} hint="Marked as closed" />
    </div>
    <div className={`mt-6 ${card}`}>
      <h2 className="text-xl font-semibold">Latest proposals</h2>
      {!received.length ? <p className="mt-4 text-muted-foreground">No proposals yet</p> : <ul className="mt-4 divide-y divide-border">{received.slice(0, 5).map(p => <li key={p.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 py-3"><div className="min-w-0"><p className="truncate font-medium">Creator {p.creator_code}</p><p className="truncate text-sm text-muted-foreground">{p.project_title} · {timeAgo(p.created_at)}</p></div><StatusBadge value={p.status} /></li>)}</ul>}
      <div className="mt-6 flex flex-wrap gap-3"><Button asChild><SectionLink role="brand" section="post" className="">Post a Project</SectionLink></Button><Button asChild variant="outline"><SectionLink role="brand" section="proposals" className="">Review proposals</SectionLink></Button></div>
    </div>
  </section>;
}

function ProjectForm({ userId, project, onDone }: { userId: string; project?: Project; onDone: () => void | Promise<void> }) {
  const [category, setCategory] = useState(project?.category ?? ''), [budget, setBudget] = useState(project?.budget ?? ''), [kept, setKept] = useState<string[]>(project?.reference_files ?? []), [busy, setBusy] = useState(false), [error, setError] = useState('');
  const today = new Date().toISOString().slice(0, 10);
  return <form className="space-y-5" onSubmit={async e => {
    e.preventDefault(); if (busy) return; const form = e.currentTarget; const data = new FormData(form);
    const files = data.getAll('files').filter((f): f is File => f instanceof File && f.size > 0);
    const parsed = projectSchema.safeParse({ title: data.get('title'), description: data.get('description'), deadline: data.get('deadline'), duration_format: data.get('duration_format'), reference_links: data.get('reference_links') ?? '', category, budget });
    if (!parsed.success) { setError(parsed.error.issues[0]?.message ?? 'Check your answers.'); return; }
    if (parsed.data.deadline < today && parsed.data.deadline !== project?.deadline) { setError('Choose a deadline that is today or later.'); return; }
    if (kept.length + files.length > MAX_REFERENCE_FILES) { setError(`Add up to ${MAX_REFERENCE_FILES} reference images.`); return; }
    setBusy(true); setError('');
    try {
      const uploaded: string[] = []; for (const file of files) uploaded.push(await uploadImage(`references/${userId}`, file));
      const values = { ...parsed.data, reference_links: parsed.data.reference_links || null, reference_files: [...kept, ...uploaded] };
      const { error: err } = project ? await supabase.from('projects').update(values).eq('id', project.id) : await supabase.from('projects').insert(values);
      if (err) throw new Error(project ? 'Your changes could not save. Please try again.' : 'Your project could not post. Please try again.');
      if (!project) { form.reset(); setCategory(''); setBudget(''); setKept([]); } else setKept(values.reference_files);
      await onDone();
    } catch (err) { setError(err instanceof Error ? err.message : 'Please try again.'); } finally { setBusy(false); }
  }}>
    <Field label="Title"><Input name="title" required maxLength={140} defaultValue={project?.title ?? ''} placeholder="e.g. 30-second AI launch film for a skincare range" /></Field>
    <div className="grid gap-5 sm:grid-cols-2">
      <div><span className="text-sm text-muted-foreground">Category</span><Select value={category} onValueChange={setCategory}><SelectTrigger aria-label="Category" className="mt-1.5"><SelectValue placeholder="Select category" /></SelectTrigger><SelectContent>{projectCategories.map(c => <SelectItem key={c} value={c}>{c}</SelectItem>)}</SelectContent></Select></div>
      <div><span className="text-sm text-muted-foreground">Budget</span><Select value={budget} onValueChange={setBudget}><SelectTrigger aria-label="Budget" className="mt-1.5"><SelectValue placeholder="Select budget" /></SelectTrigger><SelectContent>{budgetRanges.map(b => <SelectItem key={b} value={b}>{b}</SelectItem>)}</SelectContent></Select></div>
    </div>
    <Field label="Description"><Textarea name="description" required maxLength={5000} className="min-h-36" defaultValue={project?.description ?? ''} placeholder="What you need, the story or product, and deliverables" /></Field>
    <div className="grid gap-5 sm:grid-cols-2">
      <Field label="Deadline"><Input name="deadline" type="date" required {...(project ? {} : { min: today })} defaultValue={project?.deadline ?? ''} className="[color-scheme:dark]" /></Field>
      <Field label="Video duration / format"><Input name="duration_format" required maxLength={200} defaultValue={project?.duration_format ?? ''} placeholder="e.g. 30s, 16:9 and 9:16" /></Field>
    </div>
    <Field label="Reference links" hint="Optional. One link per line"><Textarea name="reference_links" maxLength={2000} rows={3} defaultValue={project?.reference_links ?? ''} placeholder="e.g. a video, moodboard or brand page" /></Field>
    <Field label="Reference images" hint={`Optional. JPG, PNG or WebP, up to 5 MB each, ${MAX_REFERENCE_FILES} at most`}><Input name="files" type="file" multiple accept="image/jpeg,image/png,image/webp" /></Field>
    {kept.length > 0 && <ul className="flex flex-wrap gap-2">{kept.map((path, i) => <li key={path} className="inline-flex items-center gap-2 rounded-md border border-border px-3 py-1.5 text-sm">Reference image {i + 1}<button type="button" className="text-brand-teal-bright hover:underline" onClick={() => setKept(list => list.filter(p => p !== path))}>Remove</button></li>)}</ul>}
    {error && <p role="alert" className="text-sm text-brand-teal-bright">{error}</p>}
    <Button disabled={busy}>{busy ? 'Saving…' : project ? 'Save changes' : 'Post project'}</Button>
  </form>;
}

function MyProjects({ userId, loading, projects, proposals, refresh }: { userId: string; loading: boolean; projects: Project[]; proposals: BrandProposal[]; refresh: () => Promise<void> }) {
  const [edit, setEdit] = useState<Project | null>(null), [remove, setRemove] = useState<Project | null>(null);
  async function setStatus(project: Project, status: string) { const { error } = await supabase.from('projects').update({ status }).eq('id', project.id); if (error) toast.error('Could not update the project'); else { toast.success(`Project marked ${status.toLowerCase()}`); await refresh(); } }
  return <section>
    <SectionTitle title="My Projects" intro="Only open projects are listed on the public Projects page" />
    {loading ? <p className="text-muted-foreground">Loading…</p> : !projects.length ? <div className={card}><p className="text-muted-foreground">You have not posted a project yet</p><Button asChild className="mt-6"><SectionLink role="brand" section="post" className="">Post a Project</SectionLink></Button></div> : <ul className="space-y-3">
      {projects.map(p => { const count = proposals.filter(x => x.project_id === p.id).length; return <li key={p.id} className="rounded-md border border-border bg-card p-5">
        <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-3"><Link to="/projects" search={{ p: p.id }} className="min-w-0 break-words text-lg font-semibold hover:text-brand-teal-bright">{p.title}</Link><StatusBadge value={p.status} /></div>
        <p className="mt-2 text-sm text-muted-foreground">{p.category} · {p.budget} · Due {shortDate(p.deadline)} · Posted {timeAgo(p.created_at)} · {count} {count === 1 ? 'proposal' : 'proposals'}{p.admin_hidden ? ' · Hidden by the JOMOVERSE team' : ''}</p>
        <div className="mt-4 flex flex-wrap items-center gap-2">
          <Select value={p.status} onValueChange={v => void setStatus(p, v)}><SelectTrigger aria-label={`Status of ${p.title}`} className="w-40"><SelectValue /></SelectTrigger><SelectContent>{projectStatuses.map(s => <SelectItem key={s} value={s}>{s}</SelectItem>)}</SelectContent></Select>
          <Button variant="outline" size="sm" onClick={() => setEdit(p)}>Edit</Button>
          {p.status !== 'Closed' && <Button variant="outline" size="sm" onClick={() => void setStatus(p, 'Closed')}>Close</Button>}
          <Button variant="ghost" size="sm" onClick={() => setRemove(p)}>Delete</Button>
        </div>
      </li>; })}
    </ul>}
    <Dialog open={!!edit} onOpenChange={open => { if (!open) setEdit(null); }}><DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-2xl"><DialogTitle>Edit project</DialogTitle><DialogDescription>{edit?.title}</DialogDescription>{edit && <ProjectForm key={edit.id} userId={userId} project={edit} onDone={async () => { toast.success('Project updated'); setEdit(null); await refresh(); }} />}</DialogContent></Dialog>
    <AlertDialog open={!!remove} onOpenChange={open => { if (!open) setRemove(null); }}><AlertDialogContent><AlertDialogHeader><AlertDialogTitle>Delete this project?</AlertDialogTitle><AlertDialogDescription>“{remove?.title}”, its proposals and their messages will be removed permanently.</AlertDialogDescription></AlertDialogHeader><AlertDialogFooter><AlertDialogCancel>Keep project</AlertDialogCancel><AlertDialogAction onClick={async () => { if (!remove) return; const { error } = await supabase.from('projects').delete().eq('id', remove.id); if (error) toast.error('Could not delete the project'); else { toast.success('Project deleted'); await refresh(); } }}>Delete project</AlertDialogAction></AlertDialogFooter></AlertDialogContent></AlertDialog>
  </section>;
}

function Proposals({ loading, proposals, refresh }: { loading: boolean; proposals: BrandProposal[]; refresh: () => Promise<void> }) {
  const [project, setProject] = useState('all'), [busy, setBusy] = useState('');
  const titles = [...new Map(proposals.map(p => [p.project_id, p.project_title])).entries()];
  const shown = project === 'all' ? proposals : proposals.filter(p => p.project_id === project);
  async function decide(p: BrandProposal, status: string) { setBusy(p.id); const { error } = await supabase.rpc('set_proposal_status', { p_id: p.id, p_status: status }); setBusy(''); if (error) toast.error('Could not update the proposal'); else { toast.success(`Proposal ${status.toLowerCase()}`); await refresh(); } }
  return <section>
    <SectionTitle title="Proposals" intro="Creators who applied to your projects. Their contact details stay private; talk to them in Messages after you shortlist or accept" />
    {loading ? <p className="text-muted-foreground">Loading…</p> : !proposals.length ? <p className={`${card} text-muted-foreground`}>No creator has applied yet</p> : <>
      <div className="mb-4 max-w-sm"><Select value={project} onValueChange={setProject}><SelectTrigger aria-label="Project"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="all">All projects</SelectItem>{titles.map(([id, title]) => <SelectItem key={id} value={id}>{title}</SelectItem>)}</SelectContent></Select></div>
      <ul className="space-y-4">{shown.map(p => <li key={p.id} className={card}>
        <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-3"><div className="min-w-0"><h2 className="text-lg font-semibold">Creator {p.creator_code}</h2><p className="truncate text-sm text-muted-foreground">{p.project_title} · Sent {timeAgo(p.created_at)}</p></div><StatusBadge value={p.status} /></div>
        {p.creator_skills.length > 0 && <p className="mt-3 text-sm text-muted-foreground">Skills: {p.creator_skills.join(', ')}</p>}
        <p className="mt-4 whitespace-pre-wrap break-words">{p.message}</p>
        {p.portfolio_link && <p className="mt-3 text-sm">Sample link: <ExternalLink value={p.portfolio_link} /></p>}
        <h3 className="mt-6 text-xs uppercase tracking-[0.16em] text-muted-foreground">Portfolio</h3>
        <div className="mt-3">{p.portfolio.length ? <PortfolioCards items={p.portfolio} /> : <p className="text-sm text-muted-foreground">This creator has not added portfolio work yet</p>}</div>
        <div className="mt-6 flex flex-wrap gap-2 border-t border-border pt-5">
          <Button size="sm" variant="outline" disabled={busy === p.id || p.status === 'Shortlisted'} onClick={() => void decide(p, 'Shortlisted')}>Shortlist</Button>
          <Button size="sm" disabled={busy === p.id || p.status === 'Accepted'} onClick={() => void decide(p, 'Accepted')}>Accept</Button>
          <Button size="sm" variant="ghost" disabled={busy === p.id || p.status === 'Rejected'} onClick={() => void decide(p, 'Rejected')}>Reject</Button>
          {canMessage(p.status) && <Button asChild size="sm" variant="ghost"><SectionLink role="brand" section="messages" className="">Message</SectionLink></Button>}
        </div>
      </li>)}</ul>
    </>}
  </section>;
}
