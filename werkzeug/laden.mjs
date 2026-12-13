// Holt die aktuellen Modellläufe (Open-Meteo) und die Ortsprognose von MeteoSchweiz.
import { tagPlus } from './rechnen.mjs';
import { umweg } from './umweg.mjs';
const ORT = 'latitude=46.508&longitude=9.819&timezone=Europe%2FZurich';
const PL = [850, 800, 750, 700].flatMap(p => [`relative_humidity_${p}hPa`, `geopotential_height_${p}hPa`]).join(',');
async function holen(url, versuche = 4) {
  for (let i = 1; ; i++) {
    try {
      const r = await fetch(umweg.adresse(url), { signal: AbortSignal.timeout(60000) }), j = await r.json();
      if (!r.ok || j.error) throw new Error(j.reason || `Status ${r.status}`);
      return j;
    } catch (e) {
      if (i >= versuche) throw new Error(`${new URL(url).host}: ${e.message}`);
      await new Promise(f => setTimeout(f, i * 3000));
    }
  }
}

export async function modelle(rennen) {
  const Z = `&start_date=${tagPlus(rennen[0], -1)}&end_date=${tagPlus(rennen.at(-1), 1)}`, det = {}, ens = {};
  for (const e of [2600, 2000]) {
    det[e] = (await holen(`https://api.open-meteo.com/v1/forecast?${ORT}&elevation=${e}&hourly=temperature_2m,relative_humidity_2m,precipitation,snowfall,cloud_cover,visibility,wind_gusts_10m,${PL}&models=ecmwf_ifs025,gfs_seamless,icon_seamless,gem_seamless,ukmo_seamless${Z}`)).hourly;
    ens[e] = (await holen(`https://ensemble-api.open-meteo.com/v1/ensemble?${ORT}&elevation=${e}&hourly=temperature_2m,snowfall,cloud_cover&models=ecmwf_ifs025,gfs_seamless,icon_seamless${Z}`)).hourly;
  }
  return { det, ens };
}

const z = (x, n = 0) => String(+x.toFixed(n) || 0).replace('.', ',').replace('-', '−'), sum = a => a.reduce((x, y) => x + y, 0);

// Niederschlag in mm zu Schnee in cm: 1 mm gibt rund 1 cm, gezählt wird nur der Anteil bei höchstens 1 °C. W: [mm, °C] je Zeitschritt
function schneeCm(mm, W) {
  const ganz = sum(W.map(w => w[0])), kalt = sum(W.filter(w => w[1] <= 1).map(w => w[0])), cm = z(mm * (ganz ? kalt / ganz : 1));
  return cm == '0' ? '0' : 'ca. ' + cm;
}

// MeteoSchweiz St. Moritz: [Schnee, Max / Min, Wind, Böen, Sonne] je Tag
export async function meteoschweiz(rennen) {
  const B = 'https://www.meteoschweiz.admin.ch/product/output/versioned/localforecast/v1/';
  const v = (await holen(B + 'versions.json')).currentVersionDirectory, T = await holen(`${B}${v}/de/series/750000.json`), out = {};
  for (const d of T) {
    const w = a => (Array.isArray(a) ? a : a?.data || []).map(x => x[1]).filter(x => x != null);
    const tag = new Date(d.min_date).toLocaleDateString('sv-SE', { timeZone: 'Europe/Zurich' });
    if (!rennen.includes(tag)) continue;
    const t = w(d.temperature), r = w(d.rainfall), wi = w(d.wind), b = w(d.wind_gust_peak), s = w(d.sunshine);
    const reihe = a => Array.isArray(a) ? a : a?.data || [], grad = new Map(reihe(d.temperature)), paare = reihe(d.rainfall).filter(x => x[1] != null).map(x => [x[1], grad.get(x[0])]);
    out[tag] = [r.length ? schneeCm(sum(r), paare) : '–', t.length ? `${z(Math.max(...t))} / ${z(Math.min(...t))}` : '–', wi.length ? z(sum(wi) / wi.length) : '–', b.length ? z(Math.max(...b)) : '–', s.length ? z(sum(s) / 60, 1) : '–'];
  }
  return out;
}

// Wetter-Alarm St. Moritz, gleiche Reihenfolge. Wind = Mittel der Stundenwerte («Durchschnitt»), Böen = Tageshöchstwert («Böen»)
export async function wetteralarm(rennen) {
  const j = await holen('https://my.wetteralarm.ch/v8/pois/140182.json', 2), out = {}, da = x => x != null;
  for (const d of j.day_forecasts) {
    if (!rennen.includes(d.date)) continue;
    const H = j.hour_forecasts.filter(h => new Date(h.valid_time).toLocaleDateString('sv-SE', { timeZone: 'Europe/Zurich' }) == d.date), w = H.map(h => h.wind_speed_mean).filter(da);
    out[d.date] = [da(d.precipitation_amount) ? schneeCm(d.precipitation_amount, H.map(h => [h.precipitation_amount ?? 0, h.temperature])) : '–', da(d.temperature_max) && da(d.temperature_min) ? `${z(d.temperature_max)} / ${z(d.temperature_min)}` : '–', w.length ? z(sum(w) / w.length) : '–', da(d.wind_speed_max) ? z(d.wind_speed_max) : '–', da(d.insolation) ? z(d.insolation, 1) : '–'];
  }
  return out;
}
