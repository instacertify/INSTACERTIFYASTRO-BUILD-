import type { Site } from './types';
import { heroHue } from './heroHue';

const HEX = /^#[0-9a-fA-F]{6}$/;
const SAFE_URL = /^(https?:\/\/|\/)[^"'\\\s)]+$/i;
const VIDEO = /\.(mp4|webm)(?:[?#]|$)/i;

/** Default light blue wash behind every hero. */
export const DEFAULT_HERO_COLOR = '#d7ebf4';
const DEFAULT_WATERMARK_HUE = '#075477';

export function heroColor(site: Site): string {
  return site.heroColor && HEX.test(site.heroColor) ? site.heroColor : DEFAULT_HERO_COLOR;
}

export function heroWatermarkMedia(site: Site): { url: string; video: boolean } | null {
  const url = site.heroWatermark?.trim();
  if (!url || !SAFE_URL.test(url)) return null;
  return { url, video: VIDEO.test(url) };
}

/** CSS variables for the hero colour and optional watermark tint. */
export function heroChromeStyle(site: Site): string {
  const color = heroColor(site);
  const media = heroWatermarkMedia(site);
  const hueHex = site.heroWatermarkHue && HEX.test(site.heroWatermarkHue) ? site.heroWatermarkHue : DEFAULT_WATERMARK_HUE;
  const hue = heroHue(hueHex) ?? 200;
  const watermark = media
    ? `--hero-watermark-hue:${hueHex};--hero-watermark-shift:${hue - 40}deg;`
    : '';
  return `:root{--hero-color:${color};${watermark}}`;
}

export function hasHeroWatermark(site: Site): boolean {
  return Boolean(heroWatermarkMedia(site));
}
