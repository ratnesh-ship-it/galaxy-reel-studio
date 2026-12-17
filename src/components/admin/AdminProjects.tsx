import { Fragment, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { supabase } from '@/integrations/supabase/client';
import { logActivity } from '@/lib/admin';
import { shortDate } from '@/lib/board';
import { StatusPill, Truncated, joinedDate } from './AdminPresentation';

type Row = { id: string; title: string; category: string; budget: string; deadline: string; poster_name: string; poster_role: string | null; is_published: boolean; admin_hidden: boolean; created_at: string };
export function AdminProjects() {
  const [open, setOpen] = useState<string | null>(null), [remove, setRemove] = useState<Row | null>(null), [typed, setTyped] = useState(''), [busy, setBusy] = useState(false);
  const { data, refetch, isPending, error } = useQuery({ queryKey: ['admin', 'projects'], queryFn: async () => {
    const { data: projects, error } = await supabase.from('projects').select('id,title,category,budget,deadline,poster_name,poster_role,is_published,admin_hidden,created_at').order('created_at', { ascending: false }).limit(500); if (error) throw error;
    const { data: proposals, error: proposalError } = await supabase.from('project_proposals').select('id,project_id,creator_id,message,portfolio_link,created_at').order('created_at', { ascending: false }).limit(1000); if (proposalError) throw proposalError;
    const ids = [...new Set(proposals.map(p => p.creator_id))];
    const { data: people, error: peopleError } = ids.length ? await supabase.from('member_profiles').select('user_id,display_name,contact_email').in('user_id', ids) : { data: [], error: null }; if (peopleError) throw peopleError;
    return { projects, proposals, people: new Map(people.map(p => [p.user_id, p])) };
  } });
  if (isPending) return <p>Loading projects…</p>;
  if (error || !data) return <p role="alert">Could not load projects</p>;
  if (!data.projects.length) return <p className="admin-empty">No projects have been posted yet</p>;
  return <div className="admin-stack"><div className="admin-table-wrap"><table className="admin-table"><thead><tr><th>Title</th><th>Category</th><th>Posted by</th><th>Budget</th><th>Deadline</th><th>Posted</th><th>Status</th><th>Proposals</th><th>Actions</th></tr></thead><tbody>
    {data.projects.map(p => { const proposals = data.proposals.filter(x => x.project_id === p.id); return <Fragment key={p.id}>
      <tr><td><Truncated value={p.title} /></td><td>{p.category}</td><td><Truncated value={p.poster_role ? `${p.poster_name} · ${p.poster_role}` : p.poster_name} /></td><td>{p.budget}</td><td>{shortDate(p.deadline)}</td><td>{joinedDate(p.created_at)}</td><td><StatusPill value={p.is_published && !p.admin_hidden} /></td>
        <td>{proposals.length ? <Button variant="ghost" size="sm" aria-expanded={open === p.id} onClick={() => setOpen(open === p.id ? null : p.id)}>{proposals.length} · {open === p.id ? 'Close' : 'View'}</Button> : '0'}</td>
        <td><div className="flex gap-1"><Button variant="ghost" size="sm" onClick={async () => { const { error } = await supabase.from('projects').update({ admin_hidden: !p.admin_hidden }).eq('id', p.id); if (error) toast.error('Could not update the project'); else { await logActivity(p.admin_hidden ? 'show project' : 'hide project', 'projects', { title: p.title }); await refetch(); } }}>{p.admin_hidden ? 'Show' : 'Hide'}</Button><Button variant="ghost" size="icon" aria-label={`Delete ${p.title}`} onClick={() => { setRemove(p); setTyped(''); }}><Trash2 size={16} /></Button></div></td></tr>
      {open === p.id && <tr><td colSpan={9} style={{ maxWidth: 'none', whiteSpace: 'normal' }}><ul className="space-y-4 py-2">{proposals.map(x => { const person = data.people.get(x.creator_id); return <li key={x.id}><p className="font-medium">{person?.display_name ?? 'Creator'} · <a href={`mailto:${person?.contact_email ?? ''}`}>{person?.contact_email ?? 'No email'}</a> · <span className="font-normal text-muted-foreground">{joinedDate(x.created_at)}</span></p><p className="mt-1 whitespace-pre-wrap break-words text-muted-foreground">{x.message}</p>{x.portfolio_link && <p className="mt-1 break-all">Link: {x.portfolio_link}</p>}</li>; })}</ul></td></tr>}
    </Fragment>; })}
  </tbody></table></div>
  <Dialog open={!!remove} onOpenChange={o => { if (!o) setRemove(null); }}><DialogContent className="admin-dialog"><DialogHeader><DialogTitle>Delete project</DialogTitle></DialogHeader><p className="text-sm text-muted-foreground">Type DELETE to permanently remove “{remove?.title}” and its proposals.</p><Input aria-label="Confirm project deletion" value={typed} onChange={e => setTyped(e.target.value)} /><Button variant="destructive" className="admin-danger" disabled={typed !== 'DELETE' || busy} onClick={async () => { if (!remove) return; setBusy(true); const { error } = await supabase.from('projects').delete().eq('id', remove.id); if (error) toast.error('Could not delete the project'); else { await logActivity('delete project', 'projects', { title: remove.title }); toast.success('Project deleted'); setRemove(null); await refetch(); } setBusy(false); }}>Delete permanently</Button></DialogContent></Dialog></div>;
}
