import { useState } from 'react';
import { Link } from '@tanstack/react-router';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { supabase } from '@/integrations/supabase/client';
import { brandContestSchema, contestFields, DEFAULT_CONTEST_FEE, shortDate, type Contest } from '@/lib/board';
import { Field } from './Account';

const localDate = (iso: string | null | undefined) => { if (!iso) return ''; const date = new Date(iso); return new Date(date.getTime() - date.getTimezoneOffset() * 60000).toISOString().slice(0, 16); };
export function BrandContests({ userId }: { userId: string }) {
  const client = useQueryClient(); const key = ['member', userId, 'owned-contests'];
  const { data, isPending, isError } = useQuery({ queryKey: key, queryFn: async (): Promise<Contest[]> => { const { data, error } = await supabase.from('contests').select(contestFields).eq('owner_id', userId).order('created_at', { ascending: false }).order('id').limit(200); if (error) throw error; return data; } });
  const [edit, setEdit] = useState<Contest | null>(null), [revision, setRevision] = useState(0), [busy, setBusy] = useState(false);
  async function refresh() { await client.invalidateQueries({ queryKey: key }); await client.invalidateQueries({ queryKey: ['contests'] }); }
  return <section><h1 className="text-3xl font-semibold">Contests & Events</h1><p className="mt-3 text-muted-foreground">Publish directly for AI creators. Your company name is not displayed. The JOMOVERSE team can moderate listings.</p>
    <div className="mt-6 rounded-md border border-border bg-card p-5 md:p-8"><h2 className="mb-6 text-xl font-semibold">{edit ? 'Edit listing' : 'Create a contest or event'}</h2><ListingForm key={`${edit?.id ?? 'new'}-${revision}`} userId={userId} listing={edit} onDone={async () => { setEdit(null); setRevision(v => v + 1); await refresh(); }} />{edit && <Button variant="ghost" className="mt-3" onClick={() => setEdit(null)}>Cancel editing</Button>}</div>
    <h2 className="mb-4 mt-10 text-xl font-semibold">Your listings</h2>
    {isPending ? <p>Loading listings…</p> : isError ? <p role="alert">Your listings could not load. Please refresh.</p> : !data?.length ? <p className="text-muted-foreground">You have not published a contest or event yet.</p> : <ul className="space-y-4">{data.map(c => <li key={c.id} className="rounded-md border border-border bg-card p-5"><h3 className="break-words text-lg font-semibold">{c.title}</h3><p className="mt-2 text-sm text-muted-foreground">{c.kind === 'event' ? 'Event' : 'Contest'} · Registration closes {shortDate(c.deadline)} · {c.admin_hidden ? 'Hidden by JOMOVERSE' : c.is_published ? 'Published' : 'Hidden'}</p><div className="mt-4 flex flex-wrap gap-2"><Button variant="outline" disabled={busy} onClick={() => setEdit(c)}>Edit listing</Button><Button variant="outline" disabled={busy || !!c.admin_hidden} onClick={async () => { setBusy(true); const { error } = await supabase.from('contests').update({ is_published: !c.is_published }).eq('id', c.id).eq('owner_id', userId); setBusy(false); if (error) toast.error('Could not change visibility'); else await refresh(); }}>{c.is_published ? 'Hide listing' : 'Publish listing'}</Button>{c.is_published && !c.admin_hidden && <Button asChild variant="ghost"><Link to="/contests/$contestId" params={{ contestId: c.id }}>View listing</Link></Button>}</div></li>)}</ul>}
  </section>;
}
function ListingForm({ userId, listing, onDone }: { userId: string; listing: Contest | null; onDone: () => Promise<void> }) {
  const [kind, setKind] = useState(listing?.kind ?? 'contest'), [busy, setBusy] = useState(false), [error, setError] = useState('');
  return <form className="grid gap-5 sm:grid-cols-2" onSubmit={async e => {
    e.preventDefault(); if (busy) return; const form = new FormData(e.currentTarget);
    const parsed = brandContestSchema.safeParse({ ...Object.fromEntries(form), kind });
    if (!parsed.success) { setError(parsed.error.issues[0]?.message ?? 'Check the form'); return; }
    if (!listing && new Date(parsed.data.deadline).getTime() <= Date.now()) { setError('Choose a future registration deadline.'); return; }
    setBusy(true); setError('');
    try {
      const values = { ...parsed.data, city: parsed.data.city || null, venue: parsed.data.venue || null, starts_at: parsed.data.starts_at ? new Date(parsed.data.starts_at).toISOString() : null, deadline: new Date(parsed.data.deadline).toISOString() };
      const result = listing ? await supabase.from('contests').update(values).eq('id', listing.id).eq('owner_id', userId) : await supabase.from('contests').insert({ ...values, owner_id: userId });
      if (result.error) throw new Error('The listing could not save. Please try again.');
      toast.success(listing ? 'Listing updated' : 'Listing published'); await onDone();
    } catch (err) { setError(err instanceof Error ? err.message : 'Please try again.'); } finally { setBusy(false); }
  }}>
    <div className="sm:col-span-2"><span className="text-sm text-muted-foreground">Listing type</span><Select value={kind} onValueChange={setKind}><SelectTrigger className="mt-2" aria-label="Listing type"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="contest">Contest</SelectItem><SelectItem value="event">Event</SelectItem></SelectContent></Select></div>
    <div className="sm:col-span-2"><Field label="Title"><Input name="title" required maxLength={160} defaultValue={listing?.title ?? ''} /></Field></div>
    <div className="sm:col-span-2"><Field label="Brief"><Textarea name="brief" required maxLength={8000} defaultValue={listing?.brief ?? ''} /></Field></div>
    <Field label="City"><Input name="city" required={kind === 'event'} maxLength={160} defaultValue={listing?.city ?? ''} /></Field>
    <Field label="Venue"><Input name="venue" required={kind === 'event'} maxLength={300} defaultValue={listing?.venue ?? ''} /></Field>
    <Field label="Registration deadline"><Input name="deadline" type="datetime-local" required defaultValue={localDate(listing?.deadline)} className="[color-scheme:dark]" /></Field>
    <Field label="Start date and time"><Input name="starts_at" type="datetime-local" required={kind === 'event'} defaultValue={localDate(listing?.starts_at)} className="[color-scheme:dark]" /></Field>
    <Field label="Registration fee (USD)"><Input name="registration_fee_usd" type="number" min={0} max={100000} step="0.01" required defaultValue={listing?.registration_fee_usd ?? DEFAULT_CONTEST_FEE} /><span className="mt-2 block text-sm text-muted-foreground">Fees are recorded as unpaid; online payment is not connected.</span></Field>
    <Field label={kind === 'event' ? 'Event duration / format' : 'Video length'}><Input name="video_length" required maxLength={200} defaultValue={listing?.video_length ?? ''} /></Field>
    <div className="sm:col-span-2"><Field label={kind === 'event' ? 'What participants receive' : 'Prizes'}><Textarea name="prizes" required maxLength={2000} defaultValue={listing?.prizes ?? ''} /></Field></div>
    <div className="sm:col-span-2"><Field label="Rules"><Textarea name="rules" required maxLength={8000} defaultValue={listing?.rules ?? ''} /></Field></div>
    {error && <p role="alert" className="text-brand-teal-bright sm:col-span-2">{error}</p>}
    <div className="sm:col-span-2"><Button disabled={busy}>{busy ? 'Saving…' : listing ? 'Save listing' : 'Publish listing'}</Button></div>
  </form>;
}