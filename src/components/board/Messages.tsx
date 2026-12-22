import { useEffect, useRef, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { supabase } from '@/integrations/supabase/client';
import { messageSchema, timeAgo } from '@/lib/board';
import { card, SectionTitle } from './DashboardShell';

export type Thread = { id: string; title: string; subtitle: string };
/** Conversations between a brand and a shortlisted or accepted creator, kept inside JOMOVERSE. */
export function Messages({ userId, threads, loading, emptyText }: { userId: string; threads: Thread[]; loading: boolean; emptyText: string }) {
  const [active, setActive] = useState<string | null>(null);
  const selected = threads.find(t => t.id === active) ?? threads[0];
  return <section>
    <SectionTitle title="Messages" intro="Conversations open once a proposal is shortlisted or accepted" />
    {loading ? <p className="text-muted-foreground">Loading…</p> : !selected ? <p className={`${card} text-muted-foreground`}>{emptyText}</p> : <div className="grid gap-4 lg:grid-cols-[260px_minmax(0,1fr)] lg:items-start">
      <ul aria-label="Conversations" className="grid gap-2">{threads.map(t => <li key={t.id}><button type="button" aria-pressed={t.id === selected.id} onClick={() => setActive(t.id)} className={`w-full rounded-md border bg-card p-3 text-left transition-colors ${t.id === selected.id ? 'border-brand-teal-bright' : 'border-border hover:border-muted-foreground'}`}><span className="block truncate font-medium">{t.title}</span><span className="block truncate text-sm text-muted-foreground">{t.subtitle}</span></button></li>)}</ul>
      <ThreadView key={selected.id} userId={userId} thread={selected} />
    </div>}
  </section>;
}
function ThreadView({ userId, thread }: { userId: string; thread: Thread }) {
  const client = useQueryClient(); const key = ['member', userId, 'messages', thread.id] as const; const box = useRef<HTMLDivElement>(null);
  const [text, setText] = useState(''), [busy, setBusy] = useState(false), [error, setError] = useState('');
  const { data, isPending, isError } = useQuery({ queryKey: key, refetchInterval: 10000, queryFn: async () => { const { data, error } = await supabase.from('proposal_messages').select('id,sender_id,body,created_at').eq('proposal_id', thread.id).order('created_at').order('id').limit(500); if (error) throw error; return data; } });
  useEffect(() => { if (box.current) box.current.scrollTop = box.current.scrollHeight; }, [data?.length]);
  return <div className="min-w-0 rounded-md border border-border bg-card">
    <div className="border-b border-border p-4"><h2 className="truncate font-semibold">{thread.title}</h2><p className="truncate text-sm text-muted-foreground">{thread.subtitle}</p></div>
    <div ref={box} data-lenis-prevent className="max-h-[50dvh] min-h-40 space-y-3 overflow-y-auto p-4" aria-live="polite">
      {isPending ? <p className="text-muted-foreground">Loading…</p> : isError ? <p role="alert">The messages could not load</p> : !data.length ? <p className="text-muted-foreground">No messages yet. Say hello</p>
        : data.map(m => { const mine = m.sender_id === userId; return <div key={m.id} className={`max-w-[85%] rounded-md border p-3 ${mine ? 'ml-auto border-brand-teal-bright/40 bg-secondary' : 'border-border'}`}><p className="whitespace-pre-wrap break-words">{m.body}</p><p className="mt-1 text-xs text-muted-foreground">{mine ? 'You' : 'Them'} · {timeAgo(m.created_at)}</p></div>; })}
    </div>
    <form className="grid gap-3 border-t border-border p-4 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-end" onSubmit={async e => {
      e.preventDefault(); if (busy) return; const parsed = messageSchema.safeParse(text); if (!parsed.success) return;
      setBusy(true); setError('');
      const { error: err } = await supabase.from('proposal_messages').insert({ proposal_id: thread.id, body: parsed.data });
      setBusy(false);
      if (err) { setError('Your message could not send. Please try again.'); return; }
      setText(''); await client.invalidateQueries({ queryKey: key });
    }}>
      <label className="block"><span className="sr-only">Message</span><Textarea value={text} onChange={e => setText(e.target.value)} maxLength={2000} rows={2} placeholder="Write a message" /></label>
      <Button disabled={busy || !text.trim()}>{busy ? 'Sending…' : 'Send'}</Button>
      {error && <p role="alert" className="text-sm text-brand-teal-bright sm:col-span-2">{error}</p>}
    </form>
  </div>;
}
