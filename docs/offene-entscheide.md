# Offene Punkte

Was vor dem Livegang entschieden oder geliefert sein muss. Erledigtes wandert nach `entscheide.md`.

## Inhalte

1. **a—real und Versed Academy:** je Titel, ein Satz zum Zweck, die Frage dahinter, ein kurzer Beschrieb, Art und Stand. Bis dahin sind beide angekündigt.
2. **Stand jedes Kapitels bestätigen.** Gesetzt ist: ryse «Live», mietblick «In Arbeit», Sie&Er Dessous «Live», Gwunderfink «Experiment», Apérozauber «Live» (bestätigt am 31.12.2026).
3. **Adressen der Projekte.** Alle Karten sind verlinkt ausser a—real, dafür gibt es noch keine Adresse.
4. **Alle Texte gegenlesen** und `freigegeben` in `inhalt/projekte.json` und `inhalt/texte.json` auf `true` setzen.
5. **Kapitelseiten vertiefen.** Sie tragen heute Frage, Beschrieb und Schild. Für die Suche lohnt je Kapitel ein zweiter und dritter Takt (was auf dem Spiel stand, was sich geändert hat), sobald Bilder da sind.

## Marke und Bilder

6. **Zeichen als gezeichnete Fassung (SVG) mit freiem Grund,** samt der Raute über dem i. Dann wandert es in den Kopf, ins Favicon und auf helle Flächen.
7. **Kapitelbilder in voller Grösse,** quer für grosse Schirme, hoch für Handys. Für Sie&Er Dessous, Apérozauber, a—real und Versed Academy fehlt das Motiv ganz.

8a. **a—real: Logo in Weiss.** Bis dahin steht der Name in der Titelschrift.
8b. **Karten für Versed Academy und «Bewerbung neu gedacht»:** Foto oder Film, Logo in Weiss und die drei Angaben der Rückseite. Für a—real fehlt die Adresse.

8d. **Rückseiten gegenlesen und freigeben** (`rueckseitenFreigegeben` in `inhalt/karten.json`). Die Rückseite von a—real ist ein erster Entwurf aus einem Satz; die ausführlichen Inhalte dazu fehlen hier noch.

8e. **Rechte an Bildern und Logos** in `docs/bilder.md` ergänzen, wo «offen» steht.

## Recht und Betrieb

9. **Impressum und Datenschutz** gegenlesen. Beide sind online, Anbieter ist Nicolas Brivio als Person.
10. **Livegang:** Texte und Rückseiten freigeben, dann die Variable `SITE_STUFE` auf `live` stellen. In GitHub Pages «Enforce HTTPS» einschalten, sobald das Feld wählbar ist. Für die Hauptdomain die drei weiteren A-Einträge von GitHub Pages ergänzen (185.199.109.153, 185.199.110.153, 185.199.111.153).
11. **Suchkonsole:** nach dem Livegang die Domain bestätigen und die Sitemap einreichen.
12. **Gemeinsame Astro-Basis** (`site-kit/astro`) übernehmen, sobald sie Websites ohne Postadresse zulässt.
13. **DMARC** bei Hostpoint für `nicolasbrivio.ch` eintragen, zum Beispiel zuerst mit `p=none`.
