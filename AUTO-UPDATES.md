# Automatische VoxLookout-Updates

Kanal: https://github.com/Johnnny404/VoxLookout

Erste oeffentliche Version: VoxLookout Beta 0.0.1.
Update-Datei: VoxLookout-Beta-0.0.1.exe. Der interne Build-Zaehler bleibt
fuer Updates aus den vorherigen Testversionen monoton und startet hier bei 0.6.6.
Oeffentlicher Name, Tag und Dateiname stehen in release-channel.json.

Ab 0.6.6 prueft die Windows-App beim Start und alle vier Stunden den eigenen
GitHub-Release-Kanal. Unter Einstellungen / General kann die Suche manuell
gestartet werden. Netzfehler verhindern nicht die Nutzung der Teilnehmerliste.
Neue Versionen erscheinen als Hinweis mit Versionsnummer und Aenderungsliste.
Erst nach einem Klick auf Aktualisieren wird heruntergeladen und installiert.

Die App prueft sowohl latest.json als auch die Programmdatei mit dem fest
eingebauten oeffentlichen Signierschluessel. Fremde Repository-URLs, manipulierte
Dateien, unpassende Versionsnummern und zu grosse Downloads werden abgelehnt.
Der Inno-Installer wartet auf das Ende der alten App und startet die aktualisierte
App wieder. Konfiguration, Serverraenge, Anmeldung und Bot-Token bleiben erhalten.

0.6.6 muss einmal als Update-Datei ueber die bisherige Installation eingespielt
werden. Aeltere Versionen haben noch keine eigene automatische Update-Suche.
Der integrierte Tauri-Updater fuer Original-Overlayed wird nicht weiterverwendet;
der eigene Ablauf unterstuetzt unseren vorhandenen Inno-Installer.

## Release erstellen

1. Patch-Version in Cargo.toml und beiden Tauri-Konfigurationen erhoehen.
2. Anwendung bauen, Update-Paket mit installer/Build-Installer.ps1 erzeugen
   und Upgrade sowie Signaturpruefung testen.
3. Quellcode mit Changelog in das eigene GitHub-Repository uebertragen.
4. scripts/Publish-Update.ps1 mit PackagePath, PrivateKeyPath und NotesPath
   starten. Ohne -Publish werden nur signierte Release-Dateien vorbereitet.
5. Nach Anmeldung der GitHub CLI mit -Publish erneut starten. Der Release
   wird erst nach vollstaendigem Asset-Upload oeffentlich geschaltet.

Zum Release gehoeren VoxLookout-<Version>-Update.exe, die zugehoerige .sig,
latest.json und latest.json.sig. Der vollstaendige Quellcode und die AGPL-Lizenz
liegen ausserdem im Update-Paket und im oeffentlichen Repository.

Der private Signierschluessel bleibt ausserhalb des Repositorys. Er muss sicher
gesichert werden; ein Ersatzschluessel wird von bereits installierten Apps nicht
automatisch akzeptiert. Nur der oeffentliche Schluessel steht in release-channel.json.
Bot-Token, persoenliche Konfigurationen und private .env-Dateien gehoeren niemals
in Git, Release-Assets oder das Quellcode-Archiv.
