/** Photo position, crop and size from the landing-page admin. Empty values fall back to the page defaults. */
export type PhotoAlign = 'left' | 'center' | 'right';
export type PhotoSize = 'small' | 'medium' | 'large' | 'full';
export type PhotoFocus = 'center' | 'top' | 'bottom' | 'left' | 'right';

export interface PhotoPageDefaults {
  align?: string | null;
  size?: string | null;
  focus?: string | null;
}

export interface PhotoOwn {
  image_align?: string | null;
  image_side?: string | null;
  image_size?: string | null;
  image_focus?: string | null;
}

const ALIGNS: PhotoAlign[] = ['left', 'center', 'right'];
const SIZES: PhotoSize[] = ['small', 'medium', 'large', 'full'];
const FOCUSES: PhotoFocus[] = ['center', 'top', 'bottom', 'left', 'right'];

const pick = <T extends string>(value: unknown, allowed: T[], fallback: T): T =>
  allowed.includes(value as T) ? (value as T) : fallback;

/** Per-photo setting, then the page default, then the layout this section already used. */
export function photoAlign(photo: PhotoOwn | null | undefined, page: PhotoPageDefaults | null | undefined, fallback: PhotoAlign): PhotoAlign {
  return pick(photo?.image_align, ALIGNS, pick(page?.align, ALIGNS, pick(photo?.image_side, ALIGNS, fallback)));
}

export function photoSize(photo: PhotoOwn | null | undefined, page: PhotoPageDefaults | null | undefined, fallback: PhotoSize = 'large'): PhotoSize {
  return pick(photo?.image_size, SIZES, pick(page?.size, SIZES, fallback));
}

export function photoFocus(photo: PhotoOwn | null | undefined, page: PhotoPageDefaults | null | undefined, fallback: PhotoFocus = 'center'): PhotoFocus {
  return pick(photo?.image_focus, FOCUSES, pick(page?.focus, FOCUSES, fallback));
}

export const focusClass: Record<PhotoFocus, string> = {
  center: 'object-center',
  top: 'object-top',
  bottom: 'object-bottom',
  left: 'object-left',
  right: 'object-right',
};

/** Caps the photo on wide screens; phones still get a full-width image that cannot overflow. */
export const sizeClass: Record<PhotoSize, string> = {
  small: 'w-full max-w-xs',
  medium: 'w-full max-w-md',
  large: 'w-full max-w-xl lg:max-w-none',
  full: 'w-full',
};

export const frameClass: Record<PhotoAlign, string> = {
  left: 'mr-auto',
  center: 'mx-auto',
  right: 'ml-auto',
};

export const markClass: Record<PhotoSize, string> = {
  small: 'size-14 sm:size-16',
  medium: 'size-16 sm:size-20',
  large: 'size-20 sm:size-24',
  full: 'size-24 sm:size-28',
};

export const workGridClass: Record<PhotoSize, string> = {
  small: 'sm:grid-cols-2 lg:grid-cols-4',
  medium: 'sm:grid-cols-2 lg:grid-cols-3',
  large: 'sm:grid-cols-2 lg:grid-cols-3',
  full: 'sm:grid-cols-2 lg:grid-cols-2',
};

export const sideColumnClass: Record<PhotoSize, string> = {
  small: 'lg:grid-cols-[minmax(0,1fr)_16rem]',
  medium: 'lg:grid-cols-[minmax(0,1fr)_22rem]',
  large: 'lg:grid-cols-[minmax(0,1fr)_26rem]',
  full: 'lg:grid-cols-2',
};

export function photoImgClass(photo: PhotoOwn | null | undefined, page: PhotoPageDefaults | null | undefined, extra = ''): string {
  return ['aspect-[4/3] rounded-2xl bg-slate-100 object-cover', sizeClass[photoSize(photo, page)], focusClass[photoFocus(photo, page)], extra]
    .filter(Boolean)
    .join(' ');
}

export function photoFrame(photo: PhotoOwn | null | undefined, page: PhotoPageDefaults | null | undefined, fallback: PhotoAlign): string {
  return `${frameClass[photoAlign(photo, page, fallback)]} ${sizeClass[photoSize(photo, page)]}`;
}
