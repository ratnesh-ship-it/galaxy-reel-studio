import { useSyncExternalStore } from 'react';
import { useQuery } from '@tanstack/react-query';
import type { Session } from '@supabase/supabase-js';
import { supabase } from '@/integrations/supabase/client';
import { MEDIA_BUCKET, PORTFOLIO_BUCKET } from '@/lib/board';

// One shared sign-in subscription for the public site. undefined = still checking, null = signed out.
let current: Session | null | undefined;
let started = false;
const listeners = new Set<() => void>();
function set(next: Session | null) { if (current === next || (current?.access_token === next?.access_token && current !== undefined)) return; current = next; listeners.forEach(fn => fn()); }
function subscribe(fn: () => void) {
  listeners.add(fn);
  if (!started) { started = true; void supabase.auth.getSession().then(({ data }) => set(data.session)); supabase.auth.onAuthStateChange((_event, session) => set(session)); }
  return () => { listeners.delete(fn); };
}
export function useSession() { return useSyncExternalStore(subscribe, () => current, () => undefined); }

export type MemberProfile = { user_id: string; account_type: string; display_name: string; role_title: string | null; photo_path: string | null; contact_email: string; skills: string[] };
export const profileKey = (userId: string | undefined) => ['member', userId ?? 'none', 'profile'] as const;
/** The signed-in person's own profile; null when they have not completed it yet. */
export function useProfile() {
  const session = useSession(); const userId = session?.user.id;
  const query = useQuery({ queryKey: profileKey(userId), enabled: !!userId, queryFn: async (): Promise<MemberProfile | null> => {
    const { data, error } = await supabase.from('member_profiles').select('user_id,account_type,display_name,role_title,photo_path,contact_email,skills').eq('user_id', userId ?? '').maybeSingle();
    if (error) throw error; return data;
  } });
  return { session, profile: query.data, loading: session === undefined || (!!userId && query.isPending), error: query.error };
}
/** Short-lived viewing links for uploaded images (profile photos and contest banners). */
export function useMediaUrls(paths: (string | null | undefined)[], bucket: string = MEDIA_BUCKET) {
  const list = [...new Set(paths.filter((p): p is string => !!p))].sort();
  const { data } = useQuery({ queryKey: ['media', bucket, list], enabled: list.length > 0, staleTime: 45 * 60 * 1000, queryFn: async () => {
    const { data, error } = await supabase.storage.from(bucket).createSignedUrls(list, 3600);
    if (error) throw error;
    const urls: Record<string, string> = {}; for (const d of data) if (d.path && d.signedUrl) urls[d.path] = d.signedUrl; return urls;
  } });
  return data ?? {};
}
export async function uploadImage(folder: string, file: File) {
  if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) throw new Error('Upload a JPG, PNG or WebP image.');
  if (file.size > 5 * 1024 * 1024) throw new Error('The image must be 5 MB or smaller.');
  const ext = file.type === 'image/png' ? 'png' : file.type === 'image/webp' ? 'webp' : 'jpg';
  const path = `${folder}/${crypto.randomUUID()}.${ext}`;
  const { error } = await supabase.storage.from(MEDIA_BUCKET).upload(path, file, { contentType: file.type });
  if (error) throw new Error('The image could not upload. Please try again.');
  return path;
}
const portfolioTypes: Record<string, string> = { 'video/mp4': 'mp4', 'video/webm': 'webm', 'video/quicktime': 'mov', 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp' };
/** Upload a creator's own video or image for their portfolio. */
export async function uploadPortfolioFile(userId: string, file: File) {
  const ext = portfolioTypes[file.type];
  if (!ext) throw new Error('Upload an MP4, WebM or MOV video, or a JPG, PNG or WebP image.');
  if (file.size > 50 * 1024 * 1024) throw new Error('The file must be 50 MB or smaller. For longer work, add a link instead.');
  const path = `${userId}/${crypto.randomUUID()}.${ext}`;
  const { error } = await supabase.storage.from(PORTFOLIO_BUCKET).upload(path, file, { contentType: file.type });
  if (error) throw new Error('The file could not upload. Please try again.');
  return path;
}
export const isVideoPath = (path: string) => /\.(mp4|webm|mov)$/i.test(path);
