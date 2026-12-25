import { describe, expect, it } from 'vitest';
import { exploreRole, guestSectionIsPublic } from '@/lib/guest-entry';
describe('guest exploration', () => {
  it('remembers only a valid brand or creator browsing choice', () => {
    expect(exploreRole('brand')).toBe('brand'); expect(exploreRole('creator')).toBe('creator');
    expect(exploreRole('admin')).toBeNull(); expect(exploreRole(null)).toBeNull();
  });
  it('lets creators browse projects and contests without an account', () => {
    expect(guestSectionIsPublic('creator', 'browse')).toBe(true); expect(guestSectionIsPublic('creator', 'contests')).toBe(true);
  });
  it('requires secure access for posting, publishing, applying and messages', () => {
    for (const section of ['post', 'publish', 'projects', 'proposals', 'messages']) expect(guestSectionIsPublic('brand', section)).toBe(false);
    for (const section of ['applications', 'portfolio', 'messages']) expect(guestSectionIsPublic('creator', section)).toBe(false);
  });
});