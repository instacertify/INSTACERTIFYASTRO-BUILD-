import { sanitizeHtml } from './sanitize';

const TAG = /<\/?[a-z][\s\S]*>/i;

export function isRich(value?: string | null): boolean {
  return !!value && TAG.test(value);
}

function escape(text: string): string {
  return text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

/** Plain CMS text split on blank lines, or sanitised Word-editor HTML. */
export function richHtml(value?: string | null): string {
  const text = value?.trim() ?? '';
  if (!text) return '';
  if (!isRich(text)) {
    return text
      .split(/\n\s*\n/)
      .map((part) => `<p>${escape(part).replace(/\n/g, '<br>')}</p>`)
      .join('');
  }
  return sanitizeHtml(text);
}

export function plainParagraphs(value?: string | null): string[] {
  return (value ?? '')
    .split(/\n\s*\n/)
    .map((part) => part.trim())
    .filter(Boolean);
}
