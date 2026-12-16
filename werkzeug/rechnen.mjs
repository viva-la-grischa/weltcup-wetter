// Berechnet die Prognose aus Modelldaten und früheren Vergleichstagen. Keine Netzwerkzugriffe.
export const MOD = { ECMWF: 'ecmwf_ifs025', GFS: 'gfs_seamless', ICON: 'icon_seamless', GEM: 'gem_seamless', UKMO: 'ukmo_seamless' };
const ENS = { ECMWF: /ecmwf/, GFS: /gfs|gefs/, ICON: /icon/ };
export const STATIONEN = [
  { id: '600069', name: 'Mast 17', hoehe: 2586, modell: 2600 },
  { id: '600070', name: 'Mast 10', hoehe: 2371, modell: 2600 },
  { id: '600071', name: 'Salastrains', hoehe: 2000, modell: 2000 },
];
const NAMEN = Object.keys(MOD);
const sum = a => a.reduce((x, y) => x + y, 0), mean = a => sum(a) / a.length;
export const tagPlus = (d, n) => new Date(Date.parse(d) + n * 864e5).toISOString().slice(0, 10);
const winter = d => +d.slice(0, 4) + (d.slice(5, 7) >= '11' ? 1 : 0);
const ende = (d, h) => h == 24 ? tagPlus(d, 1) + 'T00:00' : `${d}T${String(h).padStart(2, '0')}:00`;
// Zeitfenster eines Renntags { datum, von, bis }
const FENSTER = {
  nacht: ({ datum: d }) => [tagPlus(d, -1) + 'T18:00', d + 'T07:00'],
  rennen: r => [ende(r.datum, r.von), ende(r.datum, r.bis)],
  tag: ({ datum: d }) => [tagPlus(d, -1) + 'T23:59', d + 'T23:00'],
  hn: ({ datum: d }) => [tagPlus(d, -1) + 'T07:00', d + 'T07:00'],
  rest: ({ datum: d }) => [d + 'T07:00', tagPlus(d, 1) + 'T00:00'],
};
const ART = { schnee: ['snowfall', sum], boee: ['wind_gusts_10m', a => Math.max(...a)], temp: ['temperature_2m', mean], wolken: ['cloud_cover', mean] };
const sort = a => a.slice().sort((x, y) => x - y);
const wt = ['Sonntag', 'Montag', 'Dienstag', 'Mittwoch', 'Donnerstag', 'Freitag', 'Samstag'];
export const wochentag = d => wt[new Date(d + 'T12:00:00Z').getUTCDay()];

function index(h, [a, b]) { const r = []; h.time.forEach((t, i) => { if (t > a && t <= b) r.push(i); }); return r; }
const reihe = (h, k, I) => { const v = I.map(i => h[k]?.[i]); return v.length && v.every(x => x != null) ? v : null; };

// Wert je Modell: Mittel der Ensemble-Läufe, sonst Hauptlauf
function jeModell(ens, det, art, f, d, nurHaupt) {
  const [vn, fn] = ART[art], r = {}, w = FENSTER[f](d);
  for (const m of NAMEN) {
    let x = null;
    if (ENS[m] && !nurHaupt && ens) {
      const I = index(ens, w);
      const L = Object.keys(ens).filter(k => k.startsWith(vn) && ENS[m].test(k)).map(k => reihe(ens, k, I)).filter(Boolean).map(fn);
      if (L.length > 5) x = { v: mean(L), laeufe: L.length };
    }
    if (!x) { const v = reihe(det, `${vn}_${MOD[m]}`, index(det, w)); if (v) x = { v: fn(v), laeufe: 1 }; }
    r[m] = x;
  }
  const A = Object.values(r).filter(Boolean).map(x => x.v);
  return { je: r, mittel: A.length ? mean(A) : null, n: A.length };
}

