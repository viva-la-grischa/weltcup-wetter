// Startseite, Knopf «Aktualisieren» und eigene Renntage (?tage=2026-12-18_9-14,2026-12-19_10-13)
import { gunzipSync } from 'node:zlib';
import D from '../lib/daten.mjs';
import { abrufen } from '../lib/abrufen.mjs';
import { seite } from '../lib/seite.mjs';
import { pdfHtml } from '../lib/pdf.mjs';
import { normal, lesen, alsText, Eingabefehler } from '../lib/fenster.mjs';

const standard = normal(D.rennen), stdText = alsText(standard), heute = () => new Date().toLocaleDateString('sv-SE', { timeZone: 'Europe/Zurich' });
const stand = new Map([[stdText, { X: D.alt, zeit: 0 }]]), laeufe = new Map();
let stundenwerte = null;
const bauen = X => seite(X, D.kopf, { standard, druck: pdfHtml(X, D.kopf, D.css).replace('</body>', '<script>addEventListener("load",()=>setTimeout(()=>print(),300))</script></body>') });

// Gleiche Abrufe innert 30 Sekunden werden geteilt, das schont die Datenquellen
async function holen(rennen) {
  const k = alsText(rennen), s = stand.get(k);
  if (s && (Date.now() - s.zeit < 30000 || k == stdText && heute() > rennen.at(-1).datum)) return s.X;
  if (!laeufe.has(k)) laeufe.set(k, (async () => {
    if (rennen.some(r => r.von != 9 || r.bis != 14)) stundenwerte ??= gunzipSync(Buffer.from((await import('../lib/stunden.mjs')).default, 'base64'));
    const { X, hinweise } = await abrufen({ ...D, stundenwerte, rennen, alt: stand.get(stdText).X });
    hinweise.forEach(h => console.log(h));
    if (stand.size > 12) for (const a of stand.keys()) if (a != stdText) { stand.delete(a); break; }
    stand.set(k, { X, zeit: Date.now() });
    return X;
  })().finally(() => laeufe.delete(k)));
  return laeufe.get(k);
}

export default async req => {
  const url = new URL(req.url), neu = url.pathname == '/api/aktualisieren', wahl = url.searchParams.get('tage');
  const kopf = { 'content-type': 'text/html; charset=utf-8', 'x-content-type-options': 'nosniff', 'cache-control': neu ? 'no-store' : 'public, max-age=0, must-revalidate' };
  const text = (t, status) => new Response(t, { status, headers: { 'content-type': 'text/plain; charset=utf-8', 'cache-control': 'no-store' } });
  const start = () => new Response(null, { status: 302, headers: { location: '/', 'cache-control': 'no-store' } });
  if (neu && req.method != 'POST') return text('Nur POST', 405);
  let rennen = standard;
  try {
    if (wahl) rennen = lesen(wahl, heute());
    const X = await holen(rennen);
    if (!neu) kopf['netlify-cdn-cache-control'] = 'public, durable, s-maxage=1800, stale-while-revalidate=3600';
    return new Response(bauen(X), { headers: kopf });
  } catch (e) {
    if (e instanceof Eingabefehler || e.unvollstaendig && wahl) return neu ? text(e.message, 422) : start();
    console.error(e);
    if (neu) return text('Datenquellen nicht erreichbar', 502);
    if (wahl) return text('Die Datenquellen sind zurzeit nicht erreichbar. Bitte später nochmals versuchen.', 502);
    return new Response(bauen(stand.get(stdText).X), { headers: { ...kopf, 'cache-control': 'no-store' } });
  }
};
export const config = { path: ['/', '/api/aktualisieren'], rateLimit: { action: 'rate_limit', aggregateBy: ['ip', 'domain'], windowSize: 60, windowLimit: 30 } };
