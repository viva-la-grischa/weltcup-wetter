---
name: corviglia-wetter
description: Aktualisiert die Wetterprognose Corviglia (Webseite und PDF) für die FIS-Skirennen in St. Moritz. Verwenden, wenn der Benutzer "Wetterprognose aktualisieren", "Corviglia aktualisieren" oder Ähnliches schreibt.
---

# Wetterprognose Corviglia aktualisieren

1. Wetterdienste im eingebauten Browser neu ablesen und `daten/dienste.json` anpassen (Reihenfolge je Tag: Schnee, Max / Min, Wind, Böen, Sonne). `abgelesen` nur auf heute setzen, wenn alle Dienste neu gelesen wurden. Cookie-Banner nicht annehmen. Nicht lesbare Werte als «–» eintragen, nie schätzen. MeteoSchweiz und Wetter-Alarm holt das Skript selbst.
   - SRF Meteo: skiworldcup-stmoritz.metweb.ch (Grafiken `data/punkt_417308596.jpg` Mast 17, `punkt_417309596.jpg` Mast 10, `punkt_417309208.jpg` Salastrains)
   - bergfex (Tal und Berg), meteoblue, Morecast, Snowiest
2. `node werkzeug/aktualisieren.mjs` ausführen. Das Skript holt die Modelle, rechnet mit der passenden Vorlaufzeit und schreibt `webseite/index.html` und `webseite/prognose.pdf`. Bei einem Fehler bleibt der alte Stand bestehen: Fehler melden, nicht veröffentlichen.
3. Die Werte kurz auf Plausibilität prüfen, dann beide Dateien auf dem bestehenden Artifact veröffentlichen (`slug` in `daten/einstellungen.json`, vorher `get_artifact` für die aktuelle Version und den Wert `read`; ist er nicht `owner`, als `shared_live` mitgeben, bei `public` zusätzlich `artifact_title`). Fehlt der `slug`, ist die Seite noch nie veröffentlicht worden: neu anlegen, danach `slug` eintragen und die Fähigkeit `downloads` deklarieren.
   Lässt sich der Ordner `webseite` nicht anhängen, den Benutzer fragen, ob die beiden Dateien über den temporären Sitzungsordner veröffentlicht werden dürfen.
4. Auf Deutsch in wenigen Sätzen melden, was sich geändert hat.

Vorgaben: keine Empfehlung, keine Disziplinen, nur Rennfenster 09–14 Uhr, «Prognose» statt «korrigierte Prognose», Bereich fett, Schweizer Schreibweise (ss).

Renntage stehen in `daten/einstellungen.json`. Nur das Aussehen neu erzeugen: `node werkzeug/aktualisieren.mjs --nur-gestalten`.

## Livewetter
`werkzeug/live.mjs` holt bei jedem Lauf (auch mit `--nur-gestalten`) die Messwerte der SRF-Meteo-Stationen von skiworldcup-stmoritz.metweb.ch. Die veröffentlichte Seite kann sie nicht selbst nachladen (claude.ai sperrt fremde Adressen). Sind die Werte nicht abrufbar, bleiben die letzten mit ihrer Messzeit stehen. Für frische Werte: `node werkzeug/aktualisieren.mjs --nur-gestalten`, dann veröffentlichen.

## Eigener Server mit dem gelben Knopf «Aktualisieren»
Die Webseite läuft auf Hoststar (siehe unten). Der Knopf ruft Open-Meteo, MeteoSchweiz, Wetter-Alarm und die SRF-Meteo-Stationen neu ab und rechnet die Prognose. Die übrigen Wetterdienste (`daten/dienste.json`) sind von Hand abgelesen und ändern sich dabei nicht. Das Feld `netz` in `daten/einstellungen.json` enthält die Adresse; dorthin führt der gelbe Knopf auf claude.ai.

## Renntage und Rennfenster
- Auf dem eigenen Server stellt der Benutzer sie unter «Renntage anpassen» selbst ein (1 bis 4 Tage, volle Stunden, 7 Tage zurück bis 14 Tage voraus). Das gilt nur für seine Ansicht, die Einstellung steht in der Adresse (`?tage=2026-12-18_9-14,2026-12-19_10-13`).
- Für alle Besucher: `rennen` in `daten/einstellungen.json` ändern, je Tag `"2026-12-18"` (09–14 Uhr) oder `{"datum":"2026-12-18","von":10,"bis":13}`. Danach `node werkzeug/aktualisieren.mjs`, `node hoststar/packen.mjs`, dann auf GitHub laden (lädt zu Hoststar hoch) und auf claude.ai veröffentlichen.
- `daten/stunden.bin.gz` enthält die Stundenwerte der 252 Vergleichstage. Daraus bildet `werkzeug/fenster.mjs` den Abgleich für jedes Rennfenster; für 09–14 Uhr gilt `historie.json`.

## Niederschlagsradar
Radar mit Prognose von SRF Meteo (`werkzeug/radar.mjs`), nur auf dem eigenen Server. Der Browser lädt Zeitachse und Bilder direkt bei srf.ch (meteomap-api, Karte «Niederschlagsradar»): Messung und Prognose bis rund 60 Stunden, auf Wunsch des Benutzers und laut ihm mit Vereinbarung mit SRF. Zwei Zeiträume: nächste 6 Stunden (ab 2 Stunden vorher, 5 und 15 Minuten) und nächste 2½ Tage (stündlich). Grundkarten `hoststar/bilder/radar-*.webp`: swisstopo in Web-Mercator. claude.ai sperrt fremde Adressen, dort steht ein Knopf zum eigenen Server. Das frühere Radar aus offenen Daten von MeteoSchweiz liegt in der Git-Geschichte (Commit 3934722).