const ols = P => {
  const a = mean(P.map(p => p[1])), b = mean(P.map(p => p[0])), s = sum(P.map(p => (p[1] - a) ** 2));
  const k = s ? sum(P.map(p => (p[1] - a) * (p[0] - b))) / s : 0;
  return [b - k * a, k];
};

// Abgleich mit der Station: lineare Korrektur je Modell, Bereich aus Abweichungen fremder Winter
function abgleich(H, st, art, lead, cur) {
  const F = H.fc[lead][st.modell][art], ob = H.obs[st.id][art];
  const R = H.tage.map((d, i) => ({ d, o: ob[i], f: F[i] })).filter(r => r.o != null);
  const use = NAMEN.map((m, i) => i).filter(i => cur.je[NAMEN[i]] && R.filter(r => r.f[i] != null).length >= 30);
  if (!use.length) return null;
  const cor = mean(use.map(i => { const [a, b] = ols(R.filter(r => r.f[i] != null).map(r => [r.o, r.f[i]])); return a + b * cur.je[NAMEN[i]].v; }));
  const C = {};
  for (const w of new Set(R.map(r => winter(r.d)))) {
    C[w] = {};
    for (const i of use) { const P = R.filter(x => winter(x.d) != w && x.f[i] != null).map(x => [x.o, x.f[i]]); if (P.length >= 30) C[w][i] = ols(P); }
  }
  const E = [];
  for (const r of R) {
    const ok = use.filter(i => r.f[i] != null && C[winter(r.d)][i]);
    if (ok.length < Math.min(2, use.length)) continue;
    E.push(r.o - mean(ok.map(i => C[winter(r.d)][i][0] + C[winter(r.d)][i][1] * r.f[i])));
  }
  const q = sort(E), at = p => q[Math.floor(p * (q.length - 1))];
  return { modell: cur.mittel, prognose: cor, von: cor + at(.1), bis: cor + at(.9), tage: E.length };
}

// Neuschnee 24 h bis 07 Uhr: Messungen an der Valetta bei ähnlicher Prognose
function neuschnee(H, lead, cur) {
  const R = H.tage.map((d, i) => { const f = H.fc[lead][2600].hn[i].filter(x => x != null); return { f: f.length >= 3 ? mean(f) * .7 : null, o: H.hn[i] }; }).filter(r => r.f != null && r.o != null);
  let S = R.filter(r => r.f >= cur.mittel * .5 && r.f <= cur.mittel * 2);
  if (S.length < 10) S = R.slice().sort((a, b) => Math.abs(a.f - cur.mittel) - Math.abs(b.f - cur.mittel)).slice(0, 25);
  const o = sort(S.map(r => r.o)), q = p => o[Math.round(p * (o.length - 1))], P = z => Math.round(o.filter(x => x >= z).length / o.length * 100);
  return { modell: cur.mittel, modelle: cur.n, prognose: mean(o), median: q(.5), q25: q(.25), q75: q(.75), p5: P(5), p10: P(10), faelle: o.length };
}

// Faktor Messung zu Modell beim Neuschnee (Valetta, Tage mit mindestens 1 cm im Modell), wie bei neuschnee
function schneeFaktor(H, lead) {
  const R = H.tage.map((d, i) => { const f = H.fc[lead][2600].hn[i].filter(x => x != null); return { f: f.length >= 3 ? mean(f) : null, o: H.hn[i] }; }).filter(r => r.f != null && r.o != null && r.f >= 1);
  return R.length >= 20 ? sum(R.map(r => r.o)) / sum(R.map(r => r.f)) : null;
}

