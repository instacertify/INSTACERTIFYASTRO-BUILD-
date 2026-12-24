import type { Site } from './types';
import { heroHue } from './heroHue';

const HEX = /^#[0-9a-fA-F]{6}$/;
const SAFE_URL = /^(https?:\/\/|\/)[^"'\\\s)]+$/i;

/** CSS variables for the site-wide hero watermark. Empty when no image is saved. */
export function heroWatermarkStyle(site: Site): string {
  const image = site.heroWatermark?.trim();
  if (!image || !SAFE_URL.test(image)) return '';
  const hueHex = site.heroWatermarkHue && HEX.test(site.heroWatermarkHue) ? site.heroWatermarkHue : '#075477';
  const hue = heroHue(hueHex) ?? 200;
  return `:root{--hero-watermark-image:url("${image}");--hero-watermark-hue:${hueHex};--hero-watermark-shift:${hue - 40}deg}`;
}

export function hasHeroWatermark(site: Site): boolean {
  return Boolean(heroWatermarkStyle(site));
}
