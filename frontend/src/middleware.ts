import { defineMiddleware } from 'astro:middleware';
import { mayMentionCompanyFees, mentionsCompanyFees, withoutCompanyFees, withoutCompanyFeesData, withoutCompanyFeesHtml } from './lib/companyFees';

export const onRequest = defineMiddleware(async (_context, next) => {
  const response = await next();
  const type = response.headers.get('content-type') ?? '';
  const htmlResponse = type.includes('text/html');
  const jsonResponse = type.includes('application/json');
  const textResponse = type.includes('text/plain');
  if (!htmlResponse && !jsonResponse && !textResponse) return response;

  const original = await response.text();
  let cleaned = original;
  if (htmlResponse) {
    if (mayMentionCompanyFees(original)) cleaned = withoutCompanyFeesHtml(original);
  } else if (jsonResponse) {
    try {
      const data = JSON.parse(original);
      const filtered = withoutCompanyFeesData(data);
      const serialized = JSON.stringify(filtered);
      if (serialized !== JSON.stringify(data)) cleaned = serialized;
    } catch { /* Preserve invalid or non-standard responses. */ }
  } else if (mentionsCompanyFees(original)) {
    cleaned = original.split('\n').map((line) => withoutCompanyFees(line)).join('\n');
  }
  const headers = new Headers(response.headers);
  headers.delete('content-length');
  return new Response(cleaned, { status: response.status, statusText: response.statusText, headers });
});