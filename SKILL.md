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
`server/` enthält die Fassung für Netlify: Der Knopf ruft Open-Meteo, MeteoSchweiz, Wetter-Alarm und die SRF-Meteo-Stationen neu ab und rechnet die Prognose. Die übrigen Wetterdienste (`daten/dienste.json`) sind von Hand abgelesen und ändern sich dabei nicht. Vor jeder Veröffentlichung `node server/packen.mjs` ausführen. Steht in `daten/einstellungen.json` ein Feld `netz` mit der Adresse des Servers, zeigt die Seite auf claude.ai einen gelben Knopf, der dorthin führt. Ohne Veröffentlichung auf Netlify gibt es keinen solchen Server.

## Renntage und Rennfenster
- Auf dem eigenen Server stellt der Benutzer sie unter «Renntage anpassen» selbst ein (1 bis 4 Tage, volle Stunden, 7 Tage zurück bis 14 Tage voraus). Das gilt nur für seine Ansicht, die Einstellung steht in der Adresse (`?tage=2026-12-18_9-14,2026-12-19_10-13`).
- Für alle Besucher: `rennen` in `daten/einstellungen.json` ändern, je Tag `"2026-12-18"` (09–14 Uhr) oder `{"datum":"2026-12-18","von":10,"bis":13}`. Danach `node werkzeug/aktualisieren.mjs`, `node server/packen.mjs` und auf Netlify veröffentlichen (Projekt `netzId`).
- `daten/stunden.bin.gz` enthält die Stundenwerte der 252 Vergleichstage. Daraus bildet `werkzeug/fenster.mjs` den Abgleich für jedes Rennfenster; für 09–14 Uhr gilt `historie.json`.

## Niederschlagsradar
Nur auf dem eigenen Server (`server/netlify/functions/radar.mjs`, `werkzeug/radarbild.mjs`, `werkzeug/radar.mjs`). Quelle: offene Radardaten von MeteoSchweiz (data.geo.admin.ch, Sammlung ch.meteoschweiz.ogd-radar-precip, CC-BY), alle 5 Minuten, letzte 6 Stunden. Die Radarbilder von SRF nicht übernehmen: Die Nutzungsbedingungen der SRG verlangen dafür eine schriftliche Zustimmung. Die Seite auf claude.ai zeigt stattdessen einen Knopf zum eigenen Server. Grundkarten: `server/public/karte-*.webp` (swisstopo).

## Schnee bei MeteoSchweiz und Wetter-Alarm
Beide nennen nur mm. `schneeCm` in `werkzeug/laden.mjs` rechnet um: 1 mm = rund 1 cm, nur der Anteil bei höchstens 1 °C.

## Gestaltung der Webseite
`werkzeug/gestaltung.mjs`, angelehnt an skiweltcup-stmoritz.ch: feine Rahmen, eckige Kästen, breite Titel in Grossbuchstaben. Übersicht und Modelle weiss mit Rahmen, Livewetter dunkelblau, Schneefall und Berechnung hellblau mit weissem Kasten, Wetterdienste mit gelbem Titel. Die Titelschrift ist Archivo (freie Lizenz OFL, `werkzeug/schrift.mjs`, nur lateinische Buchstaben, Ziffern und wenige Zeichen), weil die Schrift der Weltcup-Seite nicht übernommen werden darf.

## Titelbild
Foto `server/public/titelbild.webp`, darauf `logo-weiss.webp` und (nur am Computer) `partner-weiss.webp`. `aktualisieren.mjs` kopiert die drei Bilder nach `webseite/`. Auf claude.ai müssen sie zusammen mit `index.html` und `prognose.pdf` veröffentlicht werden. Das PDF behält den bisherigen Balken (`daten/kopf.webp`).

## GitHub
https://github.com/viva-la-grischa/weltcup-wetter. Netlify ist nicht damit verbunden: Veröffentlichen und Hochladen sind zwei getrennte Schritte.

## Schrift Akira
Alle Titel der Webseite nutzen Akira Super Bold aus dem CI-Ordner: `server/public/akira.woff2`, kleine Titel (H3) Akira Bold (`akira-bold.woff2`), nur die nötigen Zeichen. Gekaufte Schrift, deshalb in `.gitignore`. Auf claude.ai zusammen mit den Bildern veröffentlichen. Fehlt die Datei, erscheint Archivo.

## Prognosetext von SRF Meteo
`werkzeug/srftext.mjs` liest `data/wetter.html` von skiworldcup-stmoritz.metweb.ch bei jeder Aktualisierung: nur der deutsche Teil, mit Name, Zeit und Alter. Ändert SRF den Aufbau, bleibt der letzte Text stehen und es erscheint ein Hinweis. `daten/letzte.json` und `webseite/` enthalten den Text von SRF und werden deshalb nicht ins öffentliche GitHub-Repository übernommen.

Der Text steht in einem Dropdown (`<details class="pt-k">`, anfangs zu). Der Button «Prognosetext» zu SRF bleibt zusätzlich.

## Tabelle der Wetterdienste
`werkzeug/dienste.mjs`: Links als Knöpfe, Schneebalken mit gleichem Massstab über alle Renntage, heller Teil = Spanne.