## Schnee bei MeteoSchweiz und Wetter-Alarm
Beide nennen nur mm. `schneeCm` in `werkzeug/laden.mjs` rechnet um: 1 mm = rund 1 cm, nur der Anteil bei höchstens 1 °C.

## Gestaltung der Webseite
`werkzeug/gestaltung.mjs`, angelehnt an skiweltcup-stmoritz.ch: feine Rahmen, eckige Kästen, breite Titel in Grossbuchstaben. Übersicht und Modelle weiss mit Rahmen, Livewetter dunkelblau, Schneefall und Berechnung hellblau mit weissem Kasten, Wetterdienste mit gelbem Titel. Die Titelschrift ist Archivo (freie Lizenz OFL, `werkzeug/schrift.mjs`, nur lateinische Buchstaben, Ziffern und wenige Zeichen), weil die Schrift der Weltcup-Seite nicht übernommen werden darf.

## Titelbild
Foto `hoststar/bilder/titelbild.webp`, darauf `logo-weiss.svg`, die sechs verlinkten Partnerlogos `partner-*.svg` (nur am Computer) und die Links `adresse-web.svg` und `adresse-mail.svg`, alle als Vektoren aus `briefbogen_kopf.pdf` (MarKom, _CI CD/Vorlagen). `aktualisieren.mjs` kopiert die drei Bilder nach `webseite/`. Auf claude.ai müssen sie zusammen mit `index.html` und `prognose.pdf` veröffentlicht werden. Das PDF behält den bisherigen Balken (`daten/kopf.webp`).

## GitHub
https://github.com/viva-la-grischa/weltcup-wetter. Jeder Push auf `main` lädt die Webseite zu Hoststar hoch. claude.ai wird getrennt veröffentlicht.

## Schrift Akira
Alle Titel der Webseite nutzen Akira Super Bold aus dem CI-Ordner: `hoststar/bilder/akira.woff2`, kleine Titel (H3) Akira Bold (`akira-bold.woff2`), nur die nötigen Zeichen. Gekaufte Schrift, deshalb in `.gitignore`. Auf claude.ai zusammen mit den Bildern veröffentlichen. Fehlt die Datei, erscheint Archivo.

## Prognosetext von SRF Meteo
`werkzeug/srftext.mjs` liest `data/wetter.html` von skiworldcup-stmoritz.metweb.ch bei jeder Aktualisierung: nur der deutsche Teil, mit Name, Zeit und Alter. Ändert SRF den Aufbau, bleibt der letzte Text stehen und es erscheint ein Hinweis. `daten/letzte.json` und `webseite/` enthalten den Text von SRF und werden deshalb nicht ins öffentliche GitHub-Repository übernommen.

Der Text steht in einem Dropdown (`<details class="pt-k">`, anfangs zu). Der Button «Prognosetext» zu SRF bleibt zusätzlich.

## Tabelle der Wetterdienste
`werkzeug/dienste.mjs`: Links als Knöpfe, Schneebalken mit gleichem Massstab über alle Renntage, heller Teil = Spanne.

## Hoststar (FTP)
`node hoststar/packen.mjs` stellt nach `aktualisieren.mjs` die fertige Seite in `hoststar/upload/` zusammen. Hoststar hat nur PHP, kein Node: `hoststar/app.mjs` rechnet deshalb im Browser mit denselben Dateien aus `werkzeug/` (als `rechner/*.js` mit Versionsnummer). `quelle.php` holt nur die fest hinterlegten Adressen von MeteoSchweiz, Wetter-Alarm und SRF Meteo, weil diese keine Abrufe aus dem Browser erlauben; Open-Meteo fragt der Browser direkt ab. `srf-zertifikat.pem`: metweb.ch liefert sein Zwischenzertifikat nicht mit (gültig bis 02.11.2027).
Beim Öffnen frischt sich die Seite auf, wenn der Stand älter als 30 Minuten ist. Der Stand bleibt im Browser gespeichert. `werkzeug/` darf ausser in `aktualisieren.mjs` keine Node-Module einbinden.
GitHub lädt bei jedem Push per SFTP hoch, sobald die vier Secrets gesetzt sind (gleicher Ablauf wie beim Repository weltcup-strecke).

## Pistenprognosen
`werkzeug/piste.mjs`: Grafiken von SRF Meteo (`data/punkt_<Nummer>.jpg`) mit sechs Reitern unter «Aktuell bei SRF Meteo», nur auf Hoststar. `quelle.php?q=piste&v=<Nummer>` holt sie und lässt nur die sechs hinterlegten Nummern zu. Neue Orte an beiden Stellen eintragen. claude.ai sperrt fremde Adressen, dort führt der Knopf «Pistenprognosen» zu Hoststar.

## Schnee
Alle Schneezahlen kommen aus denselben Stundenwerten: Durchschnitt der Modelle auf 2600 m mal `schneeFaktor` (Messung Valetta zu Modell bei gleichem Vorlauf, zurzeit rund 1,2 bis 1,4; `werkzeug/rechnen.mjs`). «Neuschnee bis 07 Uhr» = 07 Uhr Vortag bis 07 Uhr, «im Rennfenster» = Rennfenster, «am Renntag» = 07–24 Uhr. Die Stunden unter «Schneefall pro Stunde» ergeben zusammengezählt genau diese Werte. Nur die Wahrscheinlichkeiten für mindestens 5 und 10 cm kommen aus ähnlichen früheren Tagen.

## Nach den Renntagen
`packen.mjs --frisch` rechnet nach dem letzten Renntag nicht neu, sondern übernimmt den Stand, der online ist. So ändern spätere Uploads nur das Aussehen und nie die letzte Prognose.
