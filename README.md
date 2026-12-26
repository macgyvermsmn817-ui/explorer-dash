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
- Einheitliche Farblogik: grün normal/Idealbereich, blau kalt, orange Warnung, rot kritisch (Grenzen pro Sensor im Array `SENSORS`); min/max seit Verbindungsaufbau
- **Fehlercodes** lesen (Mode 03 gespeichert + Mode 07 vorläufig) – nur lesen, kein Löschen
- **CSV-Aufzeichnung** (Semikolon, Dezimalkomma → direkt Excel-tauglich), 2 Werte/Sek.
- **Log**: Rohkommunikation mit dem Adapter zur Fehlersuche – **Kopieren**, **Teilen** (als .txt), **Leeren**; bis 120.000 Zeilen gepuffert (≈ 4 Std. Fahrt)
- Bildschirm bleibt während der Verbindung an (Wake Lock, wird automatisch erneuert)
- **Automatische Neuverbindung** bei Verbindungsabriss + Wächter (10 s ohne Antwort → Neuaufbau)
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


## Verbindung, Neuverbindung & Log
- Reißt die BLE-Verbindung ab, ohne dass „Trennen“ getippt wurde, verbindet die App selbst neu
  (bis 40 Versuche, alle 3 s; im Hintergrund wird gewartet). Fahrmodus und Aufzeichnung laufen weiter.
- Wächter: kommt 10 s keine Antwort vom Adapter (z. B. App war von Android eingefroren), wird die Verbindung neu aufgebaut.
- Android friert Web-Apps im Hintergrund ein (App-Wechsel, Display aus). Im Log steht dann
  „App im Hintergrund / Display aus“ bzw. „App wieder im Vordergrund“.
- Log teilen: Log → **Teilen** (Textdatei mit Kopfzeilen: Zeit, Status, Adapter, Protokoll) oder **Kopieren**.

## Ford-Werte – Stand der Entschlüsselung
| Steuergerät | Kennung | Bedeutung | Status |
|---|---|---|---|
| PCM 7E0 | 22 1E18 (letztes Byte) | Wählhebel: 06 = P, 0C = R, 05 = N, 09 = D | bestätigt; 0D = Zwischencode beim Umlegen D→P (wird ignoriert, unbekannte Codes erst nach 3 gleichen Lesungen) |
| PCM 7E0 | 22 1E04 | Statusbits: 0x02 = Start erlaubt (P/N), 0x20 = Fahrstufe eingelegt (R/D) | bestätigt, in der App nicht genutzt |
| PCM 7E0 | 22 1E12 | aktueller Gang (1–6) | **bestätigt** 19.12.2026 (D: 1→5 beim Beschleunigen, zurück beim Bremsen) |
| PCM 7E0 | 22 1E1C | Getriebeöltemperatur, 16 Bit / 16 = °C | bestätigt |
| PCM 7E0 | 22 1E33 / 1E36 | 379 bei Vorwärts- bzw. Rückwärtskupplung | beobachtet |
| PCM 7E0 | 22 1E2A | unklar (keine Turbinendrehzahl) | offen |
| PCM 7E0 | 22 16E8 | Lichtmaschine – bisher immer 0 | nicht nutzbar |
| PCM 7E0 | 22 1310 | Motoröltemperatur (Versuch) | Explorer 3.5 liefert vermutlich nichts |
| BCM 726 | 22 2813–2816 (Zuordnung am Auto geprüft: 2813 VR · 2814 HR · 2815 HL · 2816 VL, umschaltbar) | Reifendruck VL/VR/HR/HL, 16 Bit / 20 = psi | bestätigt (Solldruck 22 2827/2828 = 35 psi) |
| BCM 726 | 22 4028 / 4029 | Batterie-Ladezustand % / Batterietemperatur (A−40) | plausibel |
| PCM 7E0 | Mode 06 MID A2–A7, TID 0C | Zündaussetzer je Zylinder | Standard |
| PCM 7E0 | 01 32 | Tankdruck Tankentlüftung (Pa, vorzeichenbehaftet /4) – Diagnose P1450 | Standard |
| TCM 7E1, IPC 720 | – | antworten nicht (nicht vorhanden bzw. MS-CAN) | – |

Bekannter Fehlercode (12/2026): **P1450** vorläufig (EVAP, „Unable to Bleed Up Fuel Tank Vacuum“) – beim 3.5 V6 meist Spülventil (Canister Purge Valve).

## Update aufs Handy
App zweimal schließen und neu öffnen. Hängt ein GitHub-Pages-Deploy, hilft ein leerer Commit.
`sw.js`: Cache-Version bei jedem Update hochzählen.

## GPS-Tempolimit – Aktualisierung (12/2026)
- Straßenabgleich läuft bei **jedem** GPS-Punkt, auch während ein Kartenabruf noch läuft (vorher blieb das alte Limit bis zum Ende des Abrufs stehen → verzögerte Wechsel 30 → 50).
- Karte wird **in Fahrtrichtung voraus** geladen (Mitte 400 m voraus, Umkreis 1,2 km, Nachladen ab 450 m Abstand).
- Abruf max. 20 s je Server; bei Fehlern Wartezeit 5/10/20/40/60 s statt Dauerabfragen (verhindert Sperre durch Overpass).
- Wohnstraßen (`highway=residential`) ohne Schild-Tag gelten als **50 innerorts (abgeleitet)**.
- Log: jeder Limitwechsel und jeder Kartenabruf (mit Dauer) wird protokolliert.

## Fehlerprotokoll (dauerhaft)
Unter **Fehlercodes** → *Fehlerprotokoll* wird jeder erkannte Fehler gespeichert (localStorage, auch ohne Verbindung einsehbar):
- Code, Steuergerät, deutsche Beschreibung (häufige Codes hinterlegt, sonst Einordnung nach Bereich), Status
  (OBD: bestätigt/vorläufig/dauerhaft per Mode 03/07/0A; UDS-Statusbits einzeln aufgeschlüsselt, PCM zusätzlich per `19 02 FF`)
- erstmals erkannt / zuletzt gemeldet / nicht mehr gemeldet seit (Datum + Uhrzeit = Zeitpunkt der Erkennung durch die App; Ford-Steuergeräte haben keine Uhr)
- Auftreten: Anzahl Fahrten, Wiederauftreten, Abfragen
- Umstände bei Erkennung (Tempo, Drehzahl, Kühlmittel, Spannung, Hebel), Ort (GPS, Link auf OpenStreetMap), km/Warmläufe seit Fehlerlöschen
- **Freeze Frame** (Mode 02) beim PCM: vom Steuergerät beim Auftreten gespeicherte Betriebsdaten
- Bericht kopieren/teilen (Textdatei), Protokoll leeren (nur App – der Fehlerspeicher im Auto bleibt unverändert)
- Neuer Fehler: Log-Eintrag „NEUER FEHLER“ und kurze Vibration

## Beobachten (Werte entschlüsseln)
Ford-Scan-Bereich → *Beobachten*: liest die beim letzten Scan gefundenen Kennungen fortlaufend (Fahrwerk- oder Motor-/Getriebe-Scan,
beide werden getrennt gespeichert) und hebt Änderungen hervor (min/max, Anzahl, 2-Byte-Werte zusätzlich mit Vorzeichen).
Markierungs-Knöpfe (Lenkrad Mitte/links/rechts, Rollen, Gas im Stand, frei) halten Momentaufnahmen fest.
Ergebnis kopieren/teilen → im Chat auswerten. Nur lesend; normale Anzeigen pausieren währenddessen.

Fahrwerk-Scan 19.12.2026 (Stand, P, Leerlauf 617): ABS 760 antwortet (20 Kennungen, fast alle 0 im Stand), AWD 703 keine Antwort,
PSCM 730 / SCCM 724 je 1 Kennung, PCM 22 0308 = 600 (vermutl. Soll-Leerlauf), ABS 22 DD01 = FF FF FF (kein km-Stand).

## Zündung aus / Ruhemodus (19.12.2026)
- Kommt ca. 3 s keine Drehzahl mehr, pausiert die App die volle Abfrage (weckt sonst ständig Steuergeräte → Batterie).
- BLE bleibt verbunden; alle 10 s Batteriespannung am Adapter (ATRV, ohne CAN-Verkehr) + Prüfung auf Zündung an → automatischer Neustart.
- Nach 10 Min. ohne Zündung: Verbindung wird beendet. Verbinden bei ausgeschalteter Zündung führt direkt in diesen Wartemodus.
- Fehlerprotokoll: antwortet das PCM nicht (Zündung aus), werden PCM-Fehler nicht mehr fälschlich als „nicht mehr gemeldet“ markiert.
- Kartenabruf: dritter Overpass-Server (private.coffee) als Ausweichserver.

## Fahrt-Log 19.12.2026 (Abend) – Verbesserungen
- Gang 6 bestätigt (68 km/h).
- **Kartenspeicher**: Straßen-Kacheln (≈ 1 × 1 km, Umkreis 1,5 km) werden 30 Tage im Gerät gehalten (Cache API `explorer-osm-v1`).
  Bekannte Strecken laden sofort, auch wenn alle Overpass-Server überlastet sind; bei Serverausfall wird eine ältere Kachel genutzt.
  Abfrage ohne `service`-Wege (Parkplätze/Zufahrten) und nur mit benötigten Tags → kleiner und schneller.
- Service Worker cacht nur eigene GET-Anfragen und löscht beim Update nur `explorer-dash-*`-Caches (Kartenspeicher bleibt).
- Fehlerspeicher: Steuergeräte, die beim Verbinden nicht antworten (z. B. ABS kurz nach Zündung an), werden alle 4 Abfragen erneut angefragt.
- Abgestellt: Der Veepeak-Adapter trennt Bluetooth wenige Sekunden nach Motor aus (Spannung < ~12 V). Die App erkennt das und versucht
  ruhig alle 15 s (bis 30 Min.) neu zu verbinden – Statuszeile „Auto aus – Adapter schläft“.

## Cockpit: Antrieb je Rad (Stufe 1)
Linien vom Fahrzeug zu den Rädern: **grün** = angetrieben (Vorderachse bei laufendem Motor, Grundantrieb),
**grau gestrichelt** = nicht angetrieben bzw. noch unbekannt (Hinterachse/Kardan – Allrad-Daten fehlen noch),
**blinkend** = Meldung am Rad: rot bei radbezogenem ABS-Fehler (C0035/C0040/C0045/C0050, C1145/C1155/C1165/C1175,
C1233–C1236) oder kritischem Reifendruck, orange bei Reifendruck-Warnung.
Geplant: Hinterachse aktiv (Allrad-Scan), Schlupf aus Raddrehzahlen, ESP-/Traktionseingriffe (Beobachten-Rolltest).

## Tankentlüftungs-Tests (automatisch)
Aus dem Tankdruck (PID 32) erkennt die App Testphasen der Tankentlüftung: Unterdruck tiefer als −900 Pa, mindestens 30 s gehalten.
Ergebnis je Test im Log und im Fehlerprotokoll (auch im geteilten Bericht): **belüftet in x s ✔** (normal, < 20 s),
**Belüftung langsam** (> 20 s), **Unterdruck baut sich nicht ab** (> 10 min bei laufendem Motor → Verdacht P1450, Vibration),
**übermäßiger Unterdruck** (< −2.500 Pa), **nicht beendet** (Motor aus/Verbindung weg). Flache Senken = normale Spülung, werden ignoriert.
- **Tankentlüftungs-Test (diese Fahrt)** – PID 01 41, Bit EVAP: nicht aktiv / läuft / fertig ✔ (Wechsel auf „fertig“ → Log + Vibration).
- **Tankentlüftungs-Test (seit Fehlerlöschen)** – PID 01 01: offen / fertig ✔ (am 24.12.2026: offen).
- **Test durchgefallen (erkannt)**: Setzt das Steuergerät in einer Fahrt das Bit „in diesem Fahrzyklus fehlerhaft“, hält die App das einmal je Fahrt fest (Zeit, Ort, Tankdruck, letzter erkannter Tankentlüftungs-Test) – im Protokoll und im Bericht.
- Während eines erkannten Tankentlüftungs-Tests wird der Tankdruck jede Runde gelesen (≈1–2 s statt ≈7 s), damit die Belüftungszeit genau gemessen wird.
