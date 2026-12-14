# Explorer Dash – OBD2-Dashboard

Web-App (PWA) für Chrome auf Android. Spricht über **Web Bluetooth** direkt mit dem
**Veepeak OBDCheck BLE** (ELM327, BLE-Service `FFF0`).

## Voraussetzungen
- Android-Handy mit **Chrome** (nicht Samsung Internet/Firefox)
- Auslieferung über **HTTPS** – Web Bluetooth funktioniert nicht über `http://` oder `file://`
- Car Scanner vorher **schließen** – der BLE-Adapter akzeptiert nur eine Verbindung
- Adapter **nicht** in den Android-Bluetooth-Einstellungen koppeln; die App verbindet selbst

## Hosting (eine Variante wählen)
| Variante | Aufwand |
|---|---|
| **GitHub Pages**: Repo anlegen, Dateien hochladen, Settings → Pages → Branch `main` | 5 Min., kostenlos |
| **Netlify Drop** (app.netlify.com/drop): Ordner per Drag & Drop hochladen | 2 Min. |
| **Homelab**: Ordner hinter den Reverse-Proxy mit gültigem Zertifikat legen (nginx/Caddy/Traefik, statische Dateien) | im Auto nur mit Mobilfunk erreichbar → danach greift der Offline-Cache |

Dank Service Worker läuft die App nach dem ersten Laden auch **offline**.

## Installation auf dem Handy
1. URL in Chrome öffnen → Menü ⋮ → **„Zum Startbildschirm hinzufügen“ / „App installieren“**
2. Zündung an (oder Motor laufen lassen), App öffnen → **Verbinden** → Gerät `VEEPEAK`/`OBDBLE` wählen
3. Standortberechtigung/Bluetooth-Berechtigung erlauben (Android verlangt das für BLE-Scans)

## Funktionen
- Live-Werte: Drehzahl, Tempo, Kühlmittel, **Getriebeöl (Ford-PID 22 1E1C)**, Motoröl*, Ansaugluft,
  Außentemp., Batteriespannung (Adapter + PCM), Last, Drosselklappe, MAF, Verbrauch (aus MAF berechnet),
  Saugrohrdruck, Zündzeitpunkt, Tank, Laufzeit, Kraftstofftrimm Bank 1/2
- Nicht unterstützte PIDs werden automatisch erkannt und ausgegraut (`n/v`)
- Farbige Warnschwellen (gelb/rot), min/max seit Verbindungsaufbau
- **Fehlercodes** lesen (Mode 03 gespeichert + Mode 07 vorläufig) – nur lesen, kein Löschen
- **CSV-Aufzeichnung** (Semikolon, Dezimalkomma → direkt Excel-tauglich), 2 Werte/Sek.
- **Log**: Rohkommunikation mit dem Adapter zur Fehlersuche
- Bildschirm bleibt während der Verbindung an (Wake Lock)
- Demo-Modus zum Testen ohne Auto

\* Motoröltemperatur (PID 5C) wird vom 2012er PCM vermutlich nicht geliefert → `n/v`.

## Getriebeöltemperatur – bitte gegenprüfen
Die Ford-PID `22 1E1C` (Formel: vorzeichenbehaftet 16 Bit / 16 = °C) wird zuerst am PCM (`7E0`),
dann am TCM (`7E1`) abgefragt. Nach 15–20 Min. Fahrt sollte der Wert grob im Bereich
70–95 °C liegen und ähnlich wie Car Scanners Ford-Wert sein. Wenn er unplausibel ist, im Log nach
`221E1C` schauen und die Formel in `readSensor()` anpassen.

## Grenzwerte anpassen
In `index.html` oben im Array `SENSORS`: `warnHi`, `critHi`, `warnLo`, `critLo`.

## Wählhebel (Ford 22 1E18)
Letztes Byte der PCM-Antwort auf `22 1E18`: `06` = P, `0C` = R, `05` = N, `09` = D (am 13.12.2026 im Stand ermittelt).
Jeder andere Code wird als M angezeigt (der Hebel kennt nur P/R/N/D/M); der Code steht einmalig im Log und in der CSV als M(XX). Zusätzlich läuft `22 1E12` als Testwert „Gang? roh“ mit,
um bei einer Fahrt in M die Gang-Codes zu bestätigen.

