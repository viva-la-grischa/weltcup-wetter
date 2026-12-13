// Gemeinsame Formate und Texte für Webseite und PDF
import { STATIONEN, MOD, wochentag } from './rechnen.mjs';
export const ST = STATIONEN, MN = Object.keys(MOD);
export const SF = { 600069: '#1f5fa8', 600070: '#d9731a', 600071: '#178a74' };
export const MF = { ECMWF: '#1f5fa8', GFS: '#d9731a', ICON: '#178a74', GEM: '#a0479b', UKMO: '#8a7a1f' };
export const mean = a => a.reduce((x, y) => x + y, 0) / a.length;
export const z = (x, n = 0) => x == null || Number.isNaN(x) ? '–' : ((Math.round(x * 10 ** n) / 10 ** n) || 0).toFixed(n).replace('.', ',').replace('-', '−');
export const z1 = x => z(x, 1);
export const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
export const hh = h => String(h).padStart(2, '0');
export const dm = d => `${+d.slice(8)}.${+d.slice(5, 7)}.`, dmj = d => `${d.slice(8)}.${d.slice(5, 7)}.${d.slice(0, 4)}`;
export const zeitraum = R => {
  const t = R.map(r => r.datum), e = t.at(-1), gleich = t.every(d => d.slice(0, 7) == e.slice(0, 7));
  if (t.length == 1) return dmj(e);
  if (!gleich) return t.slice(0, -1).map(dm).join(', ') + ' und ' + dmj(e);
  return t.every((d, i) => !i || Date.parse(d) - Date.parse(t[i - 1]) == 864e5) ? `${+t[0].slice(8)}.–${dmj(e)}` : t.slice(0, -1).map(d => +d.slice(8) + '.').join(', ') + ' und ' + dmj(e);
};
// Rennfenster: ein Text, wenn alle Tage gleich sind, sonst je Tag
export const zeit = r => `${hh(r.von)}–${hh(r.bis)}`;
export const einheitlich = R => R.every(r => r.von == R[0].von && r.bis == R[0].bis);
export const fensterLang = R => (einheitlich(R) ? zeit(R[0]) : R.map(r => `${r.kurz} ${zeit(r)}`).join(', ')) + ' Uhr';
export const fensterKurz = R => einheitlich(R) ? zeit(R[0]) + ' Uhr' : 'Rennfenster';
export const vonBis = (a, b, n = 1) => z(a, n) == z(b, n) ? `rund ${z(a, n)}` : `${z(a, n)} bis ${z(b, n)}`;
const liste = a => a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' und ' + a.at(-1);

export function stundenText(t, B, erster) {
  const s = [];
  if (t.staerkste) {
    const v = t.mittel.slice(t.staerkste.von, t.staerkste.bis);
    s.push(`Am stärksten von ${hh(t.staerkste.von)} bis ${hh(t.staerkste.bis)} Uhr, mit ${vonBis(Math.min(...v), Math.max(...v))} cm pro Stunde.`);
  }
  if (erster) {
    const L = Object.values(B).sort((a, b) => (a.datum + hh(a.stunde)).localeCompare(b.datum + hh(b.stunde))), k = x => `${wochentag(x.datum)} ${hh(x.stunde)} Uhr`;
    if (L.length > 1) s.push(`Je nach Modell beginnt es zwischen ${k(L[0])} und ${k(L.at(-1))}.`);
  }
  return s.join(' ');
}

const zahlen = s => (String(s).replace(/−/g, '-').match(/-?\d+(?:,\d+)?/g) || []).map(x => +x.replace(',', '.'));
// Stand der automatisch geholten Dienste
export const dienstStand = D => D.meteoschweiz == D.wetteralarm ? `MeteoSchweiz und Wetter-Alarm: Stand ${dmj(D.meteoschweiz)}` : `MeteoSchweiz: Stand ${dmj(D.meteoschweiz)}, Wetter-Alarm: Stand ${dmj(D.wetteralarm)}`;
export function dienstTexte(Q, R) {
  const d = R[0].datum, w = i => Q.filter(q => q.tage[d]).flatMap(q => /mm|Stufe/.test(q.tage[d][i]) ? [] : zahlen(q.tage[d][i].replace('–', ' ')));
  const sch = w(0), bo = w(3), so = R.map(r => Q.flatMap(q => q.tage[r.datum] ? zahlen(q.tage[r.datum][4]) : []));
  const tmax = R.map(r => mean(Q.filter(q => q.tage[r.datum]).map(q => zahlen(q.tage[r.datum][1])[0]).filter(x => x != null)));
  const k = tmax.indexOf(Math.min(...tmax.filter(x => !Number.isNaN(x))));
  return {
    schnee: sch.length ? `Für den ${R[0].nt} reichen die Angaben von ${vonBis(Math.min(...sch), Math.max(...sch), 0)} cm.` : 'Keine Angaben.',
    temperatur: k >= 0 ? `${R.length == 1 ? `Im Schnitt der Dienste wird es höchstens ${z(tmax[k])} °C warm.` : `Im Schnitt der Dienste ist es am ${R[k].nt} am kältesten, mit höchstens ${z(tmax[k])} °C.`}` : 'Keine Angaben.',
    wind: bo.length ? `Für den ${R[0].nt} nennen die Dienste Böen von ${vonBis(Math.min(...bo), Math.max(...bo), 0)} km/h. Unsere Prognose liegt im Rennfenster bei ${z(R[0].boee.mittel)} km/h.` : 'Keine Angaben zu Böen.',
    sicht: so.every(x => !x.length) ? 'Keine der Webseiten nennt eine Sichtweite.' : 'Keine der Webseiten nennt eine Sichtweite. Als Hinweis dienen die Sonnenstunden: ' + liste(R.map((r, i) => `${r.nt} ${so[i].length ? vonBis(Math.min(...so[i]), Math.max(...so[i]), 0).replace('rund ', '') : '–'}`)) + '.',
  };
}

export function sichtweite(R) {
  const km = m => m >= 1000 ? z(m / 1000) + ' km' : z(m / 10) * 10 + ' m';
  return MN.map(m => {
    const T = R.filter(r => r.sichtweite[m]);
    return T.length ? `${m}: ` + T.map(r => { const [a, b] = r.sichtweite[m]; return `${r.nt} ${km(a) == km(b) ? km(a) : km(a) + ' bis ' + km(b)}`; }).join(', ') : null;
  }).filter(Boolean);
}
