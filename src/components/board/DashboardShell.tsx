import { useEffect, useState, type ReactNode } from 'react';
import { Link, useNavigate } from '@tanstack/react-router';
import { useQueryClient } from '@tanstack/react-query';
import { ChevronDown, LogOut, type LucideIcon } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { supabase } from '@/integrations/supabase/client';
import { useProfile, type MemberProfile } from '@/hooks/use-member';
import { PhotoCircle, ProfileForm, SignInPanel, type Role } from './Account';
import { GuestDashboard } from './GuestDashboard';

export const card = 'rounded-md border border-border bg-card p-5 md:p-8';
export type Section = { id: string; label: string; icon: LucideIcon };

/** Link to one section of the signed-in person's own dashboard. */
export function SectionLink({ role, section, className, children, current }: { role: Role; section: string; className: string; children: ReactNode; current?: boolean }) {
  const aria = current ? { 'aria-current': 'page' as const } : {};
  return role === 'brand'
    ? <Link to="/dashboard/brand" search={{ s: section }} className={className} {...aria}>{children}</Link>
    : <Link to="/dashboard/creator" search={{ s: section }} className={className} {...aria}>{children}</Link>;
}
export function Stat({ label, value, hint }: { label: string; value: string | number; hint?: string }) {
  return <div className="rounded-md border border-border bg-card p-5"><p className="text-xs uppercase tracking-[0.16em] text-muted-foreground">{label}</p><p className="mt-3 text-4xl font-semibold tabular-nums">{value}</p>{hint && <p className="mt-2 text-sm text-muted-foreground">{hint}</p>}</div>;
}
const tones: Record<string, string> = { Open: 'border-brand-teal-bright/50 text-brand-teal-bright', Accepted: 'border-brand-teal-bright/50 text-brand-teal-bright', Paid: 'border-brand-teal-bright/50 text-brand-teal-bright', Shortlisted: 'border-foreground/40 text-foreground', 'In Progress': 'border-foreground/40 text-foreground' };
export function StatusBadge({ value }: { value: string }) {
  return <span className={`inline-flex shrink-0 rounded-sm border px-2 py-0.5 text-xs font-medium uppercase tracking-[0.12em] ${tones[value] ?? 'border-border text-muted-foreground'}`}>{value}</span>;
}
export function SectionTitle({ title, intro }: { title: string; intro?: string }) {
  return <div className="mb-6"><h1 className="text-3xl font-semibold">{title}</h1>{intro && <p className="mt-2 text-muted-foreground">{intro}</p>}</div>;
}

/** Signed-in frame for one role: sidebar on desktop, a collapsible menu on small screens. */
export function DashboardShell({ role, sections, current, children }: { role: Role; sections: Section[]; current: string; children: (profile: MemberProfile) => ReactNode }) {
  const { session, profile, loading, error } = useProfile(); const navigate = useNavigate(); const client = useQueryClient();
  const [open, setOpen] = useState(false);
  const other = profile && profile.account_type !== role ? profile.account_type : null;
  // A brand cannot open the creator dashboard and a creator cannot open the brand one.
  useEffect(() => { if (other === 'brand') void navigate({ to: '/dashboard/brand', replace: true }); else if (other) void navigate({ to: '/dashboard/creator', replace: true }); }, [other]);
  useEffect(() => { setOpen(false); }, [current]);
  if (loading) return <p className="text-muted-foreground">Loading…</p>;
  if (!session) return <GuestDashboard role={role} sections={sections} current={current} />;
  if (error) return <p role="alert">Your account could not load. Please refresh the page.</p>;
  if (!profile) return <div className={`mx-auto max-w-xl ${card}`}><h1 className="text-3xl font-semibold">Set up your profile</h1><p className="mb-8 mt-2 text-muted-foreground">This is how you appear on JOMOVERSE</p><ProfileForm role={role} /></div>;
  if (other) return <p className="text-muted-foreground">Taking you to your dashboard…</p>;
  async function signOut() { await client.cancelQueries({ queryKey: ['member'] }); client.removeQueries({ queryKey: ['member'] }); await supabase.auth.signOut(); await navigate({ to: '/account', replace: true }); }
  const active = sections.find(s => s.id === current) ?? sections[0];
  return <div className="lg:grid lg:grid-cols-[240px_minmax(0,1fr)] lg:items-start lg:gap-8">
    <aside className="mb-6 rounded-md border border-border bg-card lg:sticky lg:top-24 lg:mb-0">
      <div className="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-3 border-b border-border p-4"><PhotoCircle path={profile.photo_path} name={profile.display_name} size={40} /><div className="min-w-0"><p className="truncate font-semibold">{profile.display_name}</p><p className="truncate text-sm text-muted-foreground">{role === 'brand' ? 'Brand dashboard' : 'AI Creator dashboard'}</p></div></div>
      <button type="button" className="grid w-full grid-cols-[minmax(0,1fr)_auto] items-center gap-3 p-4 text-left font-medium lg:hidden" aria-expanded={open} aria-controls="dashboard-menu" onClick={() => setOpen(v => !v)}><span className="truncate">Menu · {active?.label}</span><ChevronDown size={18} aria-hidden className={`transition-transform ${open ? 'rotate-180' : ''}`} /></button>
      <nav id="dashboard-menu" aria-label="Dashboard" className={`${open ? 'block' : 'hidden'} border-t border-border p-2 lg:block lg:border-t-0`}>
        <ul className="space-y-1">{sections.map(s => { const on = s.id === current; return <li key={s.id}><SectionLink role={role} section={s.id} current={on} className={`grid grid-cols-[auto_minmax(0,1fr)] items-center gap-3 rounded-md px-3 py-2.5 text-[15px] transition-colors ${on ? 'bg-secondary text-brand-teal-bright' : 'text-muted-foreground hover:bg-secondary hover:text-foreground'}`}><s.icon size={18} aria-hidden /><span className="truncate">{s.label}</span></SectionLink></li>; })}</ul>
        <Button variant="ghost" className="mt-2 w-full justify-start gap-3 px-3 text-muted-foreground" onClick={signOut}><LogOut size={18} aria-hidden />Sign out</Button>
      </nav>
    </aside>
    <div className="min-w-0">{children(profile)}</div>
  </div>;
}