// Sicht: Anteil der Zeit mit gesättigter Luft an den 25 ähnlichsten Tagen
function sicht(H, st, lead, det, d) {
  const I = index(det, FENSTER.rennen(d));
  const F = H.fc[lead][st.modell], ob = H.obs[st.id].nebel;
  // nur Modelle, die für diesen Vorlauf genug Vergleichswerte haben (wie bei abgleich)
  const da = i => ob.filter((o, k) => o != null && F.rf[k][i] != null && F.mm[k][i] != null).length >= 30;
  const now = NAMEN.map((m, i) => ({ i, rf: reihe(det, `relative_humidity_2m_${MOD[m]}`, I), mm: reihe(det, `precipitation_${MOD[m]}`, I) })).filter(x => x.rf && x.mm && da(x.i));
  if (!now.length) return null;
  const R = H.tage.map((t, k) => {
    if (ob[k] == null || !now.every(x => F.rf[k][x.i] != null && F.mm[k][x.i] != null)) return null;
    return { o: ob[k], f: [mean(now.map(x => F.rf[k][x.i])), Math.sqrt(mean(now.map(x => F.mm[k][x.i])))] };
  }).filter(Boolean);
  if (R.length < 30) return null;
  const sd = [0, 1].map(i => { const a = mean(R.map(r => r.f[i])); return Math.sqrt(mean(R.map(r => (r.f[i] - a) ** 2))) || 1; });
  const f = [mean(now.map(x => mean(x.rf))), Math.sqrt(mean(now.map(x => sum(x.mm))))];
  const A = R.map(r => [Math.hypot((r.f[0] - f[0]) / sd[0], (r.f[1] - f[1]) / sd[1]), r.o]).sort((a, b) => a[0] - b[0]).slice(0, 25).map(x => x[1]);
  const s = sort(A), r5 = x => Math.round(x * 20) * 5;
  return { roh: mean(A) * 100, prognose: r5(mean(A)), von: r5(s[2]), bis: r5(s[22]), tage: R.length };
}

// Luftfeuchte auf Pistenhöhe, zwischen den Druckflächen interpoliert
function feuchte(det, z, d) {
  const PL = [850, 800, 750, 700], I = index(det, FENSTER.rennen(d)), je = {};
  for (const m of NAMEN) {
    const v = I.map(i => {
      const L = PL.map(p => [det[`geopotential_height_${p}hPa_${MOD[m]}`]?.[i], det[`relative_humidity_${p}hPa_${MOD[m]}`]?.[i]]).filter(a => a[0] != null && a[1] != null);
      for (let k = 1; k < L.length; k++) if (L[k - 1][0] <= z && L[k][0] >= z) return L[k - 1][1] + (L[k][1] - L[k - 1][1]) * (z - L[k - 1][0]) / (L[k][0] - L[k - 1][0]);
      return null;
    });
    je[m] = v.length && v.every(x => x != null) ? { v: mean(v) } : null;
  }
  const A = Object.values(je).filter(Boolean).map(x => x.v);
  return { je, mittel: A.length ? mean(A) : null, n: A.length };
}

function stundenwerte(ens, det, d) {
  return [...Array(24)].map((_, h) => {
    const t = h == 23 ? tagPlus(d, 1) + 'T00:00' : `${d}T${String(h + 1).padStart(2, '0')}:00`, r = {};
    for (const m of NAMEN) {
      let v = null;
      if (ENS[m] && ens) {
        const i = ens.time.indexOf(t), K = Object.keys(ens).filter(k => k.startsWith('snowfall') && ENS[m].test(k)), a = K.map(k => ens[k][i]).filter(x => x != null);
        if (a.length && a.length >= K.length * .8) v = mean(a);
      }
      if (v == null) v = det[`snowfall_${MOD[m]}`]?.[det.time.indexOf(t)] ?? null;
      if (v != null) r[m] = v;
    }
    return r;
  });
}

