// Stellt die fertige Webseite für Hoststar zusammen: node hoststar/packen.mjs [--frisch]
// --frisch holt neue Daten und braucht weder Edge noch PDF (so baut GitHub die Seite). Ergebnis: hoststar/upload/
import fs from 'node:fs';
import { createHash } from 'node:crypto';
import { gunzipSync } from 'node:zlib';
import { pathToFileURL } from 'node:url';
const H = new URL('.', import.meta.url), W = new URL('../', H), Z = new URL('upload/', H), R = new URL('rechner/', Z);
const J = f => JSON.parse(fs.readFileSync(new URL('daten/' + f, W), 'utf8'));
fs.rmSync(Z, { recursive: true, force: true }); fs.mkdirSync(R, { recursive: true });

const { normal } = await import('../werkzeug/fenster.mjs');
const rennen = J('einstellungen.json').rennen, D = { historie: J('historie.json'), dienste: J('dienste.json'), rennen, alt: J('letzte.json'), css: fs.readFileSync(new URL('werkzeug/pdf.css', W), 'utf8'), kopf: 'data:image/webp;base64,' + fs.readFileSync(new URL('daten/kopf.webp', W)).toString('base64') };
const heute = new Date().toLocaleDateString('sv-SE', { timeZone: 'Europe/Zurich' });
if (process.argv.includes('--frisch') && heute > normal(rennen).at(-1).datum) {
  // Nach den Renntagen nicht neu rechnen: den Stand übernehmen, der online ist. Geht das nicht, bricht der Bau ab und nichts wird überschrieben.
  const a = await fetch(J('einstellungen.json').netz + 'rechner/daten.js?t=' + Date.now());
  if (!a.ok) throw new Error(`Der Stand auf der Webseite ist nicht lesbar (${a.status}).`);
  const alt = JSON.parse((await a.text()).replace(/^export default /, '').replace(/;\s*$/, '')).alt;
  if (alt.rennen.at(-1).datum == normal(rennen).at(-1).datum) D.alt = alt;
  console.log('Die Renntage sind vorbei, der letzte Stand bleibt.');
} else if (process.argv.includes('--frisch')) try {
  const { abrufen } = await import('../werkzeug/abrufen.mjs');
  const erg = await abrufen({ ...D, rennen: normal(rennen), stundenwerte: gunzipSync(fs.readFileSync(new URL('daten/stunden.bin.gz', W))) });
  D.alt = erg.X; erg.hinweise.forEach(h => console.log('Hinweis: ' + h));
} catch (e) { console.log(`Hinweis: Keine neuen Daten (${e.message}), der letzte Stand bleibt. Die Seite frischt sich beim Öffnen selbst auf.`); }

const dateien = new Map();
for (const f of ['umweg', 'abrufen', 'rechnen', 'laden', 'live', 'srftext', 'dienste', 'radar', 'piste', 'teile', 'schrift', 'gestaltung', 'seite', 'pdf', 'fenster']) dateien.set(f, fs.readFileSync(new URL(`werkzeug/${f}.mjs`, W), 'utf8'));
for (const f of ['app', 'bauen']) dateien.set(f, fs.readFileSync(new URL(f + '.mjs', H), 'utf8'));
dateien.set('daten', 'export default ' + JSON.stringify(D) + ';');
const stunden = fs.readFileSync(new URL('daten/stunden.bin.gz', W));
const h = createHash('sha256').update(stunden); for (const t of dateien.values()) h.update(t);
const v = h.digest('hex').slice(0, 10); // neue Adresse bei jeder Änderung, damit kein Browser alte Teile behält
// .js statt .mjs, weil nicht jeder Webserver .mjs als JavaScript ausliefert
for (const [f, t] of dateien) fs.writeFileSync(new URL(f + '.js', R), f == 'daten' ? t : t.replace(/(from '\.\/\w+)\.mjs'/g, `$1.js?v=${v}'`));
fs.writeFileSync(new URL('package.json', R), '{"type":"module"}');
fs.writeFileSync(new URL('stunden.bin', R), stunden);
const { bauen } = await import(pathToFileURL(decodeURI(new URL('bauen.js', R).pathname).replace(/^\/([A-Z]:)/, '$1')).href);
fs.writeFileSync(new URL('index.html', Z), bauen(D.alt, D, 'rechner/app.js?v=' + v));
fs.rmSync(new URL('package.json', R));
for (const f of ['quelle.php', 'srf-zertifikat.pem']) fs.copyFileSync(new URL(f, H), new URL(f, Z));
fs.cpSync(new URL('bilder/', H), Z, { recursive: true });
if (!fs.existsSync(new URL('akira.woff2', Z))) console.log('Hinweis: Schrift Akira fehlt hier, die Titel erscheinen in Archivo, falls sie nicht schon auf dem Server liegt.');
console.log(`hoststar/upload/ bereit, Stand ${D.alt.heute} ${D.alt.uhr}, Fassung ${v}.`);
