/** Allows only in-site paths, hashes, and https links. Blocks javascript: and protocol-relative URLs. */
export function safeHref(href?: string | null): string | null {
  const value = href?.trim() ?? '';
  if (!value || /["'<>\\\u0000-\u001F\u007F]/.test(value)) return null;
  if (value.startsWith('/') && !value.startsWith('//')) return value;
  if (value.startsWith('#') && value.length > 1) return value;
  if (/^https:\/\//i.test(value)) return value;
  if (/^(mailto|tel):/i.test(value)) return value;
  return null;
}

export function escapeAttr(value: string): string {
  return value.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
}
