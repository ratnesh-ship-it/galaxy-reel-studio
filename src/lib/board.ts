import { queryOptions } from '@tanstack/react-query';
import { z } from 'zod';
import { supabase } from '@/integrations/supabase/client';
import { budgetRanges } from '@/config/budget';

// Edit these lists to change the choices on the Projects board.
export const projectCategories = ['AI Video', 'AI Film', 'AI Ad', 'Other'] as const;
export const projectSorts = ['newest', 'deadline'] as const;
export const PROJECT_PAGE = 30;
export const MEDIA_BUCKET = 'public-media';
export const DEFAULT_CONTEST_FEE = 20;

// The board never reads a company name: these are the only project fields shown publicly.
export const projectFields = 'id,title,category,description,budget,deadline,duration_format,poster_name,poster_role,poster_photo_path,is_published,admin_hidden,created_at' as const;
export type Project = { id: string; title: string; category: string; description: string; budget: string; deadline: string; duration_format: string; poster_name: string; poster_role: string | null; poster_photo_path: string | null; is_published: boolean; admin_hidden: boolean; created_at: string };
export type Contest = { id: string; title: string; brief: string; prizes: string; registration_fee_usd: number; deadline: string; video_length: string; rules: string; banner_path: string | null; is_published: boolean; created_at: string };
export type ProjectFilters = { q?: string | undefined; category?: string | undefined; budget?: string | undefined; sort?: string | undefined };

export const projectSchema = z.object({
  title: z.string().trim().min(3, 'Give the project a title.').max(140),
  category: z.enum(projectCategories, { message: 'Choose a category.' }),
  description: z.string().trim().min(1, 'Describe the project.').max(5000),
  budget: z.string().refine(v => budgetRanges.includes(v), 'Choose a budget.'),
  deadline: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Choose a deadline.'),
  duration_format: z.string().trim().min(1, 'Add the video duration or format.').max(200),
});
export const proposalSchema = z.object({
  message: z.string().trim().min(1, 'Write a short proposal.').max(3000),
  portfolio_link: z.string().trim().max(500).optional(),
});
export const profileSchema = z.object({
  account_type: z.enum(['brand', 'creator'], { message: 'Choose how you will use JOMOVERSE.' }),
  display_name: z.string().trim().min(1, 'Enter your name.').max(120),
  role_title: z.string().trim().max(120).optional(),
});
export const contestSchema = z.object({
  title: z.string().trim().min(3, 'Add a contest title.').max(160),
  brief: z.string().trim().min(1, 'Add the brief.').max(8000),
  prizes: z.string().trim().min(1, 'Add the prize(s).').max(2000),
  registration_fee_usd: z.coerce.number().min(0, 'The fee cannot be negative.').max(100000),
  deadline: z.string().min(1, 'Choose a deadline.').refine(v => !Number.isNaN(new Date(v).getTime()), 'Choose a deadline.'),
  video_length: z.string().trim().min(1, 'Add the video length.').max(200),
  rules: z.string().trim().min(1, 'Add the rules.').max(8000),
});

/** "2h ago" style label for a posted time. */
export function timeAgo(iso: string, now: number = Date.now()) {
  const s = Math.max(0, Math.floor((now - new Date(iso).getTime()) / 1000));
  if (s < 60) return 'just now';
  if (s < 3600) return `${Math.floor(s / 60)}m ago`;
  if (s < 86400) return `${Math.floor(s / 3600)}h ago`;
  if (s < 86400 * 30) return `${Math.floor(s / 86400)}d ago`;
  if (s < 86400 * 365) return `${Math.floor(s / (86400 * 30))}mo ago`;
  return `${Math.floor(s / (86400 * 365))}y ago`;
}
/** Deadline countdown, e.g. "3d 04h 12m 09s"; "Closed" once the deadline has passed. */
export function countdown(deadlineIso: string, now: number) {
  const ms = new Date(deadlineIso).getTime() - now;
  if (!(ms > 0)) return 'Closed';
  const s = Math.floor(ms / 1000), pad = (n: number) => String(n).padStart(2, '0');
  const d = Math.floor(s / 86400), h = Math.floor((s % 86400) / 3600), m = Math.floor((s % 3600) / 60);
  return d > 0 ? `${d}d ${pad(h)}h ${pad(m)}m ${pad(s % 60)}s` : `${pad(h)}h ${pad(m)}m ${pad(s % 60)}s`;
}
export function feeLabel(fee: number) { return `$${Number.isInteger(Number(fee)) ? Number(fee) : Number(fee).toFixed(2)}`; }
export function shortDate(iso: string) { const d = new Date(iso.length === 10 ? `${iso}T00:00:00Z` : iso); return Number.isNaN(d.getTime()) ? '—' : new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' }).format(d); }
export function initials(name: string) { return name.trim().split(/\s+/).slice(0, 2).map(w => w[0]?.toUpperCase() ?? '').join('') || '?'; }
/** Search text is matched with a database pattern, so strip everything that has a meaning there. */
export function searchTerm(q: string | undefined) { return (q ?? '').replace(/[^\p{L}\p{N}\s-]/gu, ' ').replace(/\s+/g, ' ').trim().slice(0, 80); }
/** Only same-site paths may be used to return someone after sign-in. */
export function safeReturnPath(value: unknown) { return typeof value === 'string' && value.startsWith('/') && !value.startsWith('//') && !value.includes('\\') ? value : undefined; }

// Some hosts can't reach the backend while rendering on the server: show an empty board there and let the browser load it.
async function publicRead<T>(empty: T, read: () => Promise<T>, failure: string): Promise<T> {
  const isServer = typeof window === 'undefined';
  if (isServer && typeof process !== 'undefined' && process.env['VERCEL']) return empty;
  try { return await read(); } catch (err) {
    if (isServer) { console.error(`[JOMOVERSE] ${failure} during server render; the browser will retry.`, err); return empty; }
    throw new Error(failure);
  }
}
export const projectsQuery = (filters: ProjectFilters, limit: number = PROJECT_PAGE) => queryOptions({
  queryKey: ['projects', { q: searchTerm(filters.q), category: filters.category ?? '', budget: filters.budget ?? '', sort: filters.sort === 'deadline' ? 'deadline' : 'newest' }, limit] as const,
  staleTime: 30000,
  queryFn: () => publicRead<{ rows: Project[]; more: boolean }>({ rows: [], more: false }, async () => {
    let query = supabase.from('projects').select(projectFields).eq('is_published', true).eq('admin_hidden', false);
    const q = searchTerm(filters.q);
    if (q) query = query.or(`title.ilike.%${q}%,description.ilike.%${q}%`);
    if (filters.category) query = query.eq('category', filters.category);
    if (filters.budget) query = query.eq('budget', filters.budget);
    query = filters.sort === 'deadline' ? query.order('deadline', { ascending: true }) : query.order('created_at', { ascending: false });
    const { data, error } = await query.order('id').range(0, limit);
    if (error) throw error;
    return { rows: data.slice(0, limit), more: data.length > limit };
  }, 'The projects could not load. Please try again.'),
});
export const projectQuery = (id: string) => queryOptions({
  queryKey: ['project', id] as const, staleTime: 30000,
  queryFn: () => publicRead<Project | null>(null, async () => {
    if (!/^[0-9a-f-]{36}$/i.test(id)) return null;
    const { data, error } = await supabase.from('projects').select(projectFields).eq('id', id).maybeSingle();
    if (error) throw error;
    return data;
  }, 'This project could not load. Please try again.'),
});
export const contestsQuery = queryOptions({
  queryKey: ['contests'] as const, staleTime: 30000,
  queryFn: () => publicRead<Contest[]>([], async () => {
    const { data, error } = await supabase.from('contests').select('*').eq('is_published', true).order('deadline').order('id').limit(200);
    if (error) throw error;
    return data;
  }, 'The contests could not load. Please try again.'),
});
