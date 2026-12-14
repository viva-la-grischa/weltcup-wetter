// Abschnitt Livewetter: Messwerte der SRF-Meteo-Stationen (skiworldcup-stmoritz.metweb.ch)
import { esc } from './teile.mjs';
import { umweg } from './umweg.mjs';
import { radarHtml } from './radar.mjs';
import { textHtml } from './srftext.mjs';
import { pisteHtml } from './piste.mjs';
const B = 'https://skiworldcup-stmoritz.metweb.ch/';
const PISTE = [[600068, 'Free Fall', 2797], [600069, 'Mast 17', 2586], [600070, 'Mast 10', 2371], [600071, 'Salastrains', 2035]];
const UMGEBUNG = [[6791, 'Piz Corvatsch', 3302], [6797, 'Berninapass', 2260], [6779, 'Segl-Maria', 1804], [6792, 'Samedan', 1709]];
const KAMERAS = [['Piz Nair', 3020, 'https://www.srf.ch/meteo/static/cams/p99147.jpg'], ['Corviglia', 2486, 'https://www.srf.ch/meteo/static/cams/p99006.jpg'], ['Paradiso', 2181, 'https://paradiso-stmoritz.roundshot.com/#/'], ['St. Moritz, Schweizerhof', 1815, 'https://schweizerhof.roundshot.com/stmoritz/#/'], ['Muottas Muragl', 2453, 'https://www.srf.ch/meteo/static/cams/p99036.jpg'], ['Corvatsch Murtèl', 3003, 'https://www.srf.ch/meteo/static/cams/p99075.jpg']];

