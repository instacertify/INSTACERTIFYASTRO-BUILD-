const CMS_HOST = /^https?:\/\/(?:www\.)?(?:api|cms)\.instacertify\.com(?=\/|$)/i;
const CMS_STORAGE = /^https?:\/\/(?:www\.)?(?:api|cms)\.instacertify\.com(?=\/storage\/)/i;
const INTERNAL_STORAGE = /^https?:\/\/(?:app|localhost|127\.0\.0\.1)(?::\d+)?(?=\/storage\/)/i;

export function mediaOrigins(apiUrl: string, publicApiUrl: string) {
  const API_URL = apiUrl.replace(/\/$/, '');
  const PUBLIC_MEDIA = (publicApiUrl || apiUrl).replace(/\/$/, '');

  function storagePath(src: string): string | null {
    if (src.startsWith('/storage/')) return src;
    try {
      const url = new URL(src);
      return url.pathname.startsWith('/storage/') ? `${url.pathname}${url.search}` : null;
    } catch {
      return null;
    }
  }

  function isManagedMedia(src: string): boolean {
    return src.startsWith('/storage/') || CMS_HOST.test(src) || INTERNAL_STORAGE.test(src);
  }

  /** Browser-facing URL. The in-network API host must never be written into HTML. */
  function currentMediaUrl(src: string): string {
    if (!PUBLIC_MEDIA) return src;
    const path = storagePath(src);
    if (!path) return src;
    if (src.startsWith('/storage/') || CMS_STORAGE.test(src) || INTERNAL_STORAGE.test(src)) return `${PUBLIC_MEDIA}${path}`;
    return src;
  }

  /** Address the builder can fetch. Falls back to the public URL when no API origin is set. */
  function fetchMediaUrl(src: string): string {
    const path = storagePath(src);
    if (API_URL && path && isManagedMedia(src)) return `${API_URL}${path}`;
    return currentMediaUrl(src);
  }

  return { API_URL, PUBLIC_MEDIA, storagePath, isManagedMedia, currentMediaUrl, fetchMediaUrl };
}
