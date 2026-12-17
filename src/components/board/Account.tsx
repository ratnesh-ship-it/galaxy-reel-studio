import { useEffect, useState, type FormEvent, type ReactNode } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { supabase } from '@/integrations/supabase/client';
import { lovable } from '@/integrations/lovable';
import { initials, profileSchema } from '@/lib/board';
import { profileKey, uploadImage, useMediaUrls, useSession, type MemberProfile } from '@/hooks/use-member';

export const RETURN_KEY = 'jv-return-path';
export function Field({ label, children, hint }: { label: string; children: ReactNode; hint?: string | undefined }) {
  return <label className="block"><span className="text-sm text-muted-foreground">{label}</span><div className="mt-1.5">{children}</div>{hint && <span className="mt-1.5 block text-sm text-muted-foreground">{hint}</span>}</label>;
}
export function PhotoCircle({ path, name, size = 40 }: { path: string | null; name: string; size?: number }) {
  const url = useMediaUrls([path])[path ?? ''];
  return url
    ? <img src={url} alt="" width={size} height={size} loading="lazy" className="shrink-0 rounded-full object-cover" style={{ width: size, height: size }} />
    : <span aria-hidden className="grid shrink-0 place-items-center rounded-full bg-secondary font-semibold text-brand-teal-bright" style={{ width: size, height: size, fontSize: Math.max(12, size * 0.36) }}>{initials(name)}</span>;
}

/** Sign in, create an account or request a password reset. */
export function SignInPanel({ redirect }: { redirect?: string | undefined }) {
  const [mode, setMode] = useState<'signin' | 'signup' | 'forgot'>('signin');
  const [email, setEmail] = useState(''), [password, setPassword] = useState(''), [busy, setBusy] = useState(false), [message, setMessage] = useState('');
  useEffect(() => { if (redirect) sessionStorage.setItem(RETURN_KEY, redirect); }, [redirect]);
  async function submit(e: FormEvent) {
    e.preventDefault(); setBusy(true); setMessage('');
    try {
      if (mode === 'forgot') {
        const { error } = await supabase.auth.resetPasswordForEmail(email, { redirectTo: `${window.location.origin}/account?reset=1` });
        if (error) throw error; setMessage('If this account exists, a reset link is on its way to your inbox.');
      } else if (mode === 'signup') {
        const { data, error } = await supabase.auth.signUp({ email, password, options: { emailRedirectTo: `${window.location.origin}/account` } });
        if (error) throw error; if (!data.session) setMessage('Check your inbox and confirm your email to finish creating your account.');
      } else {
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) throw error;
      }
    } catch (err) { setMessage(err instanceof Error ? err.message : 'Please try again.'); } finally { setBusy(false); }
  }
  async function google() {
    setBusy(true); setMessage('');
    const result = await lovable.auth.signInWithOAuth('google', { redirect_uri: `${window.location.origin}/account` });
    if ('error' in result && result.error) setMessage('Google sign-in did not complete. Please try again.');
    setBusy(false);
  }
  const title = mode === 'signup' ? 'Create your account' : mode === 'forgot' ? 'Reset your password' : 'Sign in';
  return <div className="mx-auto w-full max-w-md rounded-md border border-border bg-card p-6 md:p-8">
    <h1 className="text-3xl font-semibold">{title}</h1>
    <p className="mt-2 text-muted-foreground">For brands posting projects and AI creators applying or entering contests</p>
    <form className="mt-8 space-y-5" onSubmit={submit}>
      <Field label="Email"><Input type="email" autoComplete="email" required value={email} onChange={e => setEmail(e.target.value)} /></Field>
      {mode !== 'forgot' && <Field label="Password"><Input type="password" autoComplete={mode === 'signup' ? 'new-password' : 'current-password'} minLength={8} required value={password} onChange={e => setPassword(e.target.value)} /></Field>}
      {message && <p role="status" className="text-sm text-brand-teal-bright">{message}</p>}
      <Button className="w-full" disabled={busy}>{busy ? 'Please wait…' : mode === 'signup' ? 'Create account' : mode === 'forgot' ? 'Send reset link' : 'Sign in'}</Button>
    </form>
    {mode !== 'forgot' && <Button type="button" variant="outline" className="mt-3 w-full" disabled={busy} onClick={google}>Continue with Google</Button>}
    <div className="mt-6 flex flex-wrap gap-x-6 gap-y-2 text-sm">
      {mode !== 'signin' && <button type="button" className="text-brand-teal-bright hover:underline" onClick={() => { setMode('signin'); setMessage(''); }}>I already have an account</button>}
      {mode !== 'signup' && <button type="button" className="text-brand-teal-bright hover:underline" onClick={() => { setMode('signup'); setMessage(''); }}>Create an account</button>}
      {mode === 'signin' && <button type="button" className="text-brand-teal-bright hover:underline" onClick={() => { setMode('forgot'); setMessage(''); }}>Forgot password?</button>}
    </div>
  </div>;
}