export async function liveLaden() {
  const r = await fetch(umweg.adresse(B + 'venues/proxy.php?ids=' + [...PISTE, ...UMGEBUNG].map(s => s[0]).join(',')), { signal: AbortSignal.timeout(20000) });
  if (!r.ok) throw new Error('Status ' + r.status);
  const zahl = x => x === '' || x == null || !Number.isFinite(+x) ? null : +x, out = {};
  for (const s of (await r.json()).stations) {
    if (!/^\d{4}-\d\d-\d\d \d\d:\d\d/.test(s.date)) continue;
    out[+s.id] = { zeit: s.date.slice(0, 16), t: zahl(s.ttt), u: zahl(s.uuu), w: zahl(s.fff), d: zahl(s.ddd), b: zahl(s.ffx), w10: zahl(s.f10), r: /^[\d.]+ mm\/h$/.test(s.rte) ? s.rte.replace('.', ',') : null, p: [...String(s.pa).matchAll(/&#(859[2-9]|860\d|8593);/g)].map(m => String.fromCharCode(+m[1])).join('') || null };
  }
  if (!PISTE.every(s => out[s[0]])) throw new Error('Stationen fehlen');
  return out;
}

const n = (x, k = 0) => x == null ? '–' : x.toFixed(k).replace('.', ',').replace('-', '−');
const epoche = t => Date.parse(t.replace(' ', 'T') + ':00+01:00'); // Winterzeit
const pfeil = d => d == null ? '–' : `<svg class="wp" viewBox="0 0 20 20" aria-hidden="true" style="transform:rotate(${(d + 180) % 360}deg)"><path d="M10 2l5 7h-3.6v9H8.6V9H5z" fill="currentColor"/></svg>aus ${['N', 'NO', 'O', 'SO', 'S', 'SW', 'W', 'NW'][Math.round(d / 45) % 8]}`;
const ext = (u, t) => `<a href="${esc(u)}" target="_blank" rel="noopener">${t}</a>`;

export const LIVE_CSS = `
.lz{display:flex;flex-wrap:wrap;gap:14px 20px;align-items:center;justify-content:space-between;margin-top:24px}.lz b{display:block;font-size:19px;color:var(--titel)}.lz .alter{color:var(--leise);font-size:15px}.lz .alter.lang{color:var(--rosa);font-weight:600}.lb{display:inline-flex;align-items:center;min-height:46px;padding:0 18px;border-radius:7px;background:#2a5590;color:#fff;font-weight:600;text-decoration:none}
.lk{display:grid;gap:14px;margin-top:24px}.ls{background:var(--feld);border-radius:10px;padding:18px 16px}.ls h3{margin:0;display:flex;justify-content:space-between;align-items:baseline;gap:8px}.ls h3 small{font-size:14px;font-weight:400;color:var(--leise)}.lg{display:grid;grid-template-columns:1fr 1fr;margin:12px 0 14px}.lg div{color:var(--leise);font-size:14px}.lg b{display:block;font-size:34px;line-height:1.15;color:var(--titel);font-variant-numeric:tabular-nums}.lg b small{font-size:15px;font-weight:400;margin-inline-start:4px}
.ls dl{display:grid;grid-template-columns:1fr 1fr;gap:0 16px;margin:0;font-size:14.5px}.ls dl div{display:flex;justify-content:space-between;gap:6px;padding:7px 0;border-top:1px solid var(--linie)}.ls dt{color:var(--leise)}.ls dd{margin:0;font-weight:600;white-space:nowrap}.wp{width:15px;height:15px;vertical-align:-2px;margin-inline-end:4px}
.ll{list-style:none;padding:0;display:grid;gap:10px}section .ll li{margin:0;max-width:none;display:grid}.ll a{position:relative;display:grid;align-content:center;min-height:58px;padding:9px 40px 9px 16px;border-radius:8px;background:#2a5590;color:#fff;line-height:1.3;text-decoration:none}.ll a b{font-weight:600}.ll a small{font-size:14px;color:#d3e0f1}.ll a::after{content:'';position:absolute;right:18px;top:50%;width:9px;height:9px;margin-top:-5px;border:solid #fff;border-width:2px 2px 0 0;transform:rotate(45deg)}.ll a:active{background:#1f4274}.ll a:focus-visible{outline:2px solid var(--balken);outline-offset:2px}.ll.wc{grid-template-columns:1fr 1fr}.ll.wc a{padding:9px 28px 9px 12px;font-size:15px}.ll.wc a::after{right:12px}
@media(hover:hover){.ll a:hover{background:#34659f}.lb:hover{background:#34659f}}
@media(min-width:760px){.lk{grid-template-columns:1fr 1fr;gap:20px}.ls{padding:24px}.ll,.ll.wc{grid-template-columns:repeat(3,1fr);gap:14px}.ll.wc a{padding:9px 40px 9px 16px;font-size:16px}.ll.wc a::after{right:18px}}
@media(min-width:1080px){.lk{grid-template-columns:repeat(4,1fr);gap:16px}.ls{padding:20px 18px}.ls dl{grid-template-columns:1fr}}`;

export const LIVE_JS = `const al=document.querySelector('.alter');if(al){const zeit=()=>{const m=Math.max(0,Math.round((Date.now()-al.dataset.t)/6e4));al.textContent=m<2?'gerade gemessen':m<90?'vor '+m+' Minuten gemessen':m<2880?'vor '+Math.round(m/60)+' Stunden gemessen':'vor '+Math.round(m/1440)+' Tagen gemessen';al.classList.toggle('lang',m>=60)};zeit();setInterval(zeit,30000)}`;

export function liveHtml(L, server, netz, text) {
  const radar = radarHtml(server, netz);
  const links = `<h3>Aktuell bei SRF Meteo</h3>${textHtml(text)}${pisteHtml(server)}<ul class="ll"><li>${ext(B, '<b>Livekarte</b><small>alle Stationen</small>')}</li><li>${ext(B + 'text.html', '<b>Prognosetext</b><small>vom Meteorologen</small>')}</li><li>${ext(!server && netz ? netz + '#pisten' : B + 'mos.html', '<b>Pistenprognosen</b><small>als Grafik</small>')}</li></ul><h3>Webcams</h3><ul class="ll wc">${KAMERAS.map(([t, h, u]) => `<li>${ext(u, `<b>${t}</b><small>${h} m</small>`)}</li>`).join('')}</ul>`;
  if (!L) return `<p class="fuss">Zurzeit liegen keine Messwerte vor.</p>${radar}${links}`;
  const neu = PISTE.map(s => L[s[0]].zeit).sort().at(-1), [tag, uhr] = neu.split(' ');
  const z = (t, v) => `<div><dt>${t}</dt><dd>${v}</dd></div>`;
  const karte = ([id, name, h]) => { const s = L[id]; return `<article class="ls"><h3>${name}<small>${h} m${s.zeit != neu ? ', ' + s.zeit.slice(11) + ' Uhr' : ''}</small></h3><div class="lg"><div><b>${n(s.t, 1)}<small>°C</small></b>Temperatur</div><div><b>${n(s.b)}<small>km/h</small></b>Böe</div></div><dl>${z('Wind', n(s.w) + ' km/h')}${z('Richtung', pfeil(s.d))}${z('10 Min.', n(s.w10) + ' km/h')}${z('Feuchte', n(s.u) + ' %')}${z('Regen', esc(s.r ?? '–')).replace('Regen', 'Niederschl.')}${z('Luftdruck', s.p ?? '–')}</dl></article>`; };
  const um = UMGEBUNG.filter(s => L[s[0]]);
  return `<div class="lz"><div><b>Messung ${+tag.slice(8)}.${+tag.slice(5, 7)}., ${uhr} Uhr</b><span class="alter" data-t="${epoche(neu)}"></span></div>${ext(B, 'Livekarte öffnen').replace('<a ', '<a class="lb" ')}</div><div class="lk">${PISTE.map(karte).join('')}</div>
${radar}
<h3>Umgebung</h3><table class="m"><thead><tr><th>Station</th><th>°C</th><th>Wind</th><th>Böe</th><th>Feuchte</th></tr></thead><tbody>${um.map(([id, t, h]) => { const s = L[id]; return `<tr><td>${t}<small>${h} m, ${s.zeit.slice(11)} Uhr</small></td><td>${n(s.t, 1)}</td><td>${n(s.w)}</td><td>${n(s.b)}</td><td>${n(s.u)} %</td></tr>`; }).join('')}</tbody></table>${links}
<p class="fuss">Messwerte: SRF Meteo, Wind und Böen in km/h. ${server ? 'Neue Werte holt der gelbe Knopf «Aktualisieren».' : 'Die Werte laden hier nicht von selbst nach, sie stammen von der letzten Aktualisierung dieser Seite. Die laufenden Werte zeigt die Livekarte.'}</p>`;
}
