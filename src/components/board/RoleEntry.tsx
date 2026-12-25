import { useEffect, useState, type ReactNode } from 'react';
import { useNavigate } from '@tanstack/react-router';
import { Briefcase, Sparkles } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog';
import { useSession } from '@/hooks/use-member';
import { EXPLORE_ROLE_KEY, exploreRole, type ExploreRole } from '@/lib/guest-entry';

function RoleDialog({ open, onOpenChange, initialRole }: { open: boolean; onOpenChange: (open: boolean) => void; initialRole?: ExploreRole }) {
  const navigate = useNavigate();
  const [role, setRole] = useState<ExploreRole | null>(initialRole ?? null);
  useEffect(() => { if (open) setRole(initialRole ?? null); }, [open, initialRole]);
  function choose(next: ExploreRole) {
    try { localStorage.setItem(EXPLORE_ROLE_KEY, next); } catch { /* Browsing still works when storage is unavailable. */ }
    onOpenChange(false);
    void navigate({ to: next === 'brand' ? '/dashboard/brand' : '/dashboard/creator' });
  }
  return <Dialog open={open} onOpenChange={onOpenChange}><DialogContent overlayClassName="bg-background/80 backdrop-blur-md" className="w-[calc(100%_-_2rem)] max-w-2xl rounded-md bg-card p-6 md:p-10">
    <DialogTitle className="pr-10 text-2xl leading-tight md:text-3xl">Are you joining as a Brand or a Creator?</DialogTitle>
    <DialogDescription>Explore without an account. Secure access is needed only when you post, apply, register or message.</DialogDescription>
    <div className="mt-3 grid gap-4 sm:grid-cols-2">
      {([{ id: 'brand', title: "I'm a Brand", text: 'Find AI creators and explore projects, events and contests.', icon: Briefcase }, { id: 'creator', title: "I'm a Creator", text: 'Discover projects and contests, and explore your creator dashboard.', icon: Sparkles }] as const).map(item => <button key={item.id} type="button" aria-pressed={role === item.id} onClick={() => setRole(item.id)} className={`rounded-md border p-6 text-left transition-colors ${role === item.id ? 'border-brand-teal-bright bg-secondary' : 'border-border hover:border-brand-teal-bright'}`}><item.icon className="mb-6 text-brand-teal-bright" size={28} /><span className="block text-xl font-semibold">{item.title}</span><span className="mt-3 block text-sm leading-relaxed text-muted-foreground">{item.text}</span></button>)}
    </div>
    <Button className="mt-3" disabled={!role} onClick={() => { if (role) choose(role); }}>Continue exploring</Button>
  </DialogContent></Dialog>;
}
export function FirstVisitEntry() {
  const session = useSession(); const [open, setOpen] = useState(false);
  useEffect(() => { if (session !== null) return; try { setOpen(!exploreRole(localStorage.getItem(EXPLORE_ROLE_KEY))); } catch { setOpen(true); } }, [session]);
  return <RoleDialog open={open} onOpenChange={setOpen} />;
}
export function RoleEntryButton({ role, children, className = '', variant = 'primary' }: { role?: ExploreRole; children: ReactNode; className?: string; variant?: 'primary' | 'outline' }) {
  const [open, setOpen] = useState(false);
  return <><Button variant={variant === 'outline' ? 'outline' : 'default'} className={className} onClick={() => setOpen(true)}>{children}</Button><RoleDialog open={open} onOpenChange={setOpen} {...(role ? { initialRole: role } : {})} /></>;
}