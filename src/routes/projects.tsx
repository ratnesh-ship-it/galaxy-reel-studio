import { createFileRoute, Link } from '@tanstack/react-router';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { useEffect, useState } from 'react';
import { Search } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Container, Label } from '@/components/site/ui';
import { ProjectCardBody, ProjectDetail } from '@/components/board/ProjectBoard';
import { budgetRanges } from '@/config/budget';
import { PROJECT_PAGE, projectCategories, projectQuery, projectsQuery } from '@/lib/board';

type BoardSearch = { p?: string; q?: string; category?: string; budget?: string; sort?: string };
const keys = ['p', 'q', 'category', 'budget', 'sort'] as const;
function withSearch(prev: BoardSearch, key: keyof BoardSearch, value: string): BoardSearch { const next = { ...prev }; if (value) next[key] = value; else delete next[key]; return next; }
const title = 'AI Video, Film & Ad Projects — JOMOVERSE', description = 'Browse open project requests for AI videos, AI films and AI ads, and submit a proposal as an AI creator.';

export const Route = createFileRoute('/projects')({
  validateSearch: (s: Record<string, unknown>): BoardSearch => { const out: BoardSearch = {}; for (const key of keys) { const value = s[key]; if (typeof value === 'string' && value) out[key] = value.slice(0, 120); } return out; },
  loaderDeps: ({ search }) => ({ p: search.p, q: search.q, category: search.category, budget: search.budget, sort: search.sort }),
  loader: async ({ context, deps }) => { const [list, single] = await Promise.all([context.queryClient.ensureQueryData(projectsQuery(deps)), deps.p ? context.queryClient.ensureQueryData(projectQuery(deps.p)) : null]); return { list, single }; },
  head: () => ({ meta: [{ title }, { name: 'description', content: description }, { property: 'og:title', content: title }, { property: 'og:description', content: description }, { property: 'og:type', content: 'website' }, { name: 'twitter:card', content: 'summary' }] }),
  errorComponent: ({ reset }) => <Container className="py-24"><p role="alert">The projects could not load.</p><Button className="mt-6" onClick={reset}>Try again</Button></Container>,
  notFoundComponent: () => <Container className="py-24"><p>This project is no longer available.</p></Container>,
  component: ProjectsPage,
});

