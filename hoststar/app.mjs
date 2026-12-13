// Rechner im Browser: macht dasselbe wie server/netlify/functions/seite.mjs, aber ohne Node-Server
import D from './daten.mjs';
import { umweg } from './umweg.mjs';
import { abrufen } from './abrufen.mjs';
import { normal, lesen, alsText, Eingabefehler } from './fenster.mjs';
import { bauen } from './bauen.mjs';

const hier = new URL(import.meta.url), php = new URL('../quelle.php', hier), standard = normal(D.rennen), stdText = alsText(standard);
const MERK = 'wetter-stand', FRISCH = 18e5, heute = () => new Date().toLocaleDateString('sv-SE', { timeZone: 'Europe/Zurich' });
const stand = new Map();
let roh = null;

// MeteoSchweiz, Wetter-Alarm und SRF Meteo lassen keine Abrufe aus fremden Seiten zu
umweg.adresse = u => {
  const m = /meteoschweiz\.admin\.ch\/.*\/v1\/(?:(versions)\.json|(version__\w+)\/de\/series\/750000\.json)$/.exec(u);
  const q = m ? (m[1] ? 'ms-version' : 'ms-reihe&v=' + m[2]) : u.includes('wetteralarm.ch/') ? 'wetteralarm' : u.includes('metweb.ch/venues/') ? 'stationen' : u.includes('metweb.ch/data/wetter.html') ? 'text' : null;
  return q ? php.href + '?q=' + q : u;
};

async function stundenwerte() {
  const r = await fetch(new URL('stunden.bin' + hier.search, hier));
  if (!r.ok) throw new Error('Stundenwerte fehlen');
  const b = new Uint8Array(await r.arrayBuffer());
  if (b[0] != 0x1f || b[1] != 0x8b) return b; // vom Server schon entpackt
  return new Uint8Array(await new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer());
}

// Letzter Stand bleibt im Browser, damit ein Neuladen nicht alles nochmals abruft
const lesenMerk = k => { try { const m = JSON.parse(localStorage.getItem(MERK)); return m?.k == k && m.v == hier.search ? m : null; } catch { return null; } };
const schreiben = (k, s) => { stand.set(k, s); try { localStorage.setItem(MERK, JSON.stringify({ k, v: hier.search, ...s })); } catch { /* voll oder gesperrt */ } };

export async function neu(suche, { auto } = {}) {
  const wahl = new URLSearchParams(suche).get('tage');
  let rennen = standard;
  try {
    if (wahl) rennen = lesen(wahl, heute());
    const k = alsText(rennen), s = stand.get(k) ?? lesenMerk(k);
    let X = s && Date.now() - s.zeit < (auto ? FRISCH : 30000) ? s.X : null;
    if (!X && k == stdText && heute() > rennen.at(-1).datum) X = D.alt;
    if (!X) {
      if (rennen.some(r => r.von != 9 || r.bis != 14)) roh ??= await stundenwerte();
      const erg = await abrufen({ ...D, stundenwerte: roh, rennen, alt: stand.get(stdText)?.X ?? D.alt });
      X = erg.X; erg.hinweise.forEach(h => console.warn(h));
      schreiben(k, { X, zeit: Date.now() });
    }
    return new Response(bauen(X, D, 'rechner/app.js' + hier.search));
  } catch (e) {
    if (e instanceof Eingabefehler || e.unvollstaendig && wahl) return new Response(e.message, { status: 422 });
    console.error(e);
    return new Response('Datenquellen nicht erreichbar', { status: 502 });
  }
}
