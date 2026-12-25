import { describe, expect, it } from 'vitest';
import { acceptsProposals, brandContestSchema, contestFields, canMessage, matchingCategories, parseTags, skillsFirst, contestSchema, countdown, DEFAULT_CONTEST_FEE, feeLabel, projectCategories, projectFields, projectSchema, safeReturnPath, searchTerm, timeAgo } from '@/lib/board';

const now = Date.parse('2026-12-17T12:00:00Z');
describe('project board', () => {
  it('labels posted time like "2h ago"', () => {
    expect(timeAgo('2026-12-17T10:00:00Z', now)).toBe('2h ago');
    expect(timeAgo('2026-12-17T11:59:40Z', now)).toBe('just now');
    expect(timeAgo('2026-12-17T11:15:00Z', now)).toBe('45m ago');
    expect(timeAgo('2026-12-14T12:00:00Z', now)).toBe('3d ago');
  });
  it('offers the four requested categories', () => { expect([...projectCategories]).toEqual(['AI Video', 'AI Film', 'AI Ad', 'Other']); });
  it('never reads a company name or logo for the public board', () => { expect(projectFields).not.toMatch(/company|brand|logo|owner|email/); });
  it('requires every Post a Project field', () => {
    const ok = { title: 'Launch film', category: 'AI Film', description: 'A 30s spot', budget: '₹1 – ₹5 lakh', deadline: '2027-01-20', duration_format: '30s, 16:9' };
    expect(projectSchema.safeParse(ok).success).toBe(true);
    for (const key of Object.keys(ok)) expect(projectSchema.safeParse({ ...ok, [key]: '' }).success).toBe(false);
    expect(projectSchema.safeParse({ ...ok, category: 'Podcast' }).success).toBe(false);
  });
  it('keeps search text free of pattern characters', () => { expect(searchTerm('  ai%,film)(  ')).toBe('ai film'); });
  it('only returns people to pages on this site after sign-in', () => {
    expect(safeReturnPath('/projects?p=1')).toBe('/projects?p=1');
    expect(safeReturnPath('//evil.example')).toBeUndefined();
    expect(safeReturnPath('https://evil.example')).toBeUndefined();
  });
});
describe('contests', () => {
  it('keeps owner identity out of public contest reads', () => { expect(contestFields).not.toMatch(/owner|company|email|contact/); });
  it('requires city, venue and a start date for events, with registration closing before they start', () => {
    const event = { kind: 'event', title: 'Creator meetup', brief: 'Filmmaking workshop', prizes: 'Workshop access', registration_fee_usd: 20, deadline: '2027-01-20T12:00', video_length: '2 hours', rules: 'Bring your own work', city: 'Delhi', venue: 'Venue supplied by owner', starts_at: '2027-01-21T12:00' };
    expect(brandContestSchema.safeParse(event).success).toBe(true);
    for (const field of ['city', 'venue', 'starts_at']) expect(brandContestSchema.safeParse({ ...event, [field]: '' }).success).toBe(false);
    expect(brandContestSchema.safeParse({ ...event, starts_at: '2027-01-19T12:00' }).success).toBe(false);
    expect(brandContestSchema.safeParse({ ...event, kind: 'contest', city: '', venue: '', starts_at: '' }).success).toBe(true);
  });
  it('defaults the registration fee to $20', () => { expect(DEFAULT_CONTEST_FEE).toBe(20); expect(feeLabel(DEFAULT_CONTEST_FEE)).toBe('$20'); expect(feeLabel(12.5)).toBe('$12.50'); });
  it('counts down to the deadline and closes after it', () => {
    expect(countdown('2026-12-20T16:12:09Z', now)).toBe('3d 04h 12m 09s');
    expect(countdown('2026-12-17T13:00:05Z', now)).toBe('01h 00m 05s');
    expect(countdown('2026-12-17T11:00:00Z', now)).toBe('Closed');
  });
  it('rejects a negative fee and a missing deadline', () => {
    const ok = { title: 'One-minute AI film', brief: 'Theme: orbit', prizes: '$1000 + Dubai trip', registration_fee_usd: 20, deadline: '2027-02-01T18:00', video_length: '60 seconds', rules: 'Original work only' };
    expect(contestSchema.safeParse(ok).success).toBe(true);
    expect(contestSchema.safeParse({ ...ok, registration_fee_usd: -1 }).success).toBe(false);
    expect(contestSchema.safeParse({ ...ok, deadline: '' }).success).toBe(false);
  });
});
describe('dashboards', () => {
  it('shows a creator projects in their chosen categories first', () => {
    const list = [{ id: 1, category: 'AI Ad' }, { id: 2, category: 'AI Film' }, { id: 3, category: 'Other' }, { id: 4, category: 'AI Film' }];
    expect(skillsFirst(list, ['AI Film']).map(p => p.id)).toEqual([2, 4, 1, 3]);
    expect([...matchingCategories(['AI Video', 'Music Videos', 'Animation'])].sort()).toEqual(['AI Video', 'Other']);
  });
  it('takes proposals only while a project is open and visible', () => {
    const open = { status: 'Open', is_published: true, admin_hidden: false };
    expect(acceptsProposals(open)).toBe(true);
    expect(acceptsProposals({ ...open, status: 'In Progress' })).toBe(false);
    expect(acceptsProposals({ ...open, status: 'Closed' })).toBe(false);
    expect(acceptsProposals({ ...open, admin_hidden: true })).toBe(false);
  });
  it('opens messages only after a proposal is shortlisted or accepted', () => {
    expect(['Pending', 'Shortlisted', 'Accepted', 'Rejected'].map(canMessage)).toEqual([false, true, true, false]);
  });
  it('cleans portfolio tags', () => { expect(parseTags(' #sci-fi, Product ,, product, 30s ')).toEqual(['sci-fi', 'Product', '30s']); });
});
