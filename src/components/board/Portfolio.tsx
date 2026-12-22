import { useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { supabase } from '@/integrations/supabase/client';
import { creatorSkills } from '@/config/forms';
import { PORTFOLIO_BUCKET, parseTags, portfolioSchema, type PortfolioItem } from '@/lib/board';
import { safePortfolio } from '@/lib/creators';
import { isVideoPath, uploadPortfolioFile, useMediaUrls } from '@/hooks/use-member';
import { Field } from './Account';

export function ExternalLink({ value }: { value: string }) {
  const href = safePortfolio(value);
  return href ? <a href={href} target="_blank" rel="noopener noreferrer" className="break-all text-brand-teal-bright hover:underline">{value}</a> : <span className="break-all">{value}</span>;
}
/** A creator's uploaded work: shown to them, and to brands reviewing their proposals. */
export function PortfolioCards({ items, onRemove }: { items: PortfolioItem[]; onRemove?: (item: PortfolioItem) => void }) {
  const urls = useMediaUrls(items.map(i => i.media_path), PORTFOLIO_BUCKET);
  return <ul className="grid gap-4 sm:grid-cols-2">{items.map(item => { const url = item.media_path ? urls[item.media_path] : undefined; return <li key={item.id} className="min-w-0 rounded-md border border-border p-4">
    {item.media_path && <div className="mb-3 aspect-video w-full overflow-hidden rounded-md bg-secondary">{url && (isVideoPath(item.media_path) ? <video src={url} controls preload="none" className="h-full w-full" aria-label={item.title} /> : <img src={url} alt={item.title} width={640} height={360} loading="lazy" className="h-full w-full object-cover" />)}</div>}
    <p className="break-words font-semibold">{item.title}</p>
    <p className="mt-1 text-sm text-muted-foreground">{[item.category, ...item.tags.map(t => `#${t}`)].join(' · ')}</p>
    {item.link && <p className="mt-2 text-sm"><ExternalLink value={item.link} /></p>}
    {onRemove && <Button variant="ghost" size="sm" className="mt-3" onClick={() => onRemove(item)}>Remove</Button>}
  </li>; })}</ul>;
}
export function PortfolioForm({ userId, queryKey }: { userId: string; queryKey: readonly unknown[] }) {
  const client = useQueryClient(); const [category, setCategory] = useState(''), [busy, setBusy] = useState(false), [error, setError] = useState('');
  return <form className="space-y-5" onSubmit={async e => {
    e.preventDefault(); if (busy) return; const form = e.currentTarget; const data = new FormData(form); const file = data.get('file');
    const parsed = portfolioSchema.safeParse({ title: data.get('title'), link: data.get('link') ?? '', category });
    if (!parsed.success) { setError(parsed.error.issues[0]?.message ?? 'Check your answers.'); return; }
    const hasFile = file instanceof File && file.size > 0;
    if (!hasFile && !parsed.data.link) { setError('Upload a file or add a link to the work.'); return; }
    setBusy(true); setError('');
    try {
      const media_path = hasFile ? await uploadPortfolioFile(userId, file) : null;
      const { error: err } = await supabase.from('portfolio_items').insert({ title: parsed.data.title, category: parsed.data.category, tags: parseTags(String(data.get('tags') ?? '')), link: parsed.data.link || null, media_path });
      if (err) throw new Error('Your work could not save. Please try again.');
      form.reset(); setCategory(''); await client.invalidateQueries({ queryKey });
    } catch (err) { setError(err instanceof Error ? err.message : 'Please try again.'); } finally { setBusy(false); }
  }}>
    <div className="grid gap-5 sm:grid-cols-2">
      <Field label="Title"><Input name="title" required maxLength={140} placeholder="e.g. Neon city chase – AI short" /></Field>
      <div><span className="text-sm text-muted-foreground">Category</span><Select value={category} onValueChange={setCategory}><SelectTrigger aria-label="Category" className="mt-1.5"><SelectValue placeholder="Select category" /></SelectTrigger><SelectContent>{creatorSkills.map(c => <SelectItem key={c} value={c}>{c}</SelectItem>)}</SelectContent></Select></div>
    </div>
    <Field label="Tags" hint="Separate tags with commas, up to 10"><Input name="tags" maxLength={300} placeholder="e.g. sci-fi, product, 30s" /></Field>
    <Field label="Video or image file" hint="MP4, WebM or MOV video, or JPG, PNG or WebP image, up to 50 MB"><Input name="file" type="file" accept="video/mp4,video/webm,video/quicktime,image/jpeg,image/png,image/webp" /></Field>
    <Field label="Or a link to the work"><Input name="link" maxLength={500} placeholder="e.g. a YouTube, Vimeo or Drive link" /></Field>
    {error && <p role="alert" className="text-sm text-brand-teal-bright">{error}</p>}
    <Button disabled={busy}>{busy ? 'Uploading…' : 'Add to portfolio'}</Button>
  </form>;
}
