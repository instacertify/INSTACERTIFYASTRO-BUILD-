import type { LandingPageRecord } from './types';
import { lm79DefaultContent } from './lm79Landing';

export function lm79Fallback(path = 'lp/lm79-testing'): LandingPageRecord {
  return {
    path,
    url: `/${path}`,
    updatedAt: null,
    servicePath: 'services/testing/lm79',
    content: structuredClone(lm79DefaultContent),
    seo: {
      title: 'LM-79 Lighting Testing – LED Lamps & Luminaires | Instacertify',
      description: 'Arrange LM-79 photometric testing for LED lamps and luminaires, together with lighting safety, IP, IK, CISPR and environmental tests.',
      keyword: 'LM-79 lighting testing',
      robots: 'noindex,follow',
    },
  } as LandingPageRecord;
}
