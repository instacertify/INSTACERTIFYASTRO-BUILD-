import type { APIRoute } from 'astro';
import { getLandingLibrary } from '../lib/landingLibrary';

export const GET: APIRoute = async () => {
  const items = await getLandingLibrary();
  const details = Object.fromEntries(items.filter((item) => item.d?.length).map((item) => [item.u, item.d]));
  return new Response(JSON.stringify(details), {
    headers: { 'Content-Type': 'application/json; charset=utf-8' },
  });
};