const hh = h => String(h).padStart(2, '0');
function stunden(E, D, renntage, kf) {
  const rennen = renntage.map(r => r.datum), tag = d => renntage.find(r => r.datum == d), schluss = d => (renntage.find(r => r.datum >= d) ?? renntage.at(-1)).bis;
  const T = [tagPlus(rennen[0], -1)]; for (let d = rennen[0]; d <= rennen.at(-1); d = tagPlus(d, 1)) T.push(d);
  const lauf = { mittel: null, h2600: null, h2000: null };
  const erst = {};
  const out = T.map(d => {
    const a = stundenwerte(E[2600], D[2600], d), b = stundenwerte(E[2000], D[2000], d);
    const mm = r => Object.keys(r).length ? mean(Object.values(r)) : null;
    const h2600 = a.map(mm), h2000 = b.map(mm), k = kf(d), mittel = h2600.map(x => x == null ? null : x * k);
    const summe = {};
    for (const [k, v] of Object.entries({ mittel, h2600, h2000 })) summe[k] = v.map((x, h) => {
      if (h ? h == schluss(d) : schluss(tagPlus(d, -1)) == 24) lauf[k] = null;
      if (lauf[k] == null && x != null && x >= .05) lauf[k] = 0;
      if (lauf[k] == null || x == null) return null;
      return lauf[k] += x;
    });
    for (const m of NAMEN) a.forEach((r, h) => { if (!erst[m] && r[m] != null && b[h][m] != null && (r[m] + b[h][m]) / 2 >= .1) erst[m] = [d, h]; });
    return { datum: d, name: wochentag(d), faktor: k, rennen: rennen.includes(d), von: tag(d)?.von, bis: tag(d)?.bis, mittel, h2600, h2000, summe };
  });
  let vorher = false;
  for (const t of out) {
    const first = t.mittel.findIndex(x => x != null && x >= .1), max = Math.max(0, ...t.mittel.filter(x => x != null));
    t.titel = first < 0 ? 'Kein nennenswerter Schneefall' : first == 0 ? (vorher || t !== out[0] ? 'Schneit schon um Mitternacht' : 'Schneit seit der Nacht') : `Beginn gegen ${hh(first)} Uhr`;
    t.beginn = first < 0 ? null : first;
    let best = null; for (let h = 0; h + 3 <= 24; h++) { const v = t.mittel.slice(h, h + 3); if (v.every(x => x != null) && (!best || mean(v) > best.v + 1e-9)) best = { h, v: mean(v) }; }
    t.staerkste = best && max >= .1 ? { von: best.h, bis: best.h + 3, v: best.v } : null;
    vorher = t.mittel[23] != null && t.mittel[23] >= .1;
  }
  return { tage: out, beginnJeModell: Object.fromEntries(Object.entries(erst).map(([m, [d, h]]) => [m, { datum: d, stunde: h }])) };
}

