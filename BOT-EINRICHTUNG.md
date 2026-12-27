# VoxLookout-Bot einrichten

1. https://discord.com/developers/applications oeffnen und eine Anwendung namens
   VoxLookout erstellen. Unter Bot den Bot-Token erzeugen bzw. zuruecksetzen.
2. VoxLookout starten und Einstellungen / Bot oeffnen. Den Token ausschliesslich
   dort eingeben und Pruefen und speichern anklicken.
3. Einladungslink kopieren anklicken. Ein Serveradmin muss den Bot ueber diesen
   Link auf dem jeweiligen Server hinzufuegen. Fuer weitere Server wiederholen.
4. Einem Server-Sprachkanal beitreten. Der Status unter Bot zeigt den Abgleich.
   Die hoechste zugewiesene Discord-Rolle bestimmt die Position im Panel.

Der Einladungslink fordert keine zusaetzlichen Serverberechtigungen an
(permissions=0). Administrator, Rollen verwalten und privilegierte Intents
sind fuer diese Umsetzung nicht erforderlich. Der Bot muss Servermitglied sein.

Der Bot arbeitet direkt im Windows-Panel ueber Discords HTTP-API. Daher kann er
in Discord offline erscheinen; fuer den Rollenabruf ist das normal. Es wird kein
weiteres Serverprogramm benoetigt. VoxLookout muss fuer den Abgleich laufen.

Abgeglichen wird beim Wechsel der Teilnehmer und alle 30 Sekunden nach dem
letzten abgeschlossenen Abruf. Discord-Wartezeiten werden beruecksichtigt.
Es werden nur Serverinformationen mit Rollen und die einzelnen aktuellen
Callteilnehmer gelesen, keine gesamte Mitgliederliste. Maximal 200 Teilnehmer
pro Abruf werden unterstuetzt. Private Calls haben keine Serverrollen.

Der Token wird in der Windows-Anmeldeinformationsverwaltung unter
CallPanel/DiscordBot gespeichert und nur vom nativen Programmteil an Discord
gesendet. Er wird nicht in config.json oder im Quellcode abgelegt. Token entfernen
loescht ihn aus der Anmeldeinformationsverwaltung. Bei einem zurueckgesetzten
Token bitte den neuen Token im Programm speichern.

Die manuelle Rangliste bleibt erhalten. Bei einem Fehler wird sie verwendet,
und das Panel zeigt einen Hinweis. Zur vollstaendigen Deaktivierung unter Bot
die automatische Rollenerfassung ausschalten und den Token entfernen.

Der Code und die Tests sind im mitinstallierten Quellcode.zip enthalten.
Ein Live-Test setzt eine eigene Discord-Anwendung und einen eingeladenen Bot voraus.
