// Frei wählbare Renntage und Rennfenster: Eingabe prüfen, Vergleichswerte für jedes Fenster bilden
import { gunzipSync } from 'node:zlib';
import { tagPlus, STATIONEN } from './rechnen.mjs';
export const MAX_TAGE = 4;
export class Eingabefehler extends Error {}

// Einträge aus einstellungen.json: "2026-12-18" oder { "datum": "2026-12-18", "von": 9, "bis": 14 }
export const normal = L => L.map(r => typeof r == 'string' ? { datum: r, von: 9, bis: 14 } : { von: 9, bis: 14, ...r });
export const alsText = R => R.map(r => `${r.datum}_${r.von}-${r.bis}`).join(',');

// Aus der Adresse: 2026-12-18_9-14,2026-12-19_10-13
export function lesen(text, heute) {
  const teile = String(text).split(','), R = [];
  if (teile.length > MAX_TAGE) throw new Eingabefehler(`Höchstens ${MAX_TAGE} Renntage sind möglich.`);
  const min = tagPlus(heute, -7), max = tagPlus(heute, 14), dmj = d => d.split('-').reverse().join('.');
  for (const t of teile) {
    const m = /^(\d{4}-\d\d-\d\d)_(\d\d?)-(\d\d?)$/.exec(t);
    if (!m || Number.isNaN(Date.parse(m[1])) || new Date(m[1]).toISOString().slice(0, 10) != m[1]) throw new Eingabefehler('Bitte für jeden Renntag ein gültiges Datum wählen.');
    const r = { datum: m[1], von: +m[2], bis: +m[3] };
    if (r.datum < min || r.datum > max) throw new Eingabefehler(`Das Datum muss zwischen ${dmj(min)} und ${dmj(max)} liegen. So weit reichen die Wettermodelle.`);
    if (r.bis > 24 || r.von >= r.bis) throw new Eingabefehler('Das Ende des Rennfensters muss nach dem Beginn liegen.');
    if (R.some(x => x.datum == r.datum)) throw new Eingabefehler('Jeder Renntag darf nur einmal vorkommen.');
    R.push(r);
  }
  return R.sort((a, b) => a.datum.localeCompare(b.datum));
}

const LEER = -32768, r = (x, n) => x == null ? null : +x.toFixed(n), summe = a => a.reduce((x, y) => x + y, 0);
let W = null; const merk = new Map();
function entpacken(gz) {
  const B = gunzipSync(gz), n = B.length / 2; W = new Int16Array(n);
  for (let i = 0; i < n; i++) W[i] = B[i] | B[n + i] << 8;
}

// Gleicher Aufbau wie historie.json, aber für das Fenster von-bis. Für 09-14 Uhr gilt historie.json selbst.
export function historieFuer(H, gz, von, bis) {
  if (von == 9 && bis == 14) return H;
  const k = von + '-' + bis;
  if (merk.has(k)) return merk.get(k);
  if (!W) entpacken(gz);
  const D = H.tage.length, n = bis - von, out = { tage: H.tage, hn: H.hn, obs: {}, fc: [] };
  const teil = i => Array.from(W.subarray(i + von, i + bis));
  STATIONEN.forEach((s, si) => {
    const g = (j, d) => teil(((si * 6 + j) * D + d) * 24), o = out.obs[s.id] = { boee: [], temp: [], nebel: [] };
    for (let d = 0; d < D; d++) {
      const nb = summe(g(1, d)), nt = summe(g(3, d)), nn = summe(g(5, d));
      o.boee.push(nb >= n * 12 * .48 ? Math.max(...g(0, d)) : null);
      o.temp.push(nt >= n * 12 * .8 ? r(summe(g(2, d)) / nt / 10, 2) : null);
      o.nebel.push(nn >= n * 9 ? r(summe(g(4, d)) / nn, 3) : null);
    }
  });
  const basis = 3 * 6 * D * 24, art = [['boee', a => Math.max(...a) / 10, 1], ['temp', a => summe(a) / n / 10, 2], ['rf', a => summe(a) / n, 1], ['mm', a => summe(a) / 100, 2]];
  for (let l = 0; l < 8; l++) {
    out.fc[l] = {};
    [2600, 2000].forEach((e, ei) => {
      const o = out.fc[l][e] = { hn: H.fc[l][e].hn };
      art.forEach(([name, f, st], vi) => {
        o[name] = H.tage.map((_, d) => [0, 1, 2, 3, 4].map(m => { const a = teil(basis + ((((l * 2 + ei) * 4 + vi) * 5 + m) * D + d) * 24); return a.includes(LEER) ? null : r(f(a), st); }));
      });
    });
  }
  if (merk.size > 5) merk.delete(merk.keys().next().value);
  merk.set(k, out);
  return out;
}