const de = (x, n = 0) => (Math.round(x * 10 ** n) / 10 ** n || 0).toFixed(n).replace('.', ',').replace('-', '−');
function texte(R, S, klima) {
  const b = R.map(r => r.boee.mittel), bm = b.indexOf(Math.max(...b)), t = {};
  const d17 = mean(R.map(r => r.boee.st['600069'].prognose - r.boee.st['600069'].modell)), dS = mean(R.map(r => r.boee.st['600071'].prognose - r.boee.st['600071'].modell));
  const vgl = x => x > 2 ? 'stärker als im Modell' : x < -2 ? 'schwächer als im Modell' : 'etwa wie im Modell';
  t.wind = (R.length == 1 ? `Die stärkste Böe liegt bei rund ${de(b[0])} km/h.` : Math.max(...b) - Math.min(...b) <= 3 ? 'An allen Renntagen ist er ähnlich stark.' : `Am ${R[bm].nt} ist er am stärksten.`) + ` Bei Mast 17 bläst es ${vgl(d17)}, bei Salastrains ${vgl(dS)}.`;
  const e = S.tage.find(x => x.beginn != null), s = R.map(r => r.schnee.mittel), sm = s.indexOf(Math.max(...s));
  t.schnee = (e ? (e.beginn == 0 ? `Am ${e.name} schneit es schon um Mitternacht.` : `Er beginnt voraussichtlich am ${e.name} gegen ${hh(e.beginn)} Uhr.`) : 'Es ist kein nennenswerter Schneefall in Sicht.') + (s[sm] >= .3 ? R.length == 1 ? ` Im Rennfenster fallen rund ${de(s[0], 1)} cm.` : ` Im Rennfenster fällt am ${R[sm].nt} am meisten Schnee.` : (R.length == 1 ? ' Im Rennfenster bleibt es praktisch trocken.' : ' In den Rennfenstern bleibt es praktisch trocken.'));
  const dt = mean(R.flatMap(r => Object.values(r.temp.st).map(x => x.prognose - x.modell))), w = R.reduce((a, r) => r.temp.mittel > a.temp.mittel ? r : a), k = R.reduce((a, r) => r.temp.mittel < a.temp.mittel ? r : a);
  t.temperatur = (dt > .7 ? 'Es wird milder als im Modell.' : dt < -.7 ? 'Es wird kälter als im Modell.' : 'Es wird etwa so warm wie im Modell.') + (R.length == 1 ? '' : ` Am mildesten ist es am ${w.nt}, am kältesten am ${k.nt}.`);
  const c = mean(R.map(r => r.wolken)), n = mean(R.map(r => r.sicht.mittelRoh)), q = n / klima;
  t.sicht = (c >= 75 ? 'Meist bedeckt' : c >= 45 ? 'Teilweise bewölkt' : 'Meist wenig Wolken') + (n >= 10 ? ', mit zeitweisem Nebel zwischen 2600 und 2000 m.' : ', Nebel ist selten.') + ` An einem üblichen Wintertag liegt die Piste ${de(klima)} % der Zeit im Nebel${q >= 1.3 ? `, jetzt sind es rund ${de(n / 5) * 5} %` : ''}.`;
  return t;
}

