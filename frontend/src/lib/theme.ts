import type { Site } from './types';

const TOKEN = /^--color-[a-z0-9-]+$/;
const HEX = /^#[0-9a-fA-F]{6}$/;

/** Inline CSS that applies admin colours. Invalid keys or values are dropped. */
export function themeStyle(site: Site): string {
  const tokens = site.colors?.tokens;
  if (!tokens) return '';
  const rules = Object.entries(tokens)
    .filter(([key, value]) => TOKEN.test(key) && typeof value === 'string' && HEX.test(value))
    .map(([key, value]) => `${key}:${value}`);
  return rules.length ? `:root{${rules.join(';')}}` : '';
}

export function themeColor(site: Site): string {
  const brand = site.colors?.brand;
  return brand && HEX.test(brand) ? brand : '#225175';
}
