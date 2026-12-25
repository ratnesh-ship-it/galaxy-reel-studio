import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Pencil, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { supabase } from '@/integrations/supabase/client';
import { logActivity } from '@/lib/admin';
import { contestSchema, DEFAULT_CONTEST_FEE, feeLabel, type Contest } from '@/lib/board';
import { uploadImage } from '@/hooks/use-member';
import { StatusPill, Truncated, joinedDate } from './AdminPresentation';

const localInput = (iso: string) => { const d = new Date(iso); return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16); };
export function AdminContests() {
  const [editing, setEditing] = useState<Contest | null>(null), [formKey, setFormKey] = useState(0), [busy, setBusy] = useState(false), [error, setError] = useState(''), [remove, setRemove] = useState<Contest | null>(null), [typed, setTyped] = useState('');
  const { data, refetch, isPending, error: loadError } = useQuery({ queryKey: ['admin', 'contests'], queryFn: async (): Promise<Contest[]> => { const { data, error } = await supabase.from('contests').select('*').order('created_at', { ascending: false }).limit(500); if (error) throw error; return data; } });
  const reset = () => { setEditing(null); setError(''); setFormKey(k => k + 1); };
  async function save(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault(); if (busy) return; const form = new FormData(e.currentTarget); const file = form.get('banner');
    const parsed = contestSchema.safeParse(Object.fromEntries(form));
    if (!parsed.success) { setError(parsed.error.issues[0]?.message ?? 'Check the form.'); return; }
    setBusy(true); setError('');
    try {
      const banner_path = file instanceof File && file.size > 0 ? await uploadImage('contests', file) : editing?.banner_path ?? null;
      const values = { ...parsed.data, deadline: new Date(parsed.data.deadline).toISOString(), banner_path };
      const { error: err } = editing ? await supabase.from('contests').update(values).eq('id', editing.id) : await supabase.from('contests').insert(values);
      if (err) throw new Error('The contest could not save.');
      await logActivity(editing ? 'update contest' : 'create contest', 'contests', { title: values.title });
      toast.success(editing ? 'Contest updated' : 'Contest published'); reset(); await refetch();
    } catch (err) { setError(err instanceof Error ? err.message : 'The contest could not save.'); } finally { setBusy(false); }
  }
  return <div className="admin-stack">
    <section className="admin-card">
      <h2>{editing ? `Edit “${editing.title}”` : 'Create a contest'}</h2>
      <form key={`${formKey}-${editing?.id ?? 'new'}`} className="mt-5 grid gap-4 md:grid-cols-2" onSubmit={save}>
        <label className="block text-sm md:col-span-2">Contest title<Input className="mt-2" name="title" required maxLength={160} defaultValue={editing?.title ?? ''} /></label>
        <label className="block text-sm md:col-span-2">Brief<Textarea className="mt-2 min-h-28" name="brief" required maxLength={8000} defaultValue={editing?.brief ?? ''} /></label>
        <label className="block text-sm md:col-span-2">Prize(s)<Textarea className="mt-2" name="prizes" required maxLength={2000} defaultValue={editing?.prizes ?? ''} /></label>
        <label className="block text-sm">Registration fee (USD)<Input className="mt-2" name="registration_fee_usd" type="number" min={0} step="0.01" required defaultValue={editing?.registration_fee_usd ?? DEFAULT_CONTEST_FEE} /></label>
        <label className="block text-sm">Deadline<Input className="mt-2 [color-scheme:dark]" name="deadline" type="datetime-local" required defaultValue={editing ? localInput(editing.deadline) : ''} /></label>
        <label className="block text-sm">Video length<Input className="mt-2" name="video_length" required maxLength={200} placeholder="e.g. 1 minute" defaultValue={editing?.video_length ?? ''} /></label>
        <label className="block text-sm">Banner image{editing?.banner_path ? ' (leave empty to keep the current one)' : ''}<Input className="mt-2" name="banner" type="file" accept="image/jpeg,image/png,image/webp" /></label>
        <label className="block text-sm md:col-span-2">Rules<Textarea className="mt-2 min-h-28" name="rules" required maxLength={8000} defaultValue={editing?.rules ?? ''} /></label>
        {error && <p role="alert" className="admin-danger-text md:col-span-2">{error}</p>}
        <div className="flex gap-3 md:col-span-2"><Button disabled={busy}>{busy ? 'Saving…' : editing ? 'Save changes' : 'Publish contest'}</Button>{editing && <Button type="button" variant="outline" onClick={reset}>Cancel</Button>}</div>
      </form>
    </section>
    {isPending ? <p>Loading contests…</p> : loadError ? <p role="alert">Could not load contests</p> : !data?.length ? <p className="admin-empty">No contests yet</p> : <div className="admin-table-wrap"><table className="admin-table"><thead><tr><th>Title</th><th>Prize</th><th>Fee</th><th>Deadline</th><th>Status</th><th>Actions</th></tr></thead><tbody>
      {data.map(c => <tr key={c.id}><td><Truncated value={c.title} /></td><td><Truncated value={c.prizes} /></td><td>{feeLabel(c.registration_fee_usd)}</td><td>{joinedDate(c.deadline)}</td><td><StatusPill value={c.is_published} /></td><td><div className="flex gap-1">
        <Button variant="ghost" size="sm" onClick={async () => { const { error } = await supabase.from('contests').update({ is_published: !c.is_published, admin_hidden: c.is_published }).eq('id', c.id); if (error) toast.error('Could not update the contest'); else { await logActivity(c.is_published ? 'hide contest' : 'show contest', 'contests', { title: c.title }); await refetch(); } }}>{c.is_published ? 'Hide' : 'Show'}</Button>
        <Button variant="ghost" size="icon" aria-label={`Edit ${c.title}`} onClick={() => { setEditing(c); setError(''); window.scrollTo({ top: 0 }); }}><Pencil size={16} /></Button>
        <Button variant="ghost" size="icon" aria-label={`Delete ${c.title}`} onClick={() => { setRemove(c); setTyped(''); }}><Trash2 size={16} /></Button></div></td></tr>)}
    </tbody></table></div>}
    <ContestEntries />
    <Dialog open={!!remove} onOpenChange={open => { if (!open) setRemove(null); }}><DialogContent className="admin-dialog"><DialogHeader><DialogTitle>Delete contest</DialogTitle></DialogHeader><p className="text-sm text-muted-foreground">Type DELETE to permanently remove “{remove?.title}”.</p><Input aria-label="Confirm contest deletion" value={typed} onChange={e => setTyped(e.target.value)} /><Button variant="destructive" className="admin-danger" disabled={typed !== 'DELETE' || busy} onClick={async () => { if (!remove) return; setBusy(true); const { error } = await supabase.from('contests').delete().eq('id', remove.id); if (error) toast.error('Could not delete the contest'); else { await logActivity('delete contest', 'contests', { title: remove.title }); toast.success('Contest deleted'); if (editing?.id === remove.id) reset(); setRemove(null); await refetch(); } setBusy(false); }}>Delete permanently</Button></DialogContent></Dialog>
  </div>;
}

