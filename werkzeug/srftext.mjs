// Prognosetext des Meteorologen von SRF Meteo (skiworldcup-stmoritz.metweb.ch/text.html), nur der deutsche Teil
import { esc } from './teile.mjs';
import { umweg } from './umweg.mjs';
const B = 'https://skiworldcup-stmoritz.metweb.ch/';
const ZEICHEN = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', auml: 'ä', ouml: 'ö', uuml: 'ü', Auml: 'Ä', Ouml: 'Ö', Uuml: 'Ü', deg: '°', ndash: '–', szlig: 'ss' };
const rein = t => t.replace(/<[^>]*>/g, '').replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(+n)).replace(/&(\w+);/g, (g, n) => ZEICHEN[n] ?? g).replace(/ß/g, 'ss').replace(/\s+/g, ' ').trim();
const ENGLISCH = /\b(night|tonight|today|tomorrow|outlook|morning|afternoon|evening|weather|monday|tuesday|wednesday|thursday|friday|saturday|sunday)\b/i;
const NAME = /^(.{3,60}?),?\s+(\d{1,2})\.\s?(\d{1,2})\.\s?(\d{4}),?\s+(\d{1,2})[.:](\d{2})/;

// Zeilen wie «Start Super G, 2590 m:» und «Windspitzen / gusts: 60 km/h» werden zu Orten mit Werten
function orte(zeilen) {
  const O = [];
  for (const z of zeilen) {
    const kopf = z.match(/^(.+\d\s*m)\s*:$/), wert = z.match(/^([^:]+):\s*(.+)$/);
    if (kopf) O.push({ ort: kopf[1], werte: [] });
    else if (wert && O.length) O.at(-1).werte.push([wert[1].split(/\s+\/\s+/)[0], wert[2].replace(/(^|\s)-(?=\d)/g, '$1−')]);
    else return null;
  }
  return O.length && O.every(o => o.werte.length) ? O : null;
}

export function textLesen(html) {
  const teile = [], absaetze = [...html.matchAll(/<p\b([^>]*)>([\s\S]*?)<\/p>/gi)];
  let englisch = false, name = null;
  for (const [, art, inhalt] of absaetze) {
    const t = rein(inhalt.replace(/<br\s*\/?>/gi, ' ')), n = t.match(NAME);
    if (!t) continue;
    if (n) { name = { wer: n[1], zeit: `${n[4]}-${n[3].padStart(2, '0')}-${n[2].padStart(2, '0')} ${n[5].padStart(2, '0')}:${n[6]}` }; continue; }
    if (/font-weight:\s*bold/i.test(art)) { englisch = ENGLISCH.test(t); if (!englisch) teile.push({ titel: t, text: [], orte: null }); continue; }
    if (englisch || !teile.length) continue;
    const O = orte(inhalt.split(/<br\s*\/?>/i).map(rein).filter(Boolean));
    if (!O) { teile.at(-1).text.push(t); continue; }
    // Die Wetterdaten gehören zum Text davor
    const l = teile.at(-1), v = teile.at(-2);
    if (!l.text.length && v && !v.orte) { teile.pop(); v.orte = O; } else l.orte = O;
  }
  const T = teile.filter(t => t.text.length || t.orte);
  if (!T.length || !name) throw new Error('Aufbau des Prognosetexts nicht erkannt');
  return { ...name, teile: T };
}

export async function textLaden() {
  const r = await fetch(umweg.adresse(B + 'data/wetter.html'), { signal: AbortSignal.timeout(15000), cache: 'no-store' });
  if (!r.ok) throw new Error('Status ' + r.status);
  return textLesen(await r.text());
}

export const TEXT_CSS = `
.pt-k{border:1px solid var(--linie);background:var(--feld);margin-top:14px}.pt-k>*{padding:16px 14px}.pt-k>*+*{border-top:1px solid var(--linie)}.pt-k h4{margin:0;font-size:16px;line-height:1.35;color:var(--titel)}.pt-k p{margin-top:6px;max-width:70ch}.pt-k summary{display:flex;align-items:center;gap:14px;cursor:pointer;list-style:none}.pt-k summary::-webkit-details-marker{display:none}.pt-k summary svg{flex:none;width:18px;height:18px;color:var(--titel);transition:transform .2s}.pt-k[open] summary svg{transform:rotate(180deg)}.pt-k summary:focus-visible{outline:2px solid var(--balken);outline-offset:2px}.pt-k .qu{margin:0;max-width:none;font-size:14.5px;color:var(--leise)}.pt-k .qu a{color:inherit}.pt-k .von{flex:1;display:flex;flex-wrap:wrap;gap:2px 14px;justify-content:space-between;font-size:14.5px;color:var(--leise)}.pt-k .von b{font-size:17px;color:var(--titel)}.pt-k .von .lang{color:var(--rosa);font-weight:600}@media(hover:hover){.pt-k summary:hover{background:var(--flaeche)}}@media(prefers-reduced-motion:reduce){.pt-k summary svg{transition:none}}
.pt-t{table-layout:fixed;margin-top:14px;font-size:14px}.pt-t th,.pt-t td{padding:7px 4px;border-top:1px solid var(--linie);text-align:start;vertical-align:top;font-weight:400}.pt-t tbody th{color:var(--leise);padding-inline-start:0;hyphens:auto}.pt-t th:first-child{width:37%}.pt-t thead th{border-top:0;font-weight:600;line-height:1.3}.pt-t td{font-weight:600}
@media(min-width:760px){.pt-k>*{padding:22px 24px}.pt-k h4{font-size:18px}.pt-t{font-size:15px}}`;
export const TEXT_JS = `const pv=document.querySelector('.von [data-t]');if(pv){const d=Math.floor((Date.now()-pv.dataset.t)/864e5);if(d>=1){pv.textContent='Dieser Text ist '+(d==1?'1 Tag':d+' Tage')+' alt.';pv.className='lang'}}`;

export function textHtml(T) {
  if (!T) return '';
  const gross = t => { const a = t.split(',')[0].split(' ')[0]; return a == a.toUpperCase() ? t.replace(a, a[0] + a.slice(1).toLowerCase()) : t; };
  const tabelle = O => {
    const namen = [...new Set(O.flatMap(o => o.werte.map(w => w[0])))];
    return `<table class="pt-t"><thead><tr><th></th>${O.map(o => `<th scope="col">${esc(o.ort)}</th>`).join('')}</tr></thead><tbody>${namen.map(n => `<tr><th scope="row">${esc(n)}</th>${O.map(o => `<td>${esc(o.werte.find(w => w[0] == n)?.[1] ?? '–')}</td>`).join('')}</tr>`).join('')}</tbody></table>`;
  };
  const [tag, uhr] = T.zeit.split(' '), [j, m, d] = tag.split('-');
  return `<details class="pt-k"><summary><span class="von"><span><b>Prognosetext vom Meteorologen</b><br>${esc(T.wer)}, ${d}.${m}.${j}, ${uhr} Uhr</span><span data-t="${Date.parse(T.zeit.replace(' ', 'T') + ':00+01:00')}"></span></span><svg viewBox="0 0 16 16" aria-hidden="true"><path d="M2.500 5.500 8 11l5.500-5.500" fill="none" stroke="currentColor" stroke-width="2"/></svg></summary>${T.teile.map(t => `<div><h4>${esc(gross(t.titel))}</h4>${t.text.map(x => `<p>${esc(x)}</p>`).join('')}${t.orte ? tabelle(t.orte) : ''}</div>`).join('')}<p class="qu">Quelle: <a href="${B}text.html" target="_blank" rel="noopener">SRF Meteo</a></p></details>`;
}
