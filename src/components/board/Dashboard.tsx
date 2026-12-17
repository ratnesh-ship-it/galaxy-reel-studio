import { useState } from 'react';
import { Link, useNavigate } from '@tanstack/react-router';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from '@/components/ui/alert-dialog';
import { supabase } from '@/integrations/supabase/client';
import { budgetRanges } from '@/config/budget';
import { projectCategories, projectFields, projectSchema, shortDate, timeAgo, type Project } from '@/lib/board';
import { useProfile, type MemberProfile } from '@/hooks/use-member';
import { Field, PhotoCircle, ProfileForm, SignInPanel } from './Account';

const card = 'rounded-md border border-border bg-card p-6 md:p-8';
export function Dashboard() {
  const { session, profile, loading, error } = useProfile();
  if (loading) return <p className="text-muted-foreground">Loading…</p>;
  if (!session) return <SignInPanel redirect="/dashboard" />;
  if (error) return <p role="alert">Your account could not load. Please refresh the page.</p>;
  if (!profile) return <div className={`mx-auto max-w-xl ${card}`}><h1 className="text-3xl font-semibold">Set up your profile</h1><p className="mb-8 mt-2 text-muted-foreground">This is how you appear on JOMOVERSE</p><ProfileForm /></div>;
  return <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_340px]">
    <div className="min-w-0 space-y-8">{profile.account_type === 'brand' ? <BrandArea userId={profile.user_id} /> : <CreatorArea userId={profile.user_id} />}</div>
    <ProfileCard profile={profile} />
  </div>;
}

function ProfileCard({ profile }: { profile: MemberProfile }) {
  const [editing, setEditing] = useState(false); const client = useQueryClient(); const navigate = useNavigate();
  async function signOut() { await client.cancelQueries({ queryKey: ['member'] }); client.removeQueries({ queryKey: ['member'] }); await supabase.auth.signOut(); await navigate({ to: '/account', replace: true }); }
  return <aside className={`${card} h-fit`}>
    <div className="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-4"><PhotoCircle path={profile.photo_path} name={profile.display_name} size={56} /><div className="min-w-0"><p className="truncate text-lg font-semibold">{profile.display_name}</p><p className="truncate text-sm text-muted-foreground">{profile.role_title || (profile.account_type === 'brand' ? 'Brand account' : 'AI creator')}</p></div></div>
    <p className="mt-4 text-sm text-muted-foreground">{profile.account_type === 'brand' ? 'Brand account · your company name is never shown on projects' : 'AI creator account'}</p>
    {editing ? <div className="mt-6"><ProfileForm profile={profile} onSaved={() => { setEditing(false); toast.success('Profile saved'); }} /></div> : <Button variant="outline" className="mt-6 w-full" onClick={() => setEditing(true)}>Edit profile</Button>}
    <Button variant="ghost" className="mt-3 w-full" onClick={signOut}>Sign out</Button>
  </aside>;
}

