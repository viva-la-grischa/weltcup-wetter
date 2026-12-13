// Radarbilder einer Stunde: /api/radar?h=1797170400 (Stundenbeginn in Sekunden)
import { radarStunde } from '../lib/radarbild.mjs';
export default async req => {
  const h = +new URL(req.url).searchParams.get('h') * 1000, jetzt = Date.now();
  if (!Number.isInteger(h / 36e5) || h > jetzt || jetzt - h > 9 * 36e5) return new Response('Ungültige Stunde', { status: 400, headers: { 'cache-control': 'no-store' } });
  try {
    const { bilder, fertig } = await radarStunde(h, jetzt);
    return Response.json(bilder, { headers: { 'x-content-type-options': 'nosniff', 'cache-control': fertig ? 'public, max-age=21600' : 'public, max-age=0, must-revalidate', 'netlify-cdn-cache-control': `public, durable, s-maxage=${fertig ? 43200 : 45}` } });
  } catch (e) {
    console.error(e);
    return new Response('Radar nicht erreichbar', { status: 502, headers: { 'cache-control': 'no-store' } });
  }
};
export const config = { path: '/api/radar', rateLimit: { action: 'rate_limit', aggregateBy: ['ip', 'domain'], windowSize: 60, windowLimit: 60 } };