/** Choose a new password after opening a reset link. */
export function NewPasswordForm({ onDone }: { onDone: () => void }) {
  const [password, setPassword] = useState(''), [confirm, setConfirm] = useState(''), [busy, setBusy] = useState(false), [message, setMessage] = useState('');
  return <form className="mx-auto w-full max-w-md space-y-5 rounded-md border border-border bg-card p-6 md:p-8" onSubmit={async e => {
    e.preventDefault(); if (password !== confirm) { setMessage('Passwords do not match'); return; }
    setBusy(true); const { error } = await supabase.auth.updateUser({ password }); setBusy(false);
    if (error) setMessage(error.message); else onDone();
  }}>
    <h1 className="text-3xl font-semibold">Choose a new password</h1>
    <Field label="New password"><Input type="password" autoComplete="new-password" minLength={8} required value={password} onChange={e => setPassword(e.target.value)} /></Field>
    <Field label="Confirm password"><Input type="password" autoComplete="new-password" minLength={8} required value={confirm} onChange={e => setConfirm(e.target.value)} /></Field>
    {message && <p role="alert" className="text-sm text-brand-teal-bright">{message}</p>}
    <Button className="w-full" disabled={busy}>Save password</Button>
  </form>;
}

/** Create the profile once (account type is fixed afterwards) or edit name, role and photo. */
export function ProfileForm({ profile, onSaved }: { profile?: MemberProfile | null; onSaved?: () => void }) {
  const session = useSession(); const client = useQueryClient();
  const [type, setType] = useState(profile?.account_type ?? ''), [busy, setBusy] = useState(false), [error, setError] = useState('');
  const user = session?.user; if (!user) return null;
  return <form className="space-y-5" onSubmit={async e => {
    e.preventDefault(); if (busy) return;
    const form = new FormData(e.currentTarget); const file = form.get('photo');
    const parsed = profileSchema.safeParse({ account_type: type, display_name: form.get('display_name'), role_title: form.get('role_title') ?? '' });
    if (!parsed.success) { setError(parsed.error.issues[0]?.message ?? 'Check your answers.'); return; }
    setBusy(true); setError('');
    try {
      const photo = file instanceof File && file.size > 0 ? await uploadImage(`posters/${user.id}`, file) : profile?.photo_path ?? null;
      const values = { display_name: parsed.data.display_name, role_title: parsed.data.role_title || null, photo_path: photo };
      const { error: err } = profile
        ? await supabase.from('member_profiles').update(values).eq('user_id', user.id)
        : await supabase.from('member_profiles').insert({ ...values, account_type: parsed.data.account_type, contact_email: user.email ?? '' });
      if (err) throw new Error('Your profile could not save. Please try again.');
      await client.invalidateQueries({ queryKey: profileKey(user.id) });
      await client.invalidateQueries({ queryKey: ['projects'] }); await client.invalidateQueries({ queryKey: ['project'] });
      onSaved?.();
    } catch (err) { setError(err instanceof Error ? err.message : 'Please try again.'); } finally { setBusy(false); }
  }}>
    {!profile && <fieldset><legend className="text-sm text-muted-foreground">I am joining as</legend><div className="mt-2 grid gap-3 sm:grid-cols-2">
      {([['brand', 'A brand', 'Post projects for AI creators'], ['creator', 'An AI creator', 'Apply to projects and enter contests']] as const).map(([value, label, hint]) =>
        <button key={value} type="button" aria-pressed={type === value} onClick={() => setType(value)} className={`rounded-md border p-4 text-left transition-colors ${type === value ? 'border-brand-teal-bright bg-secondary' : 'border-border hover:border-muted-foreground'}`}><span className="block font-semibold">{label}</span><span className="mt-1 block text-sm text-muted-foreground">{hint}</span></button>)}
    </div></fieldset>}
    <Field label="Your name"><Input name="display_name" required maxLength={120} defaultValue={profile?.display_name ?? ''} autoComplete="name" /></Field>
    <Field label="Your role" hint={type === 'creator' ? undefined : 'Shown with your projects instead of a company name, e.g. Marketing Manager'}><Input name="role_title" maxLength={120} defaultValue={profile?.role_title ?? ''} placeholder="e.g. Marketing Manager" /></Field>
    <Field label="Profile photo" hint="JPG, PNG or WebP, up to 5 MB"><Input name="photo" type="file" accept="image/jpeg,image/png,image/webp" /></Field>
    {error && <p role="alert" className="text-sm text-brand-teal-bright">{error}</p>}
    <Button disabled={busy}>{busy ? 'Saving…' : profile ? 'Save profile' : 'Continue'}</Button>
  </form>;
}
