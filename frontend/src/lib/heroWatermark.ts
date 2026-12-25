import type { Site } from './types';
import { heroHue } from './heroHue';

const HEX = /^#[0-9a-fA-F]{6}$/;
const SAFE_URL = /^(https?:\/\/|\/)[^"'\\\s)]+$/i;
const VIDEO = /\.(mp4|webm)(?:[?#]|$)/i;

/** Default light blue wash behind page heroes other than the homepage. */
export const DEFAULT_HERO_COLOR = '#e6f4f9';
const DEFAULT_WATERMARK_HUE = '#075477';

export function heroColor(site: Site): string {
  return site.heroColor && HEX.test(site.heroColor) ? site.heroColor : DEFAULT_HERO_COLOR;
}

export function heroWatermarkMedia(site: Site, fallbackUrl?: string | null): { url: string; video: boolean } | null {
  if (site.heroWatermarkVisible === false) return null;
  const uploaded = site.heroWatermark?.trim();
  const url = uploaded && SAFE_URL.test(uploaded) ? uploaded : fallbackUrl?.trim();
  if (!url || !SAFE_URL.test(url)) return null;
  return { url, video: VIDEO.test(url) };
}

/** CSS variables for the hero colour and optional watermark tint. */
export function heroChromeStyle(site: Site, fallbackUrl?: string | null): string {
  const color = heroColor(site);
  const media = heroWatermarkMedia(site, fallbackUrl);
  const hueHex = site.heroWatermarkHue && HEX.test(site.heroWatermarkHue) ? site.heroWatermarkHue : DEFAULT_WATERMARK_HUE;
  const hue = heroHue(hueHex) ?? 200;
  const watermark = media
    ? `--hero-watermark-hue:${hueHex};--hero-watermark-shift:${hue - 40}deg;`
    : '';
  return `:root{--hero-color:${color};${watermark}}`;
}

export function hasHeroWatermark(site: Site, fallbackUrl?: string | null): boolean {
  return Boolean(heroWatermarkMedia(site, fallbackUrl));
}
