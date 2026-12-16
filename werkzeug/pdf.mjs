// PDF-Vorlage: A4 quer, fünf Seiten
import { ST, MN, SF, MF, z, z1, esc, hh, dm, dmj, zeitraum, fensterLang, fensterKurz, einheitlich, zeit, stundenText, dienstTexte, dienstStand, sichtweite } from './teile.mjs';

export function pdfHtml(X, kopf, css) {
  const R = X.rennen, N = R.length, T = X.texte, FL = fensterLang(R), FS = einheitlich(R) ? FL : 'je Tag, siehe Seite 1', FK = fensterKurz(R), gleich = einheitlich(R);
  const txt = (x, y, s, c, a = 'middle') => `<text x="${x}" y="${y}" text-anchor="${a}" class="${c}">${s}</text>`;
  const li = (x1, y1, x2, y2, c, w = .8) => `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${c}" stroke-width="${w}"/>`;
  const head = (t, s, n) => `<header><div><h1>${t}</h1><p>${s}</p></div><div class="pg"><b>Stand ${dmj(X.heute)}</b><br>Corviglia, ${zeitraum(R)}<br>Seite ${n} von 5</div></header>`;
  const cols = a => `<div class="cols">${a.map(([h, t]) => `<div><h2>${h}</h2><p>${t}</p></div>`).join('')}</div>`;
  const leg = a => `<p class="leg">${a.map(([c, n]) => `<i style="background:${c}"></i>${n}`).join('')}</p>`, foot = t => `<p class="foot">${t}</p>`;
  const stufe = m => [1, 2, 4, 5, 10, 20, 25, 50].find(s => m / s <= 5) || 100;

  // Seite 1: Übersicht
  const big = (n, u, s) => `<td><div class="big">${n}<small>${u}</small></div><div class="subs">${s}</div></td>`;
  const row = (t, u, f) => `<tr><th>${t}<span>${u}</span></th>${R.map(f).join('')}</tr>`;
  const st = (o, u = '') => ST.map(s => { const x = o.st[s.id]; return `<span><i style="background:${SF[s.id]}"></i>${s.name} ${x ? z(x.prognose) + u : '–'}<b class="br">${x ? `${z(x.von)} bis ${z(x.bis)}${u}` : '–'}</b></span>`; }).join('');
  const p1 = head('Wetterprognose Skiweltcup St. Moritz', `Rennfenster ${FL} | Basis: Mast 17, Mast 10 und Salastrains`, 1) +
    `<table class="mx"><tr class="hd"><td></td>${R.map(r => `<td><b>${r.name}</b> ${dm(r.datum)}${gleich ? '' : `<span>${zeit(r)} Uhr</span>`}</td>`).join('')}</tr>` +
    row('Stärkste Böe', `${FK}, Mittel der Stationen<br>Fett: Bereich an 8 von 10 Tagen`, r => big(z(r.boee.mittel), 'km/h', st(r.boee))) +
    row('Temperatur', `${FK}, Mittel der Stationen<br>Fett: Bereich an 8 von 10 Tagen`, r => big(z(r.temp.mittel), '°C', st(r.temp, '°'))) +
    row('Neuschnee bis 07 Uhr', '24 Stunden, rund 2500 m', r => big(z(r.neuschnee.prognose), 'cm', `<span>mindestens 5 cm: <b>${r.neuschnee.p5} %</b></span><span>mindestens 10 cm: <b>${r.neuschnee.p10} %</b></span>`)) +
    row('Neuschnee im Rennfenster', `${FK}, rund 2500 m`, r => big(z1(r.schnee.mittel), 'cm', `<span>Modelle 2600 m: <b>${z1(r.schnee.h2600)}</b></span><span>Modelle 2000 m: <b>${z1(r.schnee.h2000)}</b></span>`)) +
    row('Neuschnee am Renntag', '07–24 Uhr, rund 2500 m', r => big(z(r.schneeTag?.prognose), 'cm', `<span>Modelle 2600 m: <b>${z1(r.schneeTag?.h2600)}</b></span><span>Modelle 2000 m: <b>${z1(r.schneeTag?.h2000)}</b></span>`)) +
    row('Sicht', `${FK}, Zeit mit Nebel auf der Piste`, r => big(z(r.sicht.mittel), '% der Zeit Nebel', ST.map(s => `<span><i style="background:${SF[s.id]}"></i>${s.name} <b>${z(r.sicht.st[s.id]?.prognose)}</b></span>`).join(''))) + '</table>' +
    cols([['Wind', T.wind], ['Schnee', T.schnee], ['Temperatur', T.temperatur], ['Sicht', T.sicht]]) +
    foot(`Neuschnee: Durchschnitt der Modelle auf 2600 m, mit dem Verhältnis von Messung zu Modell an der SLF-Station Valetta hochgerechnet; die Stundenwerte auf Seite 2 ergeben zusammengezählt dieselben Zahlen. Mindestens 5 und 10 cm: Messungen an der Valetta bei ähnlichen früheren Prognosen (${R.map(r => `${r.nt} ${r.neuschnee.faelle} Fälle`).join(', ')}). Sicht: grobe Schätzung aus der Luftfeuchte der Stationen an ähnlichen früheren Tagen, auf 5 % gerundet. Keine amtliche Prognose.`);

  // Seite 2: Schneefall pro Stunde
  const mx = Math.max(1, Math.ceil(Math.max(...X.stunden.tage.flatMap(t => t.mittel.filter(v => v != null)))));
  const erster = X.stunden.tage.find(t => t.datum == X.stunden.erster);
  const strip = t => {
    const w = 790, H = 106, L = 34, B = 76, O = 12, bw = (w - L) / 24; let o = '';
    if (t.rennen) o += `<rect x="${L + t.von * bw}" y="0" width="${(t.bis - t.von) * bw}" height="${B}" rx="4" fill="#e6eef8"/>`;
    for (const g of [0, mx / 2, mx]) { const y = B - (B - O) * g / mx; o += li(L, y, w, y, g ? '#dde4ea' : '#9fb0c0') + txt(L - 5, y + 3, z(g, g % 1 ? 1 : 0), 'hx', 'end'); }
    t.mittel.forEach((v, h) => {
      const x = L + h * bw;
      if (v == null) { o += txt(x + bw / 2, B - 4, '–', 'hx'); return; }
      const k = (B - O) * v / mx;
      if (v >= .05) o += `<path d="M${x + 5} ${B}v${-Math.max(0, k - 3)}q0 ${-Math.min(3, k)} 3 ${-Math.min(3, k)}h${bw - 16}q3 0 3 ${Math.min(3, k)}v${Math.max(0, k - 3)}z" fill="${t.rennen && h >= t.von && h < t.bis ? '#1f5fa8' : '#9dbfe2'}"/>`;
      o += txt(x + bw / 2, B - (v >= .05 ? k : 0) - 3, v < .05 ? '0' : z1(v), 'hl');
    });
    for (let h = 0; h <= 24; h += 3) o += txt(L + h * bw, B + 12, hh(h), 'hx', h == 24 ? 'end' : 'middle') + li(L + h * bw, B, L + h * bw, B + 3, '#9fb0c0');
    o += txt(0, B + 26, 'Summe', 'hs', 'start');
    t.summe.mittel.forEach((c, h) => { if (c != null) o += txt(L + (h + .5) * bw, B + 26, z1(c), 'hs'); });
    if (t.rennen) o += li(L + t.bis * bw, B + 17, L + t.bis * bw, B + 29, '#1c2733', 1);
    return `<svg viewBox="0 0 ${w} ${H}">${o}</svg>`;
  };
  const p2 = head('Schneefall pro Stunde', `cm pro Stunde | Durchschnitt aller Modelle, Mittel aus 2600 und 2000 m | Dunkle Balken: Rennfenster ${FS}`, 2) +
    X.stunden.tage.map(t => `<div class="hr"><div class="ht"><h2>${t.name}, ${dmj(t.datum)}</h2><p>${stundenText(t, X.stunden.beginnJeModell, t === erster)}</p>${t.rennen && t.summe.mittel[t.bis - 1] != null ? `<p>Summe ${t.summe.mittel[t.von - 1] != null ? `bis ${hh(t.von)} Uhr: <b>${z1(t.summe.mittel[t.von - 1])} cm</b>, ` : ''}bis ${hh(t.bis)} Uhr: <b>${z1(t.summe.mittel[t.bis - 1])} cm</b></p>` : ''}</div><div class="hg">${strip(t)}</div></div>`).join('') +
    foot(`Summe: gefallener Schnee in cm bis zum Ende der jeweiligen Stunde; nach Rennende${gleich ? ` um ${hh(R[0].bis)} Uhr` : ''} (senkrechter Strich) beginnt sie für den Folgetag neu. Stundenwerte: Durchschnitt der Modelle auf 2600 m, mit der Valetta abgeglichen. Zusammengezählt ergeben sie die Schneewerte auf Seite 1 (07 Uhr am Vortag bis 07 Uhr, Rennfenster, 07 bis 24 Uhr). Als Beginn gilt die erste Stunde mit mindestens 0,1 cm, ungerundet. Die Balken sind Durchschnitte: Sie zeigen auch dann Schnee, wenn ihn nur ein Teil der Modelle rechnet. Mehrere Tage im Voraus liefern die Modelle oft nur Werte über 3 bis 6 Stunden, die gleichmässig verteilt sind; die Uhrzeiten sind entsprechend ungenau. Modelldaten: open-meteo.com.`);

  // Seite 3: Prognose je Station
  const tr = (t, u, k, mit) => ST.map((s, i) => `<tr>${i ? '' : `<td rowspan="4"><b>${t}</b><br><span>${u}</span></td>`}<td>${s.name}</td>${R.map(r => { const x = r[k].st[s.id]; return `<td class="n">${mit ? z(x?.modell) : '–'}</td><td class="n">${z(x?.prognose)}</td><td class="n rg">${x ? `${z(x.von)} bis ${z(x.bis)}` : '–'}</td>`; }).join('')}</tr>`).join('') +
    `<tr class="end"><td class="avg">Mittel</td>${R.map(r => `<td class="n avg">${mit ? z(r[k].modell) : '–'}</td><td class="n avg">${z(r[k].mittel)}</td><td class="avg"></td>`).join('')}</tr>`;
  const W = 340, H = 150, L = 22, O = 6, B = 131, dx = i => L + (W - L) * (i + .5) / N;
  const achse = (max, s) => { let o = ''; for (let k = 0; k <= max; k += s) { const y = B - (B - O) * k / max; o += li(L, y, W, y, '#dde3e9', .7) + txt(L - 4, y + 3, k, 'ax', 'end'); } return o + R.map((r, i) => txt(dx(i), H - 3, r.kurz, 'dl')).join(''); };
  const gm = Math.max(...R.flatMap(r => Object.values(r.boee.st).map(x => x?.bis || 0))), gs = stufe(gm), gM = Math.ceil(gm / gs) * gs, gy = v => B - (B - O) * Math.max(0, v) / gM;
  const g = achse(gM, gs) + R.map((r, i) => ST.map((s, j) => {
    const x = dx(i) + (N > 3 ? -36 + j * 25 : -32 + j * 30), q = r.boee.st[s.id];
    return q ? `<line x1="${x}" x2="${x}" y1="${gy(q.von)}" y2="${gy(q.bis)}" stroke="${SF[s.id]}" stroke-width="5" stroke-opacity=".3" stroke-linecap="round"/><circle cx="${x}" cy="${gy(q.prognose)}" r="3.5" fill="${SF[s.id]}"/>` + txt(x + 6, gy(q.prognose) + 3, z(q.prognose), 'v', 'start') : '';
  }).join('')).join('');
  const sm = Math.max(4, ...R.flatMap(r => [r.neuschnee.q75, r.neuschnee.modell])), ss = stufe(sm), sM = Math.ceil(sm / ss) * ss, sy = v => B - (B - O) * v / sM;
  const h = achse(sM, ss) + R.map((r, i) => {
    const q = r.neuschnee, x = dx(i);
    return `<circle cx="${x - 22}" cy="${sy(q.modell)}" r="3.5" fill="#7a8794"/>` + txt(x - 16, sy(q.modell) + 3, z1(q.modell), 'v', 'start') + `<line x1="${x + 16}" x2="${x + 16}" y1="${sy(q.q25)}" y2="${sy(q.q75)}" stroke="#123a63" stroke-width="7" stroke-opacity=".28" stroke-linecap="round"/><circle cx="${x + 16}" cy="${sy(q.median)}" r="3.5" fill="#123a63"/>` + txt(x + 23, sy(q.median) + 3, z1(q.median), 'v', 'start');
  }).join('');
  const p3 = head('Prognose je Station', `Rennfenster ${FS} | Modell = Modellmittel, Prognose = mit dem Abgleich an den Stationen, Bereich = gilt an 8 von 10 Tagen`, 3) +
    `<table class="s be"><tr><th></th><th></th>${R.map(r => `<th colspan="3">${r.name} ${dm(r.datum)}</th>`).join('')}</tr><tr><th></th><th>Station</th>${'<th class="n">Modell</th><th class="n">Prognose</th><th class="n">Bereich</th>'.repeat(N)}</tr>${tr('Stärkste Böe', 'km/h', 'boee', 1)}${tr('Temperatur', '°C', 'temp', 1)}${tr('Sicht', '% der Zeit Nebel', 'sicht', 0)}</table>
<div class="cols c3"><div><h2>Stärkste Böe im Rennfenster</h2><span class="u">km/h, Balken = Bereich an 8 von 10 Tagen</span><svg viewBox="0 0 ${W} ${H}">${g}</svg>${leg(ST.map(s => [SF[s.id], s.name]))}</div>
<div><h2>Neuschnee in 24 Stunden bis 07 Uhr</h2><span class="u">cm, rund 2500 m, Balken = mittlere Hälfte der Fälle</span><svg viewBox="0 0 ${W} ${H}">${h}</svg>${leg([['#7a8794', 'Modellmittel'], ['#123a63', 'Gemessen, Median']])}</div>
<div><h2>So wurde gerechnet</h2><ul><li>Messwerte der 3 Stationen aus ${X.tage} Wintertagen seit Januar 2024</li><li>Vergleich mit 5 Modellen, jeweils gleich viele Tage im Voraus wie jetzt</li><li>Abweichung je Station und Modell in die Prognose eingerechnet</li></ul><h2 class="t">Verlässlichkeit</h2><ul><li>Böen: An 8 von 10 Tagen lag die stärkste Böe im angegebenen Bereich</li><li>Temperatur: An 8 von 10 Tagen lag sie im angegebenen Bereich</li><li>Schnee: Die Stationen erfassen nur 17–34 % des prognostizierten Niederschlags, daher SLF-Station Valetta</li><li>Sicht: unsicher, der Bereich ist sehr breit</li></ul></div></div>` +
    foot('Messwerte: wetterwerte.metweb.ch (600069, 600070, 600071), Dezember bis Februar. Mast 17 hat grössere Lücken, unter anderem den Dezember 2025. Schnee: SLF, Station Valetta (2512 m), mit dem Modell SNOWPACK berechnet. Damalige Prognosen: open-meteo.com; für ECMWF-Böen dient die kurzfristige Prognose, weil ein Archiv mit Vorlauf fehlt. Sicht: Nebel = Luftfeuchte höchstens 3 Punkte unter dem Sättigungswert des Sensors, Mittel der 25 ähnlichsten Tage. Bei Mast 17 ist die Schätzung kaum besser als der übliche Durchschnitt.');

  // Seite 4: Modellwerte
  const G = [['Neuschnee Nacht davor', 'cm, 18–07 Uhr', 'nacht', 1], ['Neuschnee im Rennfenster', `cm, ${FK}`, 'rennen', 1], ['Stärkste Böe im Rennfenster', `km/h, ${FK}`, 'boee', 0], ['Luftfeuchte im Rennfenster', `%, ${FK}`, 'feuchte', 0]];
  const bild = ([t, u, k, n]) => {
    const W = 230, H = 112, L = 20, B = 95, m0 = Math.max(2, ...R.flatMap(r => MN.map(m => r.modelle[k].h2600.je[m]?.v || 0))), s = stufe(m0), M = Math.ceil(m0 / s) * s, y = v => B - (B - 6) * v / M; let o = '';
    for (let q = 0; q <= M; q += s) o += li(L, y(q), W, y(q), '#dde3e9', .7) + txt(L - 4, y(q) + 3, q, 'ax', 'end');
    R.forEach((r, i) => {
      const e = N > 3, cx = L + (W - L) * (i + .5) / N, d = r.modelle[k].h2600; o += txt(cx, H - 3, r.kurz, 'dl');
      MN.forEach((m, j) => { if (d.je[m]) o += `<circle cx="${cx + (e ? -22 + j * 6.5 : -24 + j * 9)}" cy="${y(d.je[m].v)}" r="2.7" fill="${MF[m]}"/>`; });
      if (d.mittel != null) o += li(cx - (e ? 26 : 29), y(d.mittel), cx + (e ? 8 : 17), y(d.mittel), '#123a63', 2) + txt(cx + (e ? 10 : 19), y(d.mittel) + 3.2, z(d.mittel, n), 'mv', 'start');
    });
    return `<div class="chart"><b>${t}</b><span>${u}</span><svg viewBox="0 0 ${W} ${H}">${o}</svg></div>`;
  };
  const tA = G.map(([t, u, k, n]) => R.map((r, i) => {
    const d = r.modelle[k].h2600;
    return `<tr class="${i == N - 1 ? 'end' : ''}">${i ? '' : `<td rowspan="${N}"><b>${t}</b><br><span>${u}</span></td>`}<td style="white-space:nowrap">${r.kurz}</td>${MN.map(m => `<td class="n">${d.je[m] ? z(d.je[m].v, n) + (k == 'boee' && m == 'ICON' ? '*' : '') : '–'}</td>`).join('')}<td class="n avg">${z(d.mittel, n)}</td><td class="n">${d.n}</td></tr>`;
  }).join('')).join('');
  const tB = [['Neuschnee ganzer Tag, cm', 'tag', 1], ['Neuschnee Nacht davor, cm', 'nacht', 1], ['Neuschnee Rennfenster, cm', 'rennen', 1], ['Stärkste Böe, km/h', 'boee', 0], ['Temperatur, °C', 'temp', 1], ['Luftfeuchte, %', 'feuchte', 0]].map(([t, k, n]) => `<tr><td><b>${t}</b></td>${R.map(r => { const d = r.modelle[k]; return `<td class="n">${z(d.h2600.mittel, n)}</td><td class="n">${z(d.h2000.mittel, n)}</td><td class="n avg">${z(['tag', 'nacht', 'rennen'].includes(k) ? r.schneePrognose[k] : d.mittel, n)}${['tag', 'nacht', 'rennen'].includes(k) ? '**' : ''}</td>`; }).join('')}</tr>`).join('');
  const lf = { ECMWF: '51 Läufe', GFS: '31 Läufe', ICON: '40 Läufe', GEM: 'Hauptlauf', UKMO: 'Hauptlauf' }, sw = sichtweite(R);
  const p4 = head('Grundlage: Modellwerte', `Rennfenster ${FS} | Alle fünf Modelle und ihr Durchschnitt, vor dem Abgleich mit den Stationen`, 4) +
    `<section><h2>Modelle und Durchschnitt auf 2600 m</h2><div class="charts">${G.slice(0, 3).map(bild).join('')}</div><p class="leg">${MN.map(m => `<i style="background:${MF[m]}"></i>${m}`).join('')}<u></u><b>Durchschnitt</b></p></section>
<div class="cols c2"><div><h2>Werte je Modell auf 2600 m</h2><table><tr><th></th><th>Tag</th>${MN.map(m => `<th class="n">${m}<br><span>${lf[m]}</span></th>`).join('')}<th class="n avg">Durchschnitt</th><th class="n">Anzahl<br>Modelle</th></tr>${tA}</table></div>
<div class="b"><h2>Durchschnitt zwischen 2600 m und 2000 m</h2><table><tr><th></th>${R.map(r => `<th colspan="3">${r.name}</th>`).join('')}</tr><tr><th>Höhe in m</th>${'<th class="n">2600</th><th class="n">2000</th><th class="n avg">Mittel</th>'.repeat(N)}</tr>${tB}</table><h2 class="t">Sicht laut Modellen</h2><p style="font-size:8.4pt">Ab rund 95 % Luftfeuchte ist Nebel wahrscheinlich. ${sw.length ? 'Sichtweite im Rennfenster: ' + sw.join('. ') + '.' : 'Eine Sichtweite liefert zurzeit kein Modell.'}</p></div></div>` +
    foot(`** Neuschnee: Prognose nach Abgleich mit der SLF-Station Valetta wie auf Seite 1, weil die Modelle deutlich weniger Schnee rechnen, als gemessen wird. Nach Abgleich: Nacht davor ${R.map(r => `${r.kurz} ${z1(r.schneePrognose.nacht)}`).join(', ')} cm; Rennfenster ${R.map(r => `${r.kurz} ${z1(r.schneePrognose.rennen)}`).join(', ')} cm. ` + '* ICON-Böen: Hauptlauf, da keine Ensemble-Werte vorliegen. «–» = Modell reicht nicht so weit. Nur ICON unterscheidet die Böen nach Höhe. Die Modellwerte können leicht von Seite 3 abweichen, weil dort je Station die passende Höhe zählt und bei den Böen nur Hauptläufe einfliessen. Luftfeuchte aus den Druckflächen auf die Höhe umgerechnet. Modelldaten: open-meteo.com.');

  // Seite 5: Wetterdienste
  const D = X.dienste, dt = dienstTexte(D.quellen, R);
  const zeile = q => `<tr><td><a href="${esc(q.url)}" style="color:#1f5fa8"><b>${esc(q.name)}</b></a></td><td>${esc(q.ort)}</td>${R.map(r => [0, 1, 2, 3, 4].map(i => `<td class="n${i ? '' : ' dn'}">${esc(q.tage[r.datum]?.[i] ?? '–')}${i == 0 && q.automatisch && q.tage[r.datum] ? '*' : ''}</td>`).join('')).join('')}</tr>`;
  const p5 = head('Angaben der Wetterdienste', 'Werte für den ganzen Tag, wie auf den Webseiten angegeben | Nicht in unsere Prognose eingerechnet', 5) +
    `<table class="s w"><tr><th></th><th></th>${R.map(r => `<th class="dn" colspan="5">${r.name} ${dm(r.datum)}</th>`).join('')}</tr><tr><th>Dienst</th><th>Ort und Höhe</th>${'<th class="n dn">Schnee<br>cm</th><th class="n">Max / Min<br>°C</th><th class="n">Wind<br>km/h</th><th class="n">Böen<br>km/h</th><th class="n">Sonne<br>Std.</th>'.repeat(N)}</tr>${[['berg', 'Am Berg'], ['tal', 'In St. Moritz']].map(([k, t]) => `<tr class="gr"><td colspan="${2 + 5 * N}">${t}</td></tr>` + D.quellen.filter(q => q.gruppe == k).map(zeile).join('')).join('')}</table>` +
    cols([['Schnee', dt.schnee], ['Temperatur', dt.temperatur], ['Wind', dt.wind], ['Sicht', dt.sicht]]) +
    foot(`${dienstStand(D)}. Übrige Dienste abgelesen am ${dmj(D.abgelesen)}. «–» = auf der Seite nicht angegeben oder nicht abrufbar. * Aus Niederschlag in mm umgerechnet: 1 mm gibt rund 1 cm Schnee, gezählt bei höchstens 1 °C. SRF Meteo (skiworldcup-stmoritz.metweb.ch): Wind und Böen aus der Grafik abgelesen; die Balken sind dort nicht beschriftet und hier als Böen gedeutet. bergfex gibt den Wind als Zahl ohne Einheit an. Snowiest: Durchschnitt von 4 bis 5 Modellen aus Open-Meteo, also teilweise dieselben Daten wie in unserer Prognose. Weitere Quellen: meteoschweiz.admin.ch, wetteralarm.ch, meteoblue.com, morecast.com, bergfex.ch, snowiest.app.`);

  return `<!doctype html><html lang="de" class="n${N}"><meta charset="utf-8"><title>Wetterprognose Skiweltcup St. Moritz</title><style>${css}</style><body>${[p1, p2, p3, p4, p5].map(p => `<div class="page"><img class="bn" src="${kopf}" alt="FIS Ski World Cup St. Moritz">${p}</div>`).join('')}</body></html>`;
}
