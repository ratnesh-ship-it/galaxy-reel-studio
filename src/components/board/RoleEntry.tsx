import { useState, type ReactNode } from 'react';
import { useNavigate } from '@tanstack/react-router';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog';
import type { ExploreRole } from '@/lib/guest-entry';

function RoleDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (open: boolean) => void }) {
  const navigate = useNavigate();
  function choose(next: ExploreRole) {
    onOpenChange(false);
    void navigate({ to: next === 'brand' ? '/dashboard/brand' : '/dashboard/creator' });
  }
  return <Dialog open={open} onOpenChange={onOpenChange}><DialogContent overlayClassName="bg-background/80 backdrop-blur-md" className="w-[calc(100%_-_2rem)] max-w-md rounded-md bg-card p-6 md:p-8">
    <DialogTitle className="pr-10 text-xl leading-tight">Are you joining as a Brand or a Creator?</DialogTitle>
    <DialogDescription className="sr-only">Choose which existing dashboard to open.</DialogDescription>
    <div className="mt-4 grid gap-3 sm:grid-cols-2">
      <Button onClick={() => choose('brand')}>I'm a Brand</Button>
      <Button onClick={() => choose('creator')}>I'm a Creator</Button>
    </div>
  </DialogContent></Dialog>;
}
export function DashboardRoleEntry() {
  const [open, setOpen] = useState(true);
  return <><RoleDialog open={open} onOpenChange={setOpen} />{!open && <Button onClick={() => setOpen(true)}>Choose Brand or Creator</Button>}</>;
}
export function RoleEntryButton({ children, className = '', variant = 'primary' }: { role?: ExploreRole; children: ReactNode; className?: string; variant?: 'primary' | 'outline' }) {
  const [open, setOpen] = useState(false);
  return <><Button variant={variant === 'outline' ? 'outline' : 'default'} className={className} onClick={() => setOpen(true)}>{children}</Button><RoleDialog open={open} onOpenChange={setOpen} /></>;
}