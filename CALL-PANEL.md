# VoxLookout

Lokale Erweiterung von Overlayed, basierend auf dem Quellcode von
https://github.com/overlayeddev/overlayed (Commit a34856d).
Die Lizenz AGPL-3.0 aus LICENSE gilt weiterhin. Dies ist eine eigene,
nicht vom Overlayed-Team veroeffentlichte Anpassung.

## Start unter Windows

Zur ersten Installation: VoxLookout-<Version>-Setup.exe oeffnen und dem Assistenten
folgen. Er bietet Sprachwahl, Lizenz, Zielordner, Startmenue-Ordner,
Desktop-Verknuepfung und optionalen Windows-Autostart. Die Installation
erfolgt fuer das aktuelle Benutzerkonto und erzeugt einen Eintrag unter
Windows / Installierte Apps. Die Deinstallation erhaelt die gemeinsamen
Overlayed-Einstellungen. Quellcode und Lizenz liegen im Installationsordner.

## Updates ab 0.6.5

Neue Aenderungen werden als VoxLookout-<Version>-Update.exe ausgeliefert.
VoxLookout ueber sein Symbol neben der Uhr beenden und die Update-Datei starten.
Discord kann im Hintergrund weiterlaufen. Auf Aktualisieren klicken und danach
VoxLookout starten. Eine vorherige Deinstallation ist nicht erforderlich.

Das Update erkennt die vorhandene Installation des aktuellen Windows-Kontos,
verwendet deren Ordner und behaelt Verknuepfungen und die Autostart-Auswahl bei.
Die lokale Konfiguration, Serverraenge, Anmeldung und der gespeicherte Bot-Token
werden nicht geloescht. Der Windows-Eintrag wird auf die neue Version aktualisiert.
Auch die vorherige Overlayed-Call-Panel-Anpassung wird ueber dieselbe AppId erkannt.
Original-Overlayed und portable Kopien sind keine installierte VoxLookout-Version.

Fehlt die Installation oder ist die Update-Version nicht neuer, wird nichts
veraendert. Das Update enthaelt Programmdatei, Anleitungen, Lizenz und Quellcode;
es ist kein binaeres Differenzpaket. Automatische Downloads aus der Anwendung
sind noch nicht aktiv: Dafuer fehlt ein eigener signierter Veroeffentlichungsweg.

Die portable Version startet so:

1. Das bisherige Overlayed ueber sein Symbol neben der Uhr beenden.
   Discord laeuft weiter; der Call bleibt verbunden.
2. VoxLookout.exe starten.
3. Falls Discord erneut nachfragt, die Verbindung selbst autorisieren.
4. Im Panel erscheinen die Teilnehmer und darunter die letzten Aenderungen.

Die installierte Originaldatei wird nicht ersetzt. Die Anpassung verwendet
dieselbe lokale Overlayed-Konfiguration und WebView-Datenablage, damit die
bestehenden Einstellungen und die vorhandene App-Anmeldung weiterverwendet
werden koennen. Die Original- und die angepasste Version nacheinander starten.

## Funktionen

- Teilnehmer mit Profilbild, Namen, Stummschaltung und Sprechanzeige.
- Beitritte und Austritte mit Uhrzeit direkt im Overlay.
- Unter Einstellungen / Configuration kann der Verlauf ausgeblendet und die
  Zahl sichtbarer Eintraege eingestellt werden (Standard: vier).
- Der Verlauf enthaelt hoechstens 100 Ereignisse der aktuellen Programmsitzung.
  Vorhandene Teilnehmer beim Start oder Callwechsel werden nicht als neue
  Beitritte gemeldet. Eine Neuverbindung erzeugt keine kuenstlichen Austritte.
- Unter Einstellungen / Raenge werden Rollen pro Server angelegt und sortiert.
  Teilnehmer im aktuellen Servercall lassen sich per Auswahl einem Rang zuordnen.
  Auf Speichern klicken. Die oberste Rolle steht im Overlay zuerst.
  Gleichrangige werden nach Namen sortiert; unzugeordnete Teilnehmer folgen.
- Rollen und Zuordnungen gelten fuer die jeweilige Server-ID und Nutzer-ID.
  Andere Server und private Calls uebernehmen diese Zuordnungen nicht.
- Unter Einstellungen / Bot laesst sich die automatische Rollenerfassung aktivieren.
  Die Einrichtung steht in BOT-EINRICHTUNG.md. Die aktuelle Server-ID und die
  Callteilnehmer bestimmen den Abgleich; ihre hoechste Discord-Rolle bestimmt
  die Reihenfolge. Der Abgleich erfolgt beim Callwechsel und alle 30 Sekunden.
  Die manuelle Liste bleibt unveraendert als Rueckfall erhalten.
- Anheften, Transparenz, Skalierung, Positionierung und vorhandene Hotkeys
  bleiben ueber Overlayed verfuegbar. Fuer Spiele den randlosen Fenstermodus nutzen.
- Automatische Upstream-Updates sind fuer diesen Build deaktiviert, damit sie
  die Anpassungen nicht ersetzen. Eine Aktualisierung erfordert einen neuen Build.

## Fuer Streaming

Discord muss im Hintergrund weiterlaufen. Es muss nicht sichtbar sein.
Das Panel kann auf einem anderen Monitor oder ueber dem Spiel liegen.
Ob es im Stream sichtbar ist, haengt von der verwendeten Aufnahmequelle ab;
der Build richtet keine OBS- oder TikTok-Live-Studio-Quelle ein.

## Bauen aus dem Quellcode

Voraussetzungen: Node.js, pnpm 9, Rust mit Windows-MSVC-Toolchain,
Microsoft C++ Build Tools, Windows SDK und WebView2.

Aus dem Repository-Stamm:

```text
pnpm install --frozen-lockfile
pnpm --filter desktop exec tsc --noEmit
pnpm --filter desktop exec node tests/run-tests.mjs
pnpm --filter desktop exec tauri build --config src-tauri/tauri.conf.callpanel.json --no-bundle
```

Das Ergebnis ist apps/desktop/src-tauri/target/release/overlayed.exe,
sofern kein abweichendes CARGO_TARGET_DIR gesetzt ist.

## Pruefung

TypeScript-Pruefung, Produktionsbuild und automatisierte Tests fuer
Teilnehmerereignisse, Callwechsel, doppelte Meldungen, Snapshot-Abgleich,
Rangreihenfolge, getrennte Serverzuordnungen, Bot-Antworten und Wartezeiten.

Der Installer wird mit Inno Setup 7 (x64) aus installer/CallPanel.iss gebaut.
installer/Build-Installer.ps1 erwartet die Parameter Compiler, PayloadDir
und SetupOutput und erstellt standardmaessig ein Update. -FullInstaller ist
nur fuer Erstinstallationen vorgesehen. Der Payload enthaelt Programmdatei, Anleitung, Lizenz,
Quellcode-Archiv, Installationshinweise und den digital signierten offiziellen
Microsoft-WebView2-Bootstrapper. Der Bootstrapper wird nur bei fehlender
Runtime gestartet.
