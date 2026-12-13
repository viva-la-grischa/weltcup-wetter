// Holt alle Daten neu und rechnet die Prognose. Gemeinsam für aktualisieren.mjs und den eigenen Server.
import { rechnen } from './rechnen.mjs';
import { modelle, meteoschweiz, wetteralarm } from './laden.mjs';
import { liveLaden } from './live.mjs';
import { textLaden } from './srftext.mjs';
import { historieFuer } from './fenster.mjs';

// alt: letzter Stand, seine Werte bleiben stehen, wenn MeteoSchweiz, Wetter-Alarm oder die Stationen nicht antworten
// rennen: [{ datum, von, bis }], stundenwerte: entpackter Inhalt von daten/stunden.bin.gz
export async function abrufen({ historie, stundenwerte, rennen, dienste, alt }) {
  const jetzt = new Date(), hinweise = [], tage = rennen.map(r => r.datum);
  const heute = jetzt.toLocaleDateString('sv-SE', { timeZone: 'Europe/Zurich' }), uhr = jetzt.toLocaleTimeString('de-CH', { timeZone: 'Europe/Zurich', hour: '2-digit', minute: '2-digit' });
  const [m, ms, wa, live, st] = await Promise.allSettled([modelle(tage), meteoschweiz(tage), wetteralarm(tage), liveLaden(), textLaden()]);
  if (m.status == 'rejected') throw m.reason;
  const X = rechnen({ ...m.value, historien: rennen.map(r => historieFuer(historie, stundenwerte, r.von, r.bis)), rennen, heute });
  Object.assign(X, { tage: historie.tage.length, uhr, dienste: structuredClone(dienste) });
  for (const [k, erg] of [['meteoschweiz', ms], ['wetteralarm', wa]]) {
    const q = X.dienste.quellen.find(q => q.automatisch == k);
    if (erg.status == 'fulfilled' && Object.keys(erg.value).length) { q.tage = erg.value; X.dienste[k] = heute; }
    else {
      hinweise.push(`${q.name} nicht abrufbar (${erg.reason?.message ?? 'keine Werte'}), der letzte Stand bleibt.`);
      q.tage = alt?.dienste.quellen.find(a => a.name == q.name)?.tage ?? {}; X.dienste[k] = alt?.dienste[k] ?? heute;
    }
  }
  if (live.status == 'rejected') hinweise.push(`Livewetter nicht abrufbar (${live.reason.message}), die letzten Messwerte bleiben.`);
  X.live = live.status == 'fulfilled' ? live.value : alt?.live ?? null;
  if (st.status == 'rejected') hinweise.push(`Prognosetext von SRF Meteo nicht abrufbar (${st.reason.message}), der letzte Text bleibt.`);
  X.srftext = st.status == 'fulfilled' ? st.value : alt?.srftext ?? null;
  return { X, hinweise };
}
