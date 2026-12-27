import type { LandingPageRecord } from './types';

export const emcLandingPaths = ['emi-emc-testingi', 'emi-emc-testing', 'lp/emi-emc-testing', 'lp/emi-emc-testingi'];

/** A copied page keeps the design of the page it was copied from, independently of its new URL. */
export function landingSourcePath(page: LandingPageRecord | null | undefined, fallback = ''): string {
  const source = page?.content?.experience?.duplicate?.source_path;
  return typeof source === 'string' && source.trim() ? source.replace(/^\/+|\/+$/g, '') : (page?.path || fallback);
}
