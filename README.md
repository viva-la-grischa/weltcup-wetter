# Wetter WCStM

Wetterprognose für die FIS-Skirennen an der Corviglia, St. Moritz (18. bis 20. Dezember 2026), als Webseite und als PDF.

Online: https://wetterprognose-skiweltcup-stmoritz.netlify.app

## Aufbau

| Ordner | Inhalt |
|---|---|
| `werkzeug/` | Daten abrufen, Prognose rechnen, Webseite und PDF gestalten |
| `daten/` | Messwerte früherer Winter, Angaben der Wetterdienste, Renntage, letzter Stand |
| `server/` | Netlify-Server mit «Aktualisieren» und Niederschlagsradar |
| `webseite/` | fertige Seite und fertiges PDF |

## Befehle

Benötigt Node.js und für das PDF Microsoft Edge. Weitere Pakete sind nicht nötig.

- `node werkzeug/aktualisieren.mjs`: neue Daten abrufen, Seite und PDF erzeugen
- `node server/packen.mjs`: Dateien für den Server bereitlegen, vor jeder Veröffentlichung auf Netlify

Einzelheiten stehen in `SKILL.md`.

## Quellen

MeteoSchweiz, SLF, open-meteo.com, SRF Meteo, Wetter-Alarm, meteoblue, Morecast, bergfex, Snowiest. Karten: swisstopo. Titelschrift: Archivo (SIL Open Font License 1.1). Daten und Logos gehören ihren Inhabern. Keine amtliche Prognose.
