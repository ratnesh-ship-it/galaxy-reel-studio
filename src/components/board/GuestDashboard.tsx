import { useState } from 'react';
import { Link } from '@tanstack/react-router';
import { ChevronDown } from 'lucide-react';
import { useQuery } from '@tanstack/react-query';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { avatars } from '@/data/avatars';
import { contestsQuery } from '@/lib/board';
import { guestSectionIsPublic, type ExploreRole } from '@/lib/guest-entry';
import { SignInPanel, SkillPicker } from './Account';
import { RoleEntryButton } from './RoleEntry';
import { ContestGrid } from './Contests';
import { Browse } from './CreatorDashboard';

type GuestSection = { id: string; label: string };
export function GuestDashboard({ role, sections, current }: { role: ExploreRole; sections: GuestSection[]; current: string }) {
  const [open, setOpen] = useState(false), [access, setAccess] = useState(false);
  const [skills, setSkills] = useState<string[]>(['AI Video', 'AI Film', 'AI Ad', 'Other']);
  const [avatarSlug, setAvatarSlug] = useState('explorer');
  const avatar = avatars.find(a => a.slug === avatarSlug);
  const active = sections.find(s => s.id === current)?.label ?? 'Overview';
  const dashboard = role === 'brand' ? '/dashboard/brand' : '/dashboard/creator';
  return <div className="lg:grid lg:grid-cols-[240px_minmax(0,1fr)] lg:items-start lg:gap-8">
    <aside className="mb-6 rounded-md border border-border bg-card lg:sticky lg:top-24"><div className="border-b border-border p-5"><h1 className="text-lg font-semibold">{role === 'brand' ? 'Brand dashboard' : 'AI Creator dashboard'}</h1><p className="mt-1 text-sm text-muted-foreground">Exploring as a guest</p></div>
      <button className="flex w-full items-center justify-between p-4 text-left lg:hidden" aria-expanded={open} aria-controls="guest-menu" onClick={() => setOpen(v => !v)}>Menu · {active}<ChevronDown size={18} /></button>
      <nav id="guest-menu" aria-label="Guest dashboard" className={`${open ? 'block' : 'hidden'} p-2 lg:block`}><ul className="space-y-1">{sections.map(s => <li key={s.id}><Link to={dashboard} search={{ s: s.id }} onClick={() => { setOpen(false); setAccess(false); }} aria-current={s.id === current ? 'page' : undefined} className={`block rounded-md px-3 py-3 text-sm ${s.id === current ? 'bg-secondary text-brand-teal-bright' : 'text-muted-foreground hover:bg-secondary'}`}>{s.label}</Link></li>)}</ul></nav>
    </aside>
    <section className="min-w-0">
      {guestSectionIsPublic(role, current) ? current === 'browse' ? <Browse skills={skills} /> : current === 'contests' ? <GuestContests /> : current === 'settings' ? <div className="rounded-md border border-border bg-card p-6"><h2 className="text-2xl font-semibold">Profile / Settings</h2><p className="my-5 text-muted-foreground">Your browsing choice is remembered on this browser. Switching here does not change an existing account or give access to private information.</p>{role === 'creator' && <div className="mb-8 space-y-5">{avatar && <img src={avatar.image} width={96} height={96} alt={avatar.name} className="h-24 w-24 rounded-md object-cover" />}<Select value={avatarSlug} onValueChange={setAvatarSlug}><SelectTrigger aria-label="Preview an avatar"><SelectValue placeholder="Preview an avatar" /></SelectTrigger><SelectContent>{avatars.map(a => <SelectItem key={a.slug} value={a.slug}>{a.name}</SelectItem>)}</SelectContent></Select><SkillPicker value={skills} onChange={setSkills} /><p className="text-sm text-muted-foreground">Avatar and skills are a temporary preview. Create a verified profile to save your identity or upload a photo.</p></div>}<RoleEntryButton variant="outline">Switch role</RoleEntryButton></div> : <div className="rounded-md border border-border bg-card p-6 md:p-8"><p className="text-xs uppercase tracking-[0.16em] text-brand-teal-bright">Explore JOMOVERSE</p><h2 className="mt-4 text-3xl font-semibold">{role === 'brand' ? 'Find your next AI creator' : 'Find your next creative opportunity'}</h2><p className="mt-4 max-w-xl text-muted-foreground">Browse freely, without creating an account. Your private projects, applications and conversations become available after secure access.</p><div className="mt-8 flex flex-wrap gap-3"><Button asChild><Link to={role === 'brand' ? '/discover' : '/projects'}>{role === 'brand' ? 'Discover Creators' : 'Browse Projects'}</Link></Button><Button asChild variant="outline"><Link to="/contests">Explore contests & events</Link></Button></div></div>
      : <div className="rounded-md border border-border bg-card p-6 md:p-8"><h2 className="text-2xl font-semibold">{active}</h2><p className="mt-4 text-muted-foreground">{role === 'brand' ? 'Posting projects and publishing events or contests' : 'Applying, registering and saving portfolio work'}, and accessing private conversations, require a verified account. Nothing is saved while you explore.</p><Button className="mt-6" onClick={() => setAccess(true)}>Continue securely</Button>{access && <div className="mt-8"><SignInPanel role={role} redirect={`${dashboard}?s=${current}`} /></div>}</div>}
    </section>
  </div>;
}
function GuestContests() {
  const { data, isPending, isError } = useQuery(contestsQuery);
  return <><h2 className="mb-6 text-3xl font-semibold">Contests & Events</h2>{isPending ? <p>Loading contests…</p> : isError ? <p role="alert">Contests could not load. Please refresh.</p> : data?.length ? <ContestGrid contests={data} /> : <p className="text-muted-foreground">No contests or events are open right now.</p>}</>;
}