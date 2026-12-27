# VoxLookout

Windows-Panel fuer Discord-Sprachchats: Teilnehmer, Sprechanzeige, Beitritte und
Austritte sowie eine Reihenfolge nach Discord-Serverrollen. Discord kann dabei
im Hintergrund bleiben. Rollen lassen sich manuell zuweisen oder mit einem
eigenen Discord-Bot automatisch erfassen.

## Download

[Aktuelle Version und Downloads](https://github.com/Johnnny404/VoxLookout/releases/latest)

- Erstinstallation: die Setup.exe der aktuellen Version verwenden.
- Bestehende Installation: die Update.exe direkt ausfuehren, ohne Deinstallation.
- Ab Beta 0.0.1: Updates werden beim Start und alle vier Stunden gesucht. Neue
  Versionen koennen nach Signaturpruefung direkt aus der App installiert werden.

## Einrichtung und Quellcode

- [Anleitung und Windows-Build](CALL-PANEL.md)
- [Discord-Bot einrichten](BOT-EINRICHTUNG.md)
- [Automatische Updates und Releases](AUTO-UPDATES.md)
- [Aenderungen](CHANGELOG.md)

Der Bot benoetigt eine Einladung auf den jeweiligen Server. Er liest Rollen
ueber Discords HTTP-API und kann deshalb offline angezeigt werden. Bot-Token
werden ausschliesslich lokal in der Windows-Anmeldeinformationsverwaltung
gespeichert. Original-Overlayed-Telemetrie ist in VoxLookout deaktiviert.

## Herkunft und Lizenz

VoxLookout ist eine unabhaengige Anpassung von
[Overlayed](https://github.com/overlayeddev/overlayed), ausgehend von Commit
a34856d. Die [AGPL-3.0-Lizenz](LICENSE) gilt weiterhin. Die urspruengliche
Dokumentation bleibt unter [UPSTREAM-README.md](UPSTREAM-README.md) erhalten.
VoxLookout ist weder ein offizielles Overlayed-Release noch mit Discord verbunden.

Die benoetigte lokale Discord-Anbindung nutzt weiterhin die Original-Overlayed-
Infrastruktur. Der eigene Update-Kanal verwendet ausschliesslich dieses Repository
und den fest eingebauten oeffentlichen VoxLookout-Signierschluessel.

## Arbeitsspeicher

Ab Beta 0.0.2 wird die Einstellungsansicht erst beim Oeffnen geladen und beim
Schliessen freigegeben. Verlauf und Benachrichtigungen laufen im Hauptpanel weiter.
Der Verlauf umfasst bis zu 100 Ereignisse der aktuellen Sitzung. Updates werden
direkt auf die Festplatte geladen und vor dem Start signaturgeprueft.

Im Task-Manager die gesamte VoxLookout-Gruppe inklusive WebView2 vergleichen,
jeweils im selben Call und mit geschlossenen Einstellungen. Ein festes Maximum
von 50-60 MB wird nicht zugesichert. Der Verbrauch haengt auch von Call-Groesse,
Bildern und WebView2 ab.