function BrandArea({ userId }: { userId: string }) {
  const client = useQueryClient(); const key = ['member', userId, 'projects'] as const;
  const [category, setCategory] = useState(''), [budget, setBudget] = useState(''), [busy, setBusy] = useState(false), [error, setError] = useState(''), [remove, setRemove] = useState<Project | null>(null);
  const { data: projects, isPending } = useQuery({ queryKey: key, queryFn: async (): Promise<Project[]> => { const { data, error } = await supabase.from('projects').select(projectFields).eq('owner_id', userId).order('created_at', { ascending: false }).limit(200); if (error) throw error; return data; } });
  const refresh = async () => { await client.invalidateQueries({ queryKey: key }); await client.invalidateQueries({ queryKey: ['projects'] }); await client.invalidateQueries({ queryKey: ['project'] }); };
  const today = new Date().toISOString().slice(0, 10);
  return <>
    <section className={card}>
      <h1 className="text-3xl font-semibold">Post a Project</h1>
      <p className="mt-2 text-muted-foreground">Ask AI creators for videos, films or ads. It appears on the Projects page as soon as you post it</p>
      <form className="mt-8 space-y-5" onSubmit={async e => {
        e.preventDefault(); if (busy) return; const form = e.currentTarget;
        const parsed = projectSchema.safeParse({ ...Object.fromEntries(new FormData(form)), category, budget });
        if (!parsed.success) { setError(parsed.error.issues[0]?.message ?? 'Check your answers.'); return; }
        if (parsed.data.deadline < today) { setError('Choose a deadline that is today or later.'); return; }
        setBusy(true); setError('');
        const { error: err } = await supabase.from('projects').insert(parsed.data);
        setBusy(false);
        if (err) { setError('Your project could not post. Please try again.'); return; }
        form.reset(); setCategory(''); setBudget(''); toast.success('Project posted'); await refresh();
      }}>
        <Field label="Title"><Input name="title" required maxLength={140} placeholder="e.g. 30-second AI launch film for a skincare range" /></Field>
        <div className="grid gap-5 sm:grid-cols-2">
          <div><span className="text-sm text-muted-foreground">Category</span><Select value={category} onValueChange={setCategory}><SelectTrigger aria-label="Category" className="mt-1.5"><SelectValue placeholder="Select category" /></SelectTrigger><SelectContent>{projectCategories.map(c => <SelectItem key={c} value={c}>{c}</SelectItem>)}</SelectContent></Select></div>
          <div><span className="text-sm text-muted-foreground">Budget</span><Select value={budget} onValueChange={setBudget}><SelectTrigger aria-label="Budget" className="mt-1.5"><SelectValue placeholder="Select budget" /></SelectTrigger><SelectContent>{budgetRanges.map(b => <SelectItem key={b} value={b}>{b}</SelectItem>)}</SelectContent></Select></div>
        </div>
        <Field label="Description"><Textarea name="description" required maxLength={5000} className="min-h-36" placeholder="What you need, the story or product, references and deliverables" /></Field>
        <div className="grid gap-5 sm:grid-cols-2">
          <Field label="Deadline"><Input name="deadline" type="date" required min={today} className="[color-scheme:dark]" /></Field>
          <Field label="Video duration / format"><Input name="duration_format" required maxLength={200} placeholder="e.g. 30s, 16:9 and 9:16" /></Field>
        </div>
        {error && <p role="alert" className="text-sm text-brand-teal-bright">{error}</p>}
        <Button disabled={busy}>{busy ? 'Posting…' : 'Post project'}</Button>
      </form>
    </section>
    <section className={card}>
      <h2 className="text-2xl font-semibold">Your projects</h2>
      {isPending ? <p className="mt-6 text-muted-foreground">Loading…</p> : !projects?.length ? <p className="mt-6 text-muted-foreground">You have not posted a project yet</p> : <ul className="mt-6 divide-y divide-border">
        {projects.map(p => <li key={p.id} className="grid gap-3 py-4 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center">
          <div className="min-w-0"><Link to="/projects" search={{ p: p.id }} className="block truncate font-semibold hover:text-brand-teal-bright">{p.title}</Link><p className="mt-1 text-sm text-muted-foreground">{p.category} · {p.budget} · Due {shortDate(p.deadline)} · {timeAgo(p.created_at)}{p.admin_hidden ? ' · Hidden by the JOMOVERSE team' : !p.is_published ? ' · Hidden' : ''}</p></div>
          <div className="flex gap-2"><Button variant="outline" size="sm" disabled={p.admin_hidden} onClick={async () => { const { error } = await supabase.from('projects').update({ is_published: !p.is_published }).eq('id', p.id); if (error) toast.error('Could not update the project'); else await refresh(); }}>{p.is_published ? 'Hide' : 'Show'}</Button><Button variant="ghost" size="sm" onClick={() => setRemove(p)}>Delete</Button></div>
        </li>)}
      </ul>}
      <p className="mt-6 text-sm text-muted-foreground">Proposals from creators go to the JOMOVERSE team, who connect you with the right talent</p>
    </section>
    <AlertDialog open={!!remove} onOpenChange={open => { if (!open) setRemove(null); }}><AlertDialogContent><AlertDialogHeader><AlertDialogTitle>Delete this project?</AlertDialogTitle><AlertDialogDescription>“{remove?.title}” and any proposals sent for it will be removed permanently.</AlertDialogDescription></AlertDialogHeader><AlertDialogFooter><AlertDialogCancel>Keep project</AlertDialogCancel><AlertDialogAction onClick={async () => { if (!remove) return; const { error } = await supabase.from('projects').delete().eq('id', remove.id); if (error) toast.error('Could not delete the project'); else { toast.success('Project deleted'); await refresh(); } }}>Delete project</AlertDialogAction></AlertDialogFooter></AlertDialogContent></AlertDialog>
  </>;
}

function CreatorArea({ userId }: { userId: string }) {
  const { data, isPending } = useQuery({ queryKey: ['member', userId, 'proposals'] as const, queryFn: async () => { const { data, error } = await supabase.from('project_proposals').select('id,project_id,message,created_at,projects(title,category,deadline)').eq('creator_id', userId).order('created_at', { ascending: false }).limit(200); if (error) throw error; return data; } });
  return <section className={card}>
    <h1 className="text-3xl font-semibold">Your proposals</h1>
    <p className="mt-2 text-muted-foreground">Projects you have applied to. The JOMOVERSE team contacts you when a brand is interested</p>
    {isPending ? <p className="mt-6 text-muted-foreground">Loading…</p> : !data?.length ? <p className="mt-6 text-muted-foreground">You have not sent a proposal yet</p> : <ul className="mt-6 divide-y divide-border">
      {data.map(row => <li key={row.id} className="py-4"><Link to="/projects" search={{ p: row.project_id }} className="font-semibold hover:text-brand-teal-bright">{row.projects?.title ?? 'Project'}</Link><p className="mt-1 text-sm text-muted-foreground">{row.projects?.category} · Sent {timeAgo(row.created_at)}</p><p className="mt-2 line-clamp-2 text-sm text-muted-foreground">{row.message}</p></li>)}
    </ul>}
    <div className="mt-8 flex flex-wrap gap-3"><Button asChild><Link to="/projects">Browse projects</Link></Button><Button asChild variant="outline"><Link to="/contests">View contests</Link></Button></div>
  </section>;
}
