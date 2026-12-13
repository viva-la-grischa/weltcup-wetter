# Wetter WCStM

Wetterprognose für die FIS-Skirennen an der Corviglia, St. Moritz (18. bis 20. Dezember 2026), als Webseite und als PDF.

Online: https://wetterprognose-skiweltcup-stmoritz.netlify.app

## Aufbau

| Ordner | Inhalt |
|---|---|
| `werkzeug/` | Daten abrufen, Prognose rechnen, Webseite und PDF gestalten |
| `daten/` | Messwerte früherer Winter, Angaben der Wetterdienste, Renntage, letzter Stand |
| `server/` | Netlify-Server mit «Aktualisieren» und Niederschlagsradar |
| `hoststar/` | Fassung für Hoststar: gewöhnlicher Webspace mit PHP, kein Node nötig |
| `webseite/` | fertige Seite und fertiges PDF |

## Befehle

Benötigt Node.js und für das PDF Microsoft Edge. Weitere Pakete sind nicht nötig.

- `node werkzeug/aktualisieren.mjs`: neue Daten abrufen, Seite und PDF erzeugen
- `node server/packen.mjs`: Dateien für den Server bereitlegen, vor jeder Veröffentlichung auf Netlify

- `node hoststar/packen.mjs`: fertige Webseite für den FTP-Upload nach `hoststar/upload/` legen (mit `--frisch` samt neuen Daten)

## Auf Hoststar veröffentlichen

**Von Hand:** Den Inhalt von `hoststar/upload/` per FTP in den Ordner der Subdomain laden.

**Automatisch:** Bei jeder Änderung auf `main` baut GitHub die Seite und lädt sie per SFTP hoch (`.github/workflows/ftp-upload.yml`). Dazu unter «Settings → Secrets and variables → Actions» vier Secrets anlegen: `FTP_SERVER`, `FTP_USER`, `FTP_PASSWORT` und `FTP_ORDNER` (bestehender, eigener Ordner). Solange eines fehlt, wird nichts hochgeladen. Auf dem Server wird nie etwas gelöscht, eine fremde Startseite wird nicht überschrieben.

Die gekaufte Schrift Akira liegt nicht im Repository. Sie muss einmal von Hand auf den Server (`akira.woff2`, `akira-bold.woff2`), sonst erscheinen die Titel in Archivo.

Einzelheiten stehen in `SKILL.md`.

## Quellen

MeteoSchweiz, SLF, open-meteo.com, SRF Meteo, Wetter-Alarm, meteoblue, Morecast, bergfex, Snowiest. Karten: swisstopo. Titelschrift: Archivo (SIL Open Font License 1.1). Daten und Logos gehören ihren Inhabern. Keine amtliche Prognose.
