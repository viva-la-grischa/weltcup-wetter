// Aktualisiert Webseite und PDF: node aktualisieren.mjs
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { gunzipSync } from 'node:zlib';
import { execFileSync } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { abrufen } from './abrufen.mjs';
import { pdfHtml } from './pdf.mjs';
import { seite } from './seite.mjs';
import { liveLaden } from './live.mjs';
import { textLaden } from './srftext.mjs';
import { normal } from './fenster.mjs';

const W = path.dirname(fileURLToPath(import.meta.url)), P = (...a) => path.join(path.dirname(W), ...a), J = f => JSON.parse(fs.readFileSync(f, 'utf8'));
const ein = J(P('daten', 'einstellungen.json')), netz = ein.netz, rennen = normal(ein.rennen), jetzt = new Date();
const heute = jetzt.toLocaleDateString('sv-SE', { timeZone: 'Europe/Zurich' });
if (heute > rennen.at(-1).datum) { console.log('Die Renntage sind vorbei, es gibt nichts zu aktualisieren.'); process.exit(2); }

const nurGestalten = process.argv.includes('--nur-gestalten'); // ohne neue Daten, für Änderungen am Aussehen
let X;
if (nurGestalten) {
  X = J(P('daten', 'letzte.json'));
  const neu = J(P('daten', 'dienste.json')).quellen;
  for (const q of X.dienste.quellen) q.url = neu.find(n => n.name == q.name && n.ort == q.ort)?.url ?? q.url;
}
else {
  const erg = await abrufen({ historie: J(P('daten', 'historie.json')), stundenwerte: gunzipSync(fs.readFileSync(P('daten', 'stunden.bin.gz'))), rennen, dienste: J(P('daten', 'dienste.json')), alt: fs.existsSync(P('daten', 'letzte.json')) ? J(P('daten', 'letzte.json')) : null });
  X = erg.X;
  for (const h of erg.hinweise) console.log('Hinweis: ' + h);
}
if (nurGestalten) try { X.live = await liveLaden(); } catch (e) { console.log(`Hinweis: Livewetter nicht abrufbar (${e.message}), die letzten Messwerte bleiben.`); }
if (nurGestalten) try { X.srftext = await textLaden(); } catch (e) { console.log(`Hinweis: Prognosetext nicht abrufbar (${e.message}), der letzte Text bleibt.`); }

const kopf = 'data:image/webp;base64,' + fs.readFileSync(P('daten', 'kopf.webp')).toString('base64'), web = P('webseite');
fs.mkdirSync(web, { recursive: true });
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'corviglia-')), html = path.join(tmp, 'pdf.html'), pdf = path.join(tmp, 'p.pdf');
fs.writeFileSync(html, pdfHtml(X, kopf, fs.readFileSync(path.join(W, 'pdf.css'), 'utf8')));
const browser = ['C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', 'C:/Program Files/Microsoft/Edge/Application/msedge.exe', 'C:/Program Files/Google/Chrome/Application/chrome.exe'].find(f => fs.existsSync(f));
if (!browser) throw new Error('Weder Edge noch Chrome gefunden, das PDF kann nicht erstellt werden.');
execFileSync(browser, ['--headless', '--disable-gpu', `--user-data-dir=${path.join(tmp, 'profil')}`, '--no-pdf-header-footer', `--print-to-pdf=${pdf}`, pathToFileURL(html).href], { stdio: 'ignore', timeout: 90000 });
const seiten = (fs.readFileSync(pdf, 'latin1').match(/\/Type\s*\/Page\b/g) || []).length;
if (seiten != 5) throw new Error(`Das PDF hat ${seiten} statt 5 Seiten.`);
fs.copyFileSync(pdf, path.join(web, 'prognose.pdf'));
for (const b of ['titelbild.webp', 'logo-weiss.svg', 'partner-stmoritz.svg', 'partner-engadin.svg', 'partner-mountains.svg', 'partner-corvatsch.svg', 'partner-graubuenden.svg', 'partner-club5.svg', 'adresse-web.svg', 'adresse-mail.svg', 'akira.woff2', 'akira-bold.woff2']) if (fs.existsSync(P('hoststar', 'bilder', b))) fs.copyFileSync(P('hoststar', 'bilder', b), path.join(web, b));
fs.writeFileSync(path.join(web, 'index.html'), seite(X, kopf, { netz }));
fs.writeFileSync(P('daten', 'letzte.json'), JSON.stringify(X));
try { fs.rmSync(tmp, { recursive: true, force: true }); } catch { /* Edge hält das Profil manchmal noch kurz offen */ }

console.log(`Stand ${X.heute} ${X.uhr}`);
for (const r of X.rennen) console.log(`${r.name}: Böe ${Math.round(r.boee.mittel)} km/h, ${Math.round(r.temp.mittel)} °C, Neuschnee bis 07 Uhr ${r.neuschnee.prognose.toFixed(1)} cm, Rennfenster ${r.schnee.mittel.toFixed(1)} cm, 07–24 Uhr ${r.schneeTag.prognose?.toFixed(1)} cm (Faktor ${r.schneeTag.faktor?.toFixed(2)}), Nebel ${r.sicht.mittel} %`);
console.log(`Wetterdienste abgelesen am ${X.dienste.abgelesen}, MeteoSchweiz ${X.dienste.meteoschweiz}, Wetter-Alarm ${X.dienste.wetteralarm}`);
