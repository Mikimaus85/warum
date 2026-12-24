# Warum? – Mathe, Physik, Chemie (Version 1.1.0)

Private Lern-App für Klasse 7 bis Studium. Läuft offline, Daten liegen auf dem Gerät.

## Auf GitHub stellen
1. Neues öffentliches Repository anlegen, z. B. `warum`.
2. ZIP entpacken, alle Dateien (keine Unterordner) hochladen.
3. Settings → Pages → Branch `main` → Save.
4. Adresse öffnen (`https://NAME.github.io/warum/`), Teilen → Zum Home-Bildschirm.

## Google-Abgleich (freiwillig)
1. Google Cloud Console → vorhandene Client-ID → Autorisierte Weiterleitungs-URIs → Adresse der App mit `/` am Ende eintragen.
2. App → Elternbereich → Client-ID eintragen, Synchronisationsschlüssel erzeugen, verbinden.
3. Zweites Gerät: dieselbe Client-ID, derselbe Schlüssel. Bei verschiedenen Google-Konten zusätzlich denselben Ordner-Link.

Nie in dieses Repository laden: Sicherungsdateien, KI-Schlüssel, Synchronisationsschlüssel.

## Aufbau
- `themen-*.js` Inhalte und Aufgaben, `grafiken.js` interaktive Grafiken, `app.js` Oberfläche
- `tests.js` Tests, Titel, Pokale, Profilbild
- `speicher.js` Profile, `abgleich.js` Google Drive, `ki.js` KI-Lernhelfer, `pdf.js` PDF
- Bei Änderungen in `sw.js` die Versionsnummer erhöhen, sonst laden die Geräte das Update nicht.

Schriften: Bricolage Grotesque (SIL Open Font License), DejaVu Sans (freie Lizenz). PDF: jsPDF (MIT).
