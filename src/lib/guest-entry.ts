export type ExploreRole = 'brand' | 'creator';
export const EXPLORE_ROLE_KEY = 'jv-explore-role';
/** A browsing preference only; never use this value to authorize private data. */
export function exploreRole(value: unknown): ExploreRole | null { return value === 'brand' || value === 'creator' ? value : null; }
export function guestSectionIsPublic(role: ExploreRole, section: string) { return section === 'overview' || section === 'settings' || section === 'contests' || (role === 'creator' && section === 'browse'); }