/** Hero banner hue from the admin colour picker. Empty keeps the current blue-to-peach wash. */
export function heroHue(value: unknown): number | null {
  if (typeof value !== 'string') return null;
  const hex = value.trim().replace(/^#/, '');
  if (!/^[0-9a-f]{6}$/i.test(hex)) return null;
  const r = parseInt(hex.slice(0, 2), 16) / 255;
  const g = parseInt(hex.slice(2, 4), 16) / 255;
  const b = parseInt(hex.slice(4, 6), 16) / 255;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const delta = max - min;
  if (delta === 0) return 0;
  let hue = 0;
  if (max === r) hue = ((g - b) / delta) % 6;
  else if (max === g) hue = (b - r) / delta + 2;
  else hue = (r - g) / delta + 4;
  return Math.round((hue * 60 + 360) % 360);
}

/** Light wash over a backdrop photo, tinted to the chosen hue. */
export function heroWash(hue: number | null): string {
  if (hue == null) {
    return 'linear-gradient(165deg,rgb(215 235 244 / 0.92) 0%,rgb(244 248 251 / 0.90) 48%,rgb(255 230 210 / 0.92) 100%)';
  }
  const warm = (hue + 28) % 360;
  return `linear-gradient(165deg,hsl(${hue} 48% 90% / 0.92) 0%,hsl(${hue} 28% 97% / 0.90) 48%,hsl(${warm} 55% 91% / 0.92) 100%)`;
}

/** Page fill behind the default illustrated backdrop. */
export function heroFill(hue: number | null): string {
  if (hue == null) {
    return 'linear-gradient(165deg,#d7ebf4 0%,#f4f8fb 48%,#ffe6d2 100%)';
  }
  const warm = (hue + 28) % 360;
  return `linear-gradient(165deg,hsl(${hue} 48% 90%) 0%,hsl(${hue} 28% 97%) 48%,hsl(${warm} 55% 91%) 100%)`;
}

/** Default illustration is drawn in brand blue, about 200°. */
export const heroHueShift = (hue: number | null) => (hue == null ? undefined : `hue-rotate(${hue - 200}deg)`);