## Kombi-Balken (Fahrseite)
Im Bearbeiten-Modus stehen ganz oben in der Auswahl (⧉):
- **Wählhebel + Gang**: Buchstabe P/R/N/D, daneben ein eigenes Feld mit dem Gang 1–6 (nur in D oder M). Der Gang aus `22 1E12` ist noch unbestätigt und trägt deshalb ein „?“ (`GEAR_CONFIRMED` in `index.html`).
- **Reifendruck vorne / hinten**: links und rechts in einem Balken, jede Seite mit eigener Warnfarbe. Immer nebeneinander (links | rechts), die Schrift passt sich der Feldbreite an.

## Fehlercode-Überwachung („Fehler“)
Etwa alle 30 Messzyklen: PCM per Mode 01/01 (Motorleuchte), 03 (gespeichert) und 07 (vorläufig);
weitere Steuergeräte (ABS 760, Airbag 737, Lenkung 730, BCM 726, Einparkhilfe 736) per UDS `19 02 FF`, sofern sie beim Verbinden antworten.
Farbe: grün = keine Fehler; orange = vorläufiger Motorfehler oder aktiver Fehler in einem anderen Steuergerät;
rot (blinkend) = Motorleuchte an, gespeicherter Motorfehler oder Steuergerät fordert Warnlampe an.
Reine Alt-Einträge anderer Steuergeräte zählen nicht, stehen aber im Log. Einmal gesehene Fehler bleiben bis zum Trennen stehen.

## Cockpit-Ansicht
Eigenes Layout „Cockpit“ (über ⊞ auf der Fahrseite): links Tempo mit Wählhebel/Gang, rechts Drehzahl mit Motorlast,
in der Mitte Statusleiste (zeigt die wichtigste Warnung aus allen überwachten Werten und Fehlercodes, sonst „Alle Systeme OK“
bzw. „Warmlauf“), Reifendruck am Fahrzeug, Kühlmittel, Getriebeöl, Batterie, Tank, Verbrauch, Fehler. Für Querformat optimiert.

## Fahrwerk-Scan (Entdeckung)
Im Ford-Scan-Bereich „Fahrwerk“ wählen: durchsucht ABS/ESP (760), AWD-Modul (703), Lenkung (730), Lenksäule (724)
und einen erweiterten PCM-Bereich nach Mode-22-Werten. Nicht antwortende Steuergeräte werden übersprungen.
Danach werden die Bereiche auf die Treffer eingegrenzt, damit Vergleichsscans (Fahrmodus, Lenkung, Bremse) schnell gehen.

## Tempo-Farben (Tempolimits mit Messtoleranz)
Grün, wenn die Geschwindigkeit innerhalb der Messtoleranz um ein deutsches Tempolimit liegt
(`SPEED_LIMITS` = 30, 50, 70, 80, 100, 120). Toleranz: bis 100 km/h 3 km/h, darüber 3 % (aufgerundet).
Ergibt: 27–33, 47–53, 67–73, 77–83, 97–104, 116–124 km/h. Gilt für Rundinstrument und Cockpit.

## GPS-Tempolimit
Hauptseite → „GPS-Tempolimit an“ (Standortfreigabe nötig). Lädt Straßen im Umkreis von 1 km über Overpass (OpenStreetMap),
neu nach ~700 m, und ordnet die Position per Abstand + Fahrtrichtung der Straße zu. Limit aus `maxspeed` (auch :forward/:backward,
Zonen, DE:urban = 50, DE:rural = 100, Autobahn ohne Limit = „frei“, verkehrsberuhigt ≈ 7). Mit bekanntem Limit färbt sich der Tacho:
grün im Toleranzband, orange darüber, rot ab Limit + 21 km/h. Cockpit zeigt ein Verkehrsschild im Tacho (gestrichelt = abgeleitet).