// rennen: [{ datum, von, bis }], historien: dazu passende Vergleichswerte je Renntag
export function rechnen({ ens, det, historien, rennen, heute }) {
  const klima = mean(historien.map(H => mean(STATIONEN.map(s => mean(H.obs[s.id].nebel.filter(x => x != null)))))) * 100;
  const doppelt = new Set(rennen.map(r => wochentag(r.datum))).size < rennen.length;
  const R = rennen.map((rt, ri) => {
    const d = rt.datum, H = historien[ri];
    const lead = Math.round((Date.parse(d) - Date.parse(heute)) / 864e5), l = Math.max(0, Math.min(7, lead)), hoch = (a, f) => {
      const x = jeModell(ens[2600], det[2600], a, f, rt), y = jeModell(ens[2000], det[2000], a, f, rt);
      return { h2600: x, h2000: y, mittel: x.mittel == null || y.mittel == null ? null : (x.mittel + y.mittel) / 2 };
    };
    const M = { rest: hoch('schnee', 'rest'), nacht: hoch('schnee', 'nacht'), rennen: hoch('schnee', 'rennen'), tag: hoch('schnee', 'tag'), boee: hoch('boee', 'rennen'), temp: hoch('temp', 'rennen') };
    const f1 = feuchte(det[2600], 2600, rt), f2 = feuchte(det[2600], 2000, rt);
    M.feuchte = { h2600: f1, h2000: f2, mittel: f1.mittel == null ? null : (f1.mittel + f2.mittel) / 2 };
    const st = fn => { const o = Object.fromEntries(STATIONEN.map(s => [s.id, fn(s)])); return o; }, mit = (o, k) => mean(Object.values(o).filter(Boolean).map(x => x[k]));
    const boee = st(s => abgleich(H, s, 'boee', l, jeModell(null, det[s.modell], 'boee', 'rennen', rt, true)));
    const temp = st(s => abgleich(H, s, 'temp', l, jeModell(ens[s.modell], det[s.modell], 'temp', 'rennen', rt)));
    const si = st(s => sicht(H, s, l, det[2600], rt));
    const I = index(det[2600], FENSTER.rennen(rt)), vis = {};
    for (const m of NAMEN) { const v = reihe(det[2600], `visibility_${MOD[m]}`, I); if (v) vis[m] = [Math.min(...v), Math.max(...v)]; }
    return {
      datum: d, von: rt.von, bis: rt.bis, name: wochentag(d), nt: doppelt ? `${wochentag(d)} (${+d.slice(8)}.${+d.slice(5, 7)}.)` : wochentag(d), kurz: wochentag(d).slice(0, 2) + (doppelt ? ' ' + +d.slice(8) + '.' : ''), lead,
      boee: { mittel: mit(boee, 'prognose'), modell: mit(boee, 'modell'), st: boee }, temp: { mittel: mit(temp, 'prognose'), modell: mit(temp, 'modell'), st: temp },
      neuschnee: neuschnee(H, l, jeModell(ens[2600], det[2600], 'schnee', 'hn', rt)),
      schnee: { h2600: M.rennen.h2600.mittel, h2000: M.rennen.h2000.mittel, mittel: M.rennen.mittel },
      schneeTag: { h2600: M.rest.h2600.mittel, h2000: M.rest.h2000.mittel },
      sicht: { mittelRoh: mit(si, 'roh'), mittel: Math.round(mit(si, 'roh') / 5) * 5, st: si }, wolken: jeModell(ens[2600], det[2600], 'wolken', 'rennen', rt).mittel, modelle: M, sichtweite: vis,
    };
  });
  // Alle Schneezahlen aus denselben Stundenwerten (Modelle 2600 m, mit der Valetta abgeglichen), damit sie sich zusammenzählen
  const kf = d => { const i = Math.max(0, rennen.findIndex(x => x.datum >= d)), l = Math.max(0, Math.min(7, Math.round((Date.parse(d) - Date.parse(heute)) / 864e5))); return schneeFaktor(historien[i], l) ?? 1; };
  const S = stunden(ens, det, rennen, kf), tg = d => S.tage.find(t => t.datum == d);
  const sm = (t, a, b) => { const v = t?.mittel.slice(a, b).filter(x => x != null) ?? []; return v.length ? sum(v) : null; };
  for (const r of R) {
    const t = tg(r.datum), v = tg(tagPlus(r.datum, -1)), a = sm(v, 7, 24), b = sm(t, 0, 7);
    r.schnee.mittel = sm(t, r.von, r.bis);
    Object.assign(r.schneeTag, { prognose: sm(t, 7, 24), faktor: t.faktor });
    r.neuschnee.prognose = a == null && b == null ? null : (a ?? 0) + (b ?? 0);
    const n1 = sm(v, 18, 24), n2 = b;
    r.schneePrognose = { tag: sm(t, 0, 24), nacht: n1 == null && n2 == null ? null : (n1 ?? 0) + (n2 ?? 0), rennen: r.schnee.mittel };
  }
  const fehlt = R.filter(r => [r.boee.mittel, r.temp.mittel, r.neuschnee.prognose, r.schnee.mittel, r.sicht.mittel, ...Object.values(r.boee.st), ...Object.values(r.temp.st)].some(v => v == null || Number.isNaN(v)));
  if (fehlt.length) throw Object.assign(new Error(`Für ${fehlt.map(r => `${r.name}, ${r.datum.split('-').reverse().join('.')}`).join(' und ')} liefern die Wettermodelle noch keine vollständigen Daten.`), { unvollstaendig: true });
  const zeigen = S.tage.filter((t, i) => !i || t.rennen), erster = S.tage.find(t => t.beginn != null)?.datum;
  return { heute, rennen: R, stunden: { ...S, tage: zeigen, erster }, klimaNebel: klima, texte: texte(R, S, klima) };
}
