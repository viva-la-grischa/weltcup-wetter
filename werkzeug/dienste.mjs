// Tabelle der Wetterdienste auf der Webseite: Links als Knöpfe, Schnee als Balken zum Vergleichen
import { esc } from './teile.mjs';
const PFEIL = '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M5 3h8v8M13 3 3.500 12.500" fill="none" stroke="currentColor" stroke-width="2"/></svg>';
const SPALTEN = [['Schnee', 'cm'], ['Max / Min', '°C'], ['Wind', 'km/h'], ['Böen', 'km/h'], ['Sonne', 'Std.']];
const spanne = t => { const n = String(t ?? '').match(/\d+(,\d+)?/g)?.map(x => +x.replace(',', '.')); return n ? [n[0], n.at(-1)] : null; };

export function diensteHtml(quellen, rennen) {
  const max = Math.max(10, ...rennen.flatMap(r => quellen.map(q => spanne(q.tage[r.datum]?.[0])?.[1] ?? 0)));
  const p = x => (x / max * 100).toFixed(1) + '%', leer = '<i class="nix">–</i>';
  const schnee = t => { const s = spanne(t); return s ? `<b>${esc(t)}</b><span class="sb-b" aria-hidden="true"><i style="width:${p(s[1])}"></i><i style="width:${p(s[0])}"></i></span>` : leer; };
  const temp = t => { const [a, b] = t.split(' / '); return b ? `<b>${esc(a)}</b><span class="min"> / ${esc(b)}</span>` : esc(t); };
  const zelle = (t, j) => { t = (t ?? '–').replace('ca. ', '~'); return t == '–' ? leer : j == 0 ? schnee(t) : j == 1 ? temp(t) : /^Stufe /.test(t) ? `<span class="stufe">${esc(t)}</span>` : esc(t); };
  const zeile = (q, r) => `<tr><th scope="row"><a href="${esc(q.url)}" target="_blank" rel="noopener" aria-label="${esc(q.name)}, ${esc(q.ort)}, Webseite öffnen">${esc(q.name)}${PFEIL}</a><small>${esc(q.ort)}</small></th>${SPALTEN.map((_, j) => `<td>${zelle(q.tage[r.datum]?.[j], j)}</td>`).join('')}</tr>`;
  return rennen.map((r, i) => `<div class="tag di" data-d="${r.datum}"${i ? ' hidden' : ''}><table class="dt"><thead><tr><th scope="col">Dienst</th>${SPALTEN.map(([t, u]) => `<th scope="col">${t}<small>${u}</small></th>`).join('')}</tr></thead>${[['berg', 'Am Berg'], ['tal', 'In St. Moritz']].map(([k, t]) => `<tbody><tr class="g"><th colspan="6" scope="rowgroup">${t}</th></tr>${quellen.filter(q => q.gruppe == k).map(q => zeile(q, r)).join('')}</tbody>`).join('')}</table></div>`).join('');
}

export const DIENSTE_CSS = `
.dt{display:block;margin-top:20px}.dt thead,.dt tbody{display:block}.dt tr{display:grid;grid-template-columns:1.25fr 1.35fr 1fr .85fr .85fr;gap:0 6px;align-items:start}
.dt thead{position:sticky;top:50px;z-index:2;background:var(--bg);border-bottom:2px solid var(--titel)}.dt thead th{padding:9px 0 7px;font-size:13px;line-height:1.25;color:var(--titel);text-align:end;white-space:nowrap}.dt thead th:first-child{display:none}.dt thead th:nth-child(2){text-align:start}.dt thead small{display:block;font-weight:400;font-size:12px;color:var(--leise)}
.dt .g{display:block}.dt .g th{display:block;padding:24px 0 8px;font-size:15px;font-weight:700;color:var(--titel)}
.dt tbody tr:not(.g){padding:12px 0 14px;border-top:1px solid var(--linie)}.dt tbody tr:not(.g) th{grid-column:1/-1;display:flex;align-items:center;justify-content:space-between;gap:10px;margin-bottom:9px}.dt th small{font-weight:400;font-size:13.5px;color:var(--leise)}
.dt a{display:inline-flex;align-items:center;gap:8px;min-height:44px;padding:0 12px;border:1px solid var(--rahmen);background:light-dark(#f1f4fb,#16284c);color:var(--titel);font-size:15px;font-weight:700;line-height:1.2;text-decoration:none;white-space:nowrap}.dt a svg{flex:none;width:12px;height:12px}.dt a:active{background:var(--flaeche)}.dt a:focus-visible{outline:2px solid var(--balken);outline-offset:2px}
.dt td{padding:0;font-size:16px;line-height:1.3;text-align:end;white-space:nowrap}.dt td:nth-child(2){text-align:start}.dt td:nth-child(2) b{font-size:18px;line-height:1.15;color:var(--titel)}.dt .min,.dt .nix,.dt .stufe{color:var(--leise)}.dt .nix{font-style:normal}.dt .stufe{font-size:13.5px}
.sb-b{position:relative;display:block;height:6px;margin-top:5px;background:light-dark(#e9eef7,#22365c)}.sb-b i{position:absolute;inset:0 auto 0 0;background:var(--balken)}.sb-b i:first-child{opacity:.4}
@media(max-width:345px){.dt tr{gap:0 4px}.dt thead th{font-size:12px}.dt td{font-size:14.5px}.dt .stufe{font-size:12.5px}}
@media(min-width:760px){.dt tr{grid-template-columns:minmax(290px,2.5fr) 2fr 1.2fr .9fr .9fr .9fr;gap:0 18px;align-items:center}.dt thead{top:54px}.dt thead th{font-size:15px;padding:12px 0 10px}.dt thead th:first-child{display:block;text-align:start}.dt thead small{font-size:13px}.dt .g th{padding:32px 0 10px;font-size:17px}
.dt tbody tr:not(.g){padding:9px 0}.dt tbody tr:not(.g) th{grid-column:auto;justify-content:flex-start;gap:14px;margin:0}.dt a{width:144px;justify-content:space-between}.dt td{font-size:17px}.dt td:nth-child(2) b{font-size:19px}.dt .stufe{font-size:15px}}
@media(min-width:1000px){.dt td:nth-child(2){display:grid;grid-template-columns:66px 1fr;align-items:center;gap:8px}.sb-b{height:10px;margin:0}}
@media(hover:hover){.dt tbody tr:not(.g):hover{background:light-dark(#f7f9fd,#12213f)}.dt a:hover{background:var(--flaeche);border-color:var(--titel)}}`;
