// Legt Rechenwerk und Daten für den Server bereit: node server/packen.mjs
import fs from 'node:fs';
const S = new URL('.', import.meta.url), W = new URL('../', S), Z = new URL('netlify/lib/', S);
fs.rmSync(Z, { recursive: true, force: true }); fs.mkdirSync(Z, { recursive: true });
for (const f of ['abrufen', 'rechnen', 'laden', 'live', 'srftext', 'dienste', 'radar', 'radarbild', 'teile', 'schrift', 'gestaltung', 'seite', 'pdf', 'fenster']) fs.copyFileSync(new URL(`werkzeug/${f}.mjs`, W), new URL(f + '.mjs', Z));
const J = f => JSON.parse(fs.readFileSync(new URL('daten/' + f, W), 'utf8'));
const D = { historie: J('historie.json'), dienste: J('dienste.json'), rennen: J('einstellungen.json').rennen, alt: J('letzte.json'), css: fs.readFileSync(new URL('werkzeug/pdf.css', W), 'utf8'), kopf: 'data:image/webp;base64,' + fs.readFileSync(new URL('daten/kopf.webp', W)).toString('base64') };
fs.writeFileSync(new URL('daten.mjs', Z), 'export default ' + JSON.stringify(D) + ';');
fs.writeFileSync(new URL('stunden.mjs', Z), `export default '${fs.readFileSync(new URL('daten/stunden.bin.gz', W)).toString('base64')}';`);
console.log('Server bereit.');
