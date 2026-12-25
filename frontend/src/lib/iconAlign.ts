/** "Icon position" from the admin: where a section's icons, and the text with them, sit in each card. */
export type IconAlign = 'left' | 'center' | 'right';
export type IconSize = 'small' | 'medium' | 'large' | 'full';

export const iconSize = (value: unknown, fallback: IconSize = 'medium'): IconSize =>
  value === 'small' || value === 'medium' || value === 'large' || value === 'full' ? value : fallback;

/** Box, glyph and fetch height for option-card icons and marks. Medium matches the original cards. */
export const optionIconClass: Record<IconSize, { box: string; glyph: string; mark: string; px: number }> = {
  small: { box: 'size-10', glyph: 'size-6', mark: 'size-12 sm:size-14', px: 28 },
  medium: { box: 'size-14', glyph: 'size-8', mark: 'size-16 sm:size-20', px: 32 },
  large: { box: 'size-16', glyph: 'size-10', mark: 'size-20 sm:size-24', px: 40 },
  full: { box: 'size-20', glyph: 'size-12', mark: 'size-24 sm:size-28', px: 56 },
};

export const iconAlign = (value: unknown, fallback: IconAlign = 'left'): IconAlign =>
  value === 'left' || value === 'center' || value === 'right' ? value : fallback;

export const textClass: Record<IconAlign, string> = {
  left: 'text-left',
  center: 'text-center',
  right: 'text-right',
};

/** One child of a stretched flex column, e.g. a "View details" link. */
export const selfClass: Record<IconAlign, string> = {
  left: 'self-start',
  center: 'self-center',
  right: 'self-end',
};

/** A flex column (icon above the text). */
export const stackClass: Record<IconAlign, string> = {
  left: 'items-start text-left',
  center: 'items-center text-center',
  right: 'items-end text-right',
};

/** An icon box in normal flow above the text. */
export const boxClass: Record<IconAlign, string> = {
  left: 'mr-auto',
  center: 'mx-auto',
  right: 'ml-auto',
};

/** Icon beside the text: before it, above it (centred), or after it. */
export const rowClass: Record<IconAlign, string> = {
  left: 'flex-row text-left',
  center: 'flex-col items-center text-center',
  right: 'flex-row-reverse text-right',
};