function FilterSelect({ label, value, options, all, onChange }: { label: string; value: string; options: readonly string[]; all: string; onChange: (v: string) => void }) {
  return <Select value={value || 'all'} onValueChange={v => onChange(v === 'all' ? '' : v)}><SelectTrigger aria-label={label}><SelectValue /></SelectTrigger><SelectContent><SelectItem value="all">{all}</SelectItem>{options.map(o => <SelectItem key={o} value={o}>{o}</SelectItem>)}</SelectContent></Select>;
}
function ProjectsPage() {
  const search = Route.useSearch(); const navigate = Route.useNavigate();
  const [limit, setLimit] = useState(PROJECT_PAGE), [text, setText] = useState(search.q ?? '');
  const loaded = Route.useLoaderData();
  // The first page comes with the page itself; it is re-checked in the browser so it is never stale.
  const list = useQuery({ ...projectsQuery(search, limit), placeholderData: keepPreviousData, ...(limit === PROJECT_PAGE ? { initialData: loaded.list, initialDataUpdatedAt: 0 } : {}) });
  const rows = list.data?.rows ?? [];
  const selectedId = search.p ?? rows[0]?.id;
  const inList = rows.find(r => r.id === selectedId);
  const single = useQuery({ ...projectQuery(selectedId ?? ''), enabled: !!selectedId && !inList, ...(loaded.single && loaded.single.id === selectedId ? { initialData: loaded.single, initialDataUpdatedAt: 0 } : {}) });
  const selected = inList ?? single.data ?? null;
  const set = (key: keyof BoardSearch, value: string) => { setLimit(PROJECT_PAGE); void navigate({ to: '.', search: prev => withSearch(withSearch(prev, key, value), 'p', ''), replace: true, resetScroll: false }); };
  // Search as the visitor types, without a request for every keystroke.
  useEffect(() => { if (text === (search.q ?? '')) return; const timer = setTimeout(() => set('q', text.trim()), 350); return () => clearTimeout(timer); }, [text]);
  // On phones the details are their own page, so start it from the top.
  useEffect(() => { if (search.p && window.matchMedia('(max-width: 1023px)').matches) window.scrollTo({ top: 0, behavior: 'instant' }); }, [search.p]);
  return <Container className="py-12 md:py-16">
    <div className={search.p ? 'hidden lg:block' : ''}>
      <Label>— Projects</Label>
      <h1 className="type-section mt-6">Open Projects</h1>
      <p className="mt-4 max-w-[60ch] text-[18px] text-muted-foreground">Requests for AI videos, AI films and AI ads, posted by the people commissioning them</p>
      <div className="mt-8 grid gap-3 border-y border-border py-5 sm:grid-cols-2 lg:grid-cols-[minmax(0,1fr)_200px_220px_200px]">
        <label className="relative block"><span className="sr-only">Search projects</span><Search size={16} aria-hidden className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" /><Input className="pl-9" type="search" placeholder="Search projects" value={text} onChange={e => setText(e.target.value)} /></label>
        <FilterSelect label="Category" all="All categories" value={search.category ?? ''} options={projectCategories} onChange={v => set('category', v)} />
        <FilterSelect label="Budget range" all="Any budget" value={search.budget ?? ''} options={budgetRanges} onChange={v => set('budget', v)} />
        <Select value={search.sort === 'deadline' ? 'deadline' : 'newest'} onValueChange={v => set('sort', v === 'deadline' ? 'deadline' : '')}><SelectTrigger aria-label="Sort"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="newest">Newest first</SelectItem><SelectItem value="deadline">Deadline soonest</SelectItem></SelectContent></Select>
      </div>
    </div>
    {list.isError ? <p role="alert" className="py-12">The projects could not load. Please refresh the page.</p> : list.isPending ? <p className="py-12 text-muted-foreground">Loading projects…</p>
      : !rows.length && !search.p ? <div className="py-16"><p className="text-xl">{search.q || search.category || search.budget ? 'No projects match your search' : 'No projects have been posted yet'}</p><Button asChild className="mt-6"><Link to="/dashboard">Post a Project</Link></Button></div>
      : <div className="mt-8 lg:grid lg:grid-cols-[minmax(0,420px)_minmax(0,1fr)] lg:items-start lg:gap-6">
        <div data-lenis-prevent className={`${search.p ? 'hidden lg:block' : ''} lg:sticky lg:top-24 lg:max-h-[calc(100dvh-7.5rem)] lg:overflow-y-auto lg:pr-2`}>
          <ul className="space-y-3" aria-label="Projects">
            {rows.map(project => <li key={project.id}><Link from={Route.fullPath} to="." search={prev => withSearch(prev, 'p', project.id)} resetScroll={false} aria-current={project.id === selectedId ? 'true' : undefined} className="block rounded-md focus-visible:outline-2 focus-visible:outline-brand-teal-bright"><ProjectCardBody project={project} active={project.id === selectedId} /></Link></li>)}
          </ul>
          {list.data?.more && <Button variant="outline" className="mt-4 w-full" disabled={list.isFetching} onClick={() => setLimit(n => n + PROJECT_PAGE)}>{list.isFetching ? 'Loading…' : 'Load more'}</Button>}
        </div>
        <div className={`${search.p ? '' : 'hidden lg:block'} min-w-0`}>
          {search.p && <Link from={Route.fullPath} to="." search={prev => withSearch(prev, 'p', '')} className="mb-6 inline-block text-brand-teal-bright lg:hidden">← All Projects</Link>}
          {selected ? <ProjectDetail key={selected.id} project={selected} /> : single.isFetching ? <p className="text-muted-foreground">Loading project…</p> : <p className="rounded-md border border-border bg-card p-8">This project is no longer available.</p>}
        </div>
      </div>}
  </Container>;
}
