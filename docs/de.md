# TCAT Troyes

Verfolgen Sie das TCAT-Busnetz von Troyes (Troyes Champagne Métropole) in Gladys: Störungsmeldungen, Fahrzeuge im Einsatz und die nächste Abfahrt an einer Haltestelle. Die Integration liest die offenen Echtzeitdaten des Netzes (GTFS-Realtime, veröffentlicht auf transport.data.gouv.fr): kein Konto, kein API-Schlüssel. Sie arbeitet über die Cloud und nur für das Netz von Troyes (Frankreich).

## Installation

1. Öffnen Sie in Gladys **Integrationen** und dann den Store für externe Integrationen.
2. Suchen Sie **TCAT Troyes** und klicken Sie auf **Installieren**.
3. Warten Sie, bis der Container gestartet ist: Die Integration erscheint in der Liste.

## Konfiguration

- **Haltestellen-Kennung** (optional): die GTFS-`stop_id` der Haltestelle, deren nächste Abfahrt Sie sehen möchten. Sie steht in der Datei `stops.txt` der TCAT-GTFS-Daten. Leer lassen, um die nächste Abfahrt zu ignorieren.
- **Aktualisierungsintervall**: wie oft die Feeds gelesen werden (mindestens 60 s, standardmäßig 300 s).

Die Schaltfläche **TCAT-Feeds testen** prüft, ob die Daten lesbar sind.

## Nutzung

Legen Sie das Gerät **TCAT Troyes** im Reiter Erkennung an. Es liefert zwei Werte: **Aktive Meldungen** (Anzahl der laufenden Störungsmeldungen) und **Nächste Abfahrt** (Minuten, nur mit Haltestellen-Kennung). Sie können sie als Diagramm anzeigen und in Szenen verwenden.

## Szenen und Dashboards

- **Auslöser „Neue TCAT-Meldung"**: löst einmal pro neuer Meldung aus, nie für jene, die beim Start der Integration schon galten. Filter nach Auswirkung (Umleitung, kein Betrieb...). Variablen: Auswirkung, Linien, Titel, Beschreibung.
- **Aktion „TCAT-Netz aktualisieren"**: liest die Feeds sofort und liefert die Zahl der Meldungen, die Zahl der Fahrzeuge und die Minuten bis zur nächsten Abfahrt (-1, wenn keine).
- **Widget „TCAT-Netz"**: Meldungen, nächste Abfahrt, Fahrzeuge im Einsatz, die letzte Meldung und eine Schaltfläche zum Aktualisieren.

## Hilfe

Eine Frage oder ein Problem? Fragen Sie im [Gladys-Community-Forum](https://community.gladysassistant.com) oder eröffnen Sie ein Issue im [GitHub-Repository](https://github.com/gboulvin/gladys-tcat-troyes/issues). Daten: TCAT / Troyes Champagne Métropole, ODbL-Lizenz.
