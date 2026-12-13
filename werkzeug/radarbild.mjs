// Radardaten von MeteoSchweiz (offene Daten, CC-BY): Niederschlag je Kilometer in mm/h, alle 5 Minuten, als kleine PNG-Bilder
import zlib from 'node:zlib';
import { File } from '../../fremd/jsfive.mjs'; // Pfad gilt ab server/netlify/lib, dorthin kopiert packen.mjs diese Datei
const BASIS = 'https://data.geo.admin.ch/ch.meteoschweiz.ogd-radar-precip/';
const XS = 710, YS = 640, X0 = 215, Y0 = 170, B = 380, H = 250; // Ausschnitt: LV95 2470–2850 km Ost, 1060–1310 km Nord
export const STUFEN = [[.1, '#8fd0f4'], [.5, '#4aa8ea'], [1, '#1f74d4'], [2, '#1549a6'], [5, '#0b2768'], [10, '#f39a1d'], [30, '#d9261c']];

const CRC = Uint32Array.from({ length: 256 }, (_, n) => { for (let k = 0; k < 8; k++) n = n & 1 ? 0xedb88320 ^ n >>> 1 : n >>> 1; return n >>> 0; });
const crc = b => { let c = 0xffffffff; for (const x of b) c = CRC[(c ^ x) & 255] ^ c >>> 8; return (c ^ 0xffffffff) >>> 0; };
const teil = (t, d) => { const k = Buffer.concat([Buffer.from(t), d]), l = Buffer.alloc(4), c = Buffer.alloc(4); l.writeUInt32BE(d.length); c.writeUInt32BE(crc(k)); return Buffer.concat([l, k, c]); };
function png(werte) {
  const z = Buffer.alloc(H * (B / 2 + 1)); // 4 Bit je Punkt
  for (let y = 0; y < H; y++) for (let x = 0; x < B; x++) {
    const v = werte[(y + Y0) * XS + x + X0]; let s = 0;
    while (s < STUFEN.length && v >= STUFEN[s][0]) s++;
    z[y * (B / 2 + 1) + 1 + (x >> 1)] |= x & 1 ? s : s << 4;
  }
  const k = Buffer.alloc(13); k.writeUInt32BE(B); k.writeUInt32BE(H, 4); k[8] = 4; k[9] = 3;
  const farben = Buffer.from(['#8fd0f4', ...STUFEN.map(s => s[1])].flatMap(f => [1, 3, 5].map(i => parseInt(f.slice(i, i + 2), 16))));
  return Buffer.concat([Buffer.from('89504e470d0a1a0a', 'hex'), teil('IHDR', k), teil('PLTE', farben), teil('tRNS', Buffer.from([0])), teil('IDAT', zlib.deflateSync(z, { level: 9 })), teil('IEND', Buffer.alloc(0))]);
}

async function bild(t) {
  const d = new Date(t), n2 = x => String(x).padStart(2, '0'), jahr = d.getUTCFullYear();
  const jt = String(Math.floor((t - Date.UTC(jahr, 0, 1)) / 864e5) + 1).padStart(3, '0');
  const url = `${BASIS}${jahr}${n2(d.getUTCMonth() + 1)}${n2(d.getUTCDate())}-ch/rzc${String(jahr).slice(2)}${jt}${n2(d.getUTCHours())}${n2(d.getUTCMinutes())}vl.001.h5`;
  const r = await fetch(url, { signal: AbortSignal.timeout(8000) });
  if (r.status == 404 || r.status == 403) return null; // noch nicht oder nicht mehr vorhanden
  if (!r.ok) throw new Error('Radar: Status ' + r.status);
  const f = new File(await r.arrayBuffer(), 'radar');
  if (f.get('where').attrs.xsize != XS || f.get('where').attrs.ysize != YS) throw new Error('Radar: anderes Raster');
  return { t, p: png(f.get('dataset1/data1/data').value).toString('base64') };
}

// Alle Bilder einer Stunde (Beginn in ms). fertig: Es kommen keine mehr dazu
export async function radarStunde(h, jetzt = Date.now()) {
  const zeiten = Array.from({ length: 12 }, (_, i) => h + i * 3e5).filter(t => t < jetzt);
  const erg = await Promise.allSettled(zeiten.map(bild)), bilder = erg.map(e => e.value).filter(Boolean), fehler = erg.find(e => e.status == 'rejected');
  if (!bilder.length && fehler) throw fehler.reason;
  return { bilder, fertig: bilder.length == 12 || !fehler && jetzt - h > 2 * 36e5 };
}