/** Creators registered for contests; the team marks a fee paid once it is collected. */
function ContestEntries() {
  const { data, refetch, isPending, error } = useQuery({ queryKey: ['admin', 'contest-entries'], queryFn: async () => {
    const { data: entries, error } = await supabase.from('contest_entries').select('id,creator_id,payment_status,created_at,contests(title)').order('created_at', { ascending: false }).limit(1000); if (error) throw error;
    const ids = [...new Set(entries.map(e => e.creator_id))];
    const { data: people, error: peopleError } = ids.length ? await supabase.from('member_profiles').select('user_id,display_name,contact_email').in('user_id', ids) : { data: [], error: null }; if (peopleError) throw peopleError;
    return { entries, people: new Map(people.map(p => [p.user_id, p])) };
  } });
  return <section className="admin-card"><h2>Contest registrations</h2>
    {isPending ? <p className="mt-4">Loading registrations…</p> : error || !data ? <p role="alert" className="mt-4">Could not load registrations</p> : !data.entries.length ? <p className="mt-4 text-muted-foreground">No creator has registered yet</p> : <div className="admin-table-wrap mt-4"><table className="admin-table"><thead><tr><th>Contest</th><th>Creator</th><th>Email</th><th>Registered</th><th>Fee</th><th>Actions</th></tr></thead><tbody>
      {data.entries.map(e => { const person = data.people.get(e.creator_id); const paid = e.payment_status === 'Paid'; return <tr key={e.id}><td><Truncated value={e.contests?.title ?? 'Contest'} /></td><td><Truncated value={person?.display_name ?? 'Creator'} /></td><td><Truncated value={person?.contact_email ?? '—'} /></td><td>{joinedDate(e.created_at)}</td><td>{e.payment_status}</td>
        <td><Button variant="ghost" size="sm" onClick={async () => { const { error } = await supabase.from('contest_entries').update({ payment_status: paid ? 'Unpaid' : 'Paid' }).eq('id', e.id); if (error) toast.error('Could not update the registration'); else { await logActivity(paid ? 'mark contest fee unpaid' : 'mark contest fee paid', 'contest_entries', { contest: e.contests?.title ?? '' }); await refetch(); } }}>{paid ? 'Mark unpaid' : 'Mark paid'}</Button></td></tr>; })}
    </tbody></table></div>}
  </section>;
}
