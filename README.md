# briv—io

Die Website von briv—io, dem Product Studio von Nicolas Brivio: Ideen, Experimente und Produkte, ein Projekt je Bildschirm. Statisch gebaut mit Astro, ausgeliefert über GitHub Pages unter `www.nicolasbrivio.ch`. Kein Formular, keine Messung, keine fremden Dienste.

## Arbeiten

Voraussetzung ist Node in der Version aus `.nvmrc`.

```sh
npm ci            # Abhängigkeiten nach Sperrdatei
npm run dev       # Vorschau unter http://localhost:4321
npm run pruefen   # bauen und alle Prüfungen laufen lassen
```

`npm run pruefen` braucht ein installiertes Google Chrome.

## Inhalte ändern

Alles, was sich ändert, liegt unter `inhalt/`, getrennt vom Code. Eine Änderung ist eine geänderte Datei und ein Push auf `main`.

| Datei | Inhalt |
| --- | --- |
| `inhalt/karten.json` | Die Projektkarten der Startseite in ihrer Reihenfolge. `foto` beschreibt das Bild (Alt-Text), `adresse` (optional) ist die Website des Projekts, `rueckseite` der Text, der beim Wenden erscheint: `was` (zwei Sätze), `gemacht` (ein Satz) und `stand`. Foto (`<id>.webp`, Format 4 zu 5) und weisses Logo liegen unter `src/assets/karten/` |
| `src/components/Buehne.astro` | Die Pointe jeder Karte beim Darüberfahren, die Bewegung dazu steht in `src/stile/karten.css`. Eine neue Karte braucht hier und in `Logo.astro` je einen Eintrag |
| `inhalt/projekte.json` | Die Projekte in ihrer Reihenfolge. Mit `bereit: true` hat ein Kapitel Titel, Zweck, Frage, Beschrieb und eine eigene Seite. Mit `bereit: false` ist es angekündigt und steht nur mit Namen da |
| `inhalt/texte.json` | Kopfangaben der Startseite, Impressum und Datenschutz |
| `inhalt/betrieb.json` | Name, Person und Mail, Postadresse freiwillig. Kopf, Fuss, Impressum und strukturierte Daten lesen hier |

**Titelblatt oder ganze Seite:** Solange in `inhalt/projekte.json` `"oeffentlich": false` steht, zeigt die Seite nur das Titelblatt mit Zeichen und Claim. Mit `true` erscheinen die Projekte auf der Startseite und ihre eigenen Seiten.

**Impressum und Datenschutz:** sind eingeschaltet (`"rechtOeffentlich": true` in `inhalt/texte.json`). Aus der Mail in `inhalt/betrieb.json` entsteht auch `/.well-known/security.txt`.

**Ein Kapitelbild einhängen:** Datei nach `src/assets/bilder/kapitel/` legen (Querformat, so gross wie vorhanden), im Kapitel `"bild": "<Dateiname ohne Endung>"` und `"bildAlt": "<die Szene in einem Satz>"` eintragen. Ohne Bild trägt das Kapitel seine Farbe (`feld`) und seine Nummer.

**Felder:** `tinte`, `nacht`, `rot`, `burgund`, `blau`, `oliv`, `ocker`. **Stand:** `Konzept`, `Experiment`, `In Arbeit`, `Live`. Kein Kapitel behauptet mehr, als es ist.

Der Bau prüft die Angaben. Er bricht ab, wenn ein Pflichtfeld fehlt, ein Bild keinen Alt-Text hat oder ein Titel mit Punkt endet.

`projekte.json`, `karten.json` und `texte.json` tragen `freigegeben`. Solange dort `false` steht, sind die Texte Entwürfe. Auf der Testadresse werden sie geduldet. Mit `SITE_STUFE=live` bricht der Bau ab, bis alles freigegeben ist und die Mail in `betrieb.json` steht.

## Aufbau

```
inhalt/         Inhalte (siehe oben)
src/assets/     Bilder, Schriften, Zeichen
src/stile/      Token, Grundstile, Startseite (karten.css), Unterseiten (blatt.css)
src/skripte/    Die Projektkarten: Pointe, Wenden, Mischen, Zugabe
src/layouts/    Seitengerüst mit Kopfangaben und strukturierten Daten
src/components/ Kopf, Fuss, Wortmarke
src/pages/      Startseite, Projektseiten, Recht, robots.txt, llms.txt
src/inhalt/     Einlesen und Prüfen der Inhalte
kern/           Gemeinsame Basis: Bau, Kopfangaben, Prüfungen. Nie von Hand ändern
projekt.mjs     Adresse, Seiten und Regeln dieser Website
pruefungen/     Farbpaare, Ausnahmen und die eigene Prüfung der Karten
werkzeuge/      Hilfen, die nur bei Bedarf laufen (Vorschaubild und Favicon: npm run markenbilder)
docs/           Entscheide und offene Punkte
```

## Prüfungen

| Befehl | Prüft |
| --- | --- |
| `pruefen:kern` | Ob die gemeinsame Basis unverändert ist |
| `pruefen:html` | Gültiges HTML |
| `pruefen:gate` | Kopfangaben, eine `h1`, Überschriftenfolge, Alt-Texte, Bildmasse, tote Verweise, Schreibweise, strukturierte Daten, Sitemap |
| `pruefen:umstellung` | Adressen, Sitemap und Suchsperre passend zur Stufe |
| `pruefen:kontrast` | Farbpaare aus `pruefungen/kontrast.json` gegen ihre Schwelle |
| `pruefen:vermerke` | Dateien, gebaute Seite und Commit-Texte auf Werkzeug-Vermerke |
| `pruefen:abhaengigkeiten` | Bekannte Sicherheitslücken, mit begründeten und befristeten Ausnahmen |
| `pruefen:browser` | Fünf Bildschirmbreiten in Chrome: kein Überlauf, keine Fehler, keine Abrufe nach aussen, WCAG 2.2 AA, Tastatur und Fokus. Dazu die Projektkarten (Pointe, Wenden, Mischen, Zugabe) und jede Seite ohne JavaScript |
| `pruefen:ladezeit` | Startseite wie auf einem mittleren Handy: grösstes Element unter 2,5 s, Layoutsprung unter 0,1, Gewicht unter 1 MB |

Hausregeln im Gate: kein ß, keine Gedankenstriche ausser in den Namen «briv—io» und «a—real», Guillemets statt gerader Anführungszeichen, keine Platzhalter, Titel ohne Punkt am Schluss.

## Veröffentlichung

Jeder Push auf `main` baut, prüft und veröffentlicht (`.github/workflows/seite.yml`). Schlägt eine Prüfung fehl, bleibt die bisherige Fassung online.

Einmalig in den Einstellungen des Repositorys:

1. **Pages**: unter «Build and deployment» als Quelle «GitHub Actions» wählen.
2. **Branches**: `main` schützen, Änderungen nur über Pull Request mit bestandener Prüfung «Bauen und prüfen».
3. **Security**: Dependabot-Meldungen einschalten.

Die Seite läuft unter `www.nicolasbrivio.ch`. Adresse und `vorab` stehen in `projekt.mjs`. Eine Variable (Settings, Variables, Actions) steuert die Stufe:

| Variable | Voreinstellung | Für den Livegang |
| --- | --- | --- |
| `SITE_STUFE` | `test` | `live` |

In der Stufe `test` sperren `robots.txt` und die Seiten selbst alle Suchmaschinen, auch unter der eigenen Domain. `live` verlangt freigegebene Texte und eine Mail in `inhalt/betrieb.json`. Mit `vorab: true` baut auch die Stufe `test` für die eigene Domain.

**Domain:** In den Pages-Einstellungen ist `www.nicolasbrivio.ch` als eigene Domain eingetragen. Beim Anbieter der Domain zeigt `www` als CNAME auf `nbrivio.github.io`, die Hauptdomain mit den A- und AAAA-Einträgen von GitHub Pages auf dieselbe Seite und leitet auf `www` weiter.

## Sicherheit

- Keine Tracker, keine fremden Skripte, keine fremden Schriften, keine Cookies, kein Formular. Die Seite überträgt nichts.
- Content Security Policy als Meta-Angabe mit Prüfsummen, Grundregel `default-src 'none'`. GitHub Pages erlaubt keine eigenen Server-Kopfzeilen.
- Das Repository ist öffentlich. Arbeitsunterlagen bleiben lokal, siehe `.gitignore`.
- Bewegung läuft nur mit Skript und nur, wenn keine reduzierte Bewegung gewünscht ist. Ohne beides steht jedes Kapitel ruhig da.
- Abhängigkeiten mit festen Versionen und Sperrdatei, Einrichtung ohne Installationsskripte, wöchentliche Aktualisierungsvorschläge.
- Workflow-Schritte sind auf Commit-Kennungen festgelegt, Rechte je Job auf das Nötige beschränkt.
