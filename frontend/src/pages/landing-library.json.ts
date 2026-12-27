import type { APIRoute } from 'astro';
import { getLandingLibrary } from '../lib/landingLibrary';

/** Compact shared index loaded only when a landing-page visitor explores more information. */
export const GET: APIRoute = async () => {
  const items = await getLandingLibrary();
  const shorten = (text: string, max: number) => {
    if (text.length <= max) return text;
    const cut = text.slice(0, max);
    return cut.slice(0, Math.max(0, cut.lastIndexOf(' '))).trimEnd() + '…';
  };
  const index = items.map(({ d, ...item }) => ({
    ...item,
    s: shorten(item.s, 160),
    ...(item.k ? { k: shorten(item.k, 160) } : {}),
  }));
  return new Response(JSON.stringify(index), {
    headers: { 'Content-Type': 'application/json; charset=utf-8' },
  });
};
