# Archivprobe mit Bildbeiträgen, 27.11.2026

Kurz: 48 freigegebene Bildbeiträge gingen in das Archivpaket. Sie wurden in eine leere Instanz übernommen und sind
dort unter denselben Kennungen Byte für Byte gleich abrufbar. Ein zweiter Export ergab dieselben 195 Prüfsummen.
Abgelehnte und wartende Bilder waren nicht im Paket. Lehrkraft, Gruppen, Familien und Bilder sind **simuliert**: Ein
Programm spielt sie nach. Ein MB sind hier 1.000.000 Byte.

Die erste Archivprobe (`../2026-11-15-gesamt/archiv.json`) lief auf der Datenbank des Lasttests. Dort war kein
Bildbeitrag freigegeben (`bildbeitraege: 0`). Diese Probe schließt die Lücke. App und Server sind dabei unverändert;
neu sind nur das Prüfskript und die Gegenproben.

## Ablauf

Stand `847e724` (`stand.txt`), am 27.11.2026 von 22:58 bis 22:59 Uhr deutscher Zeit, mit `tools/archivprobe.sh`. Jeder
Schritt endete mit Rückgabe 0 (`rueckgaben.txt`).

1. **Anlegen.** Eine Lehrkraft meldet sich mit einem Zugangsschlüssel an. Sie legt drei Lerngruppen an (Klasse 4, 6
   und 8), je eine Quest über die vier Orte und je 16 Gruppen. Jede Gruppe tritt mit ihrem Code bei, wie in der App.
2. **Bilder erzeugen.** Im Chrome des Prüfcontainers entstehen 57 Collagen mit dem Collage-Modul der App
   (`spiele/collage`). Grundlage sind die 16 echten Sammelstücke, je Bild 1 bis 12 Stücke, mit wechselnder Anordnung,
   Größe und Farbstimmung. Jedes Bild ist ein PNG mit 2048 × 2048 Pixeln (1,3 bis 3,4 MB) mit einer WebP-Vorschau von
   höchstens 512 × 512 Pixeln.
3. **Übertragen und entscheiden.** 48 Schulgruppen übertragen ihr Bild mit dem Gerätetoken, es wartet dann auf die
   Lehrkraft. 9 Familien übertragen mit eigener Freigabe. Je Quest gibt die Lehrkraft 13 Bilder frei, lehnt 2 ab und
   lässt 1 warten. Ein Bild wird ein zweites Mal übertragen, wie nach einem Netzabbruch; es entsteht kein zweiter
   Eintrag.
4. **Exportieren.** Das Archiv kommt aus der Verwaltung (`archiv.zip`, Umfang „archiv“), dazu das Bildpaket der
   Ausstellungs-Schnittstelle. Beide Pakete werden gegen das geprüft, was übertragen und freigegeben wurde.
5. **Übernehmen.** Die Datei `archiv.zip` kommt in eine leere Instanz. Deren Ausstellungs-Schnittstelle wird
   seitenweise abgefragt (je 10 Einträge), jedes Bild und jede Vorschau geladen und verglichen. Danach folgt ein
   zweiter Export aus der neuen Instanz.
6. **Ohne diese Software prüfen.** `unzip` und `sha256sum -c` laufen in einem Alpine-Container, so wie es
   `data/LIESMICH.txt` im Paket beschreibt. Dazu kommt ein eigener Prüfer in Python, nur mit der Standardbibliothek
   und ohne den Code der App (`tools/bagit-gegenprobe.py`).
7. **Fehlerprobe.** In einem Bild des Pakets wird ein Byte verändert.

## Ergebnis

| Prüfung | Ergebnis | Datei |
|---|---|---|
| Bilder | 57 erzeugt: 48 freigegeben (39 Schule, 9 Familie), 6 abgelehnt, 3 wartend; Vorschau immer WebP | `archivprobe.json` → `bildbeitraege` |
| Wiederholte Übertragung | Antwort 200, kein zweiter Eintrag | `wiederholteUebertragung` |
| Export aus der Verwaltung | 195 Dateien (95 Inhaltsdateien, 48 Bilder, 48 Vorschauen, Bildliste als JSON und CSV, Konfiguration, Hinweisdatei), 124,3 MB, in 2,3 s; BagIt ohne Fehler | `export` |
| Vollständigkeit | genau die 48 freigegebenen Bilder; jedes Bild und jede Vorschau Byte für Byte wie übertragen; Metadaten gleich; 0 abgelehnte oder wartende Kennungen, 0 Gruppennamen in der Bildliste | `export.vollstaendig`, `bytesWieUebertragen`, `metadatenGleich` |
| Bildpaket der Ausstellung | dieselben 48 Bilder, ohne Inhaltsdateien, 119,9 MB | `exportAusstellung` |
| Übernahme in die leere Instanz | 95 Inhaltsdateien und 48 Bildbeiträge in 1,2 s; 0 Inhaltsfehler | `uebernahme` |
| Gleiche Kennungen | 48 von 48: gleiche Kennung, gleiche Adresse, gleiche Bytes, gleiche Metadaten, über 5 Seiten der Schnittstelle | `uebernahme.ausstellung` |
| Zweiter Export | alle 195 Dateien mit gleicher Prüfsumme | `zweiterExport` |
| `sha256sum -c` | 198 von 198 „OK“ (195 Datendateien, 3 Tag-Dateien); Bildpaket 103 von 103 | `archivprobe/sha256sum-*.txt` |
| Prüfer in Python | beide Pakete ohne Fehler: alle SHA-256 gleich, Payload-Oxum stimmt, 48 PNG mit 2048 × 2048, 48 Vorschauen | `archivprobe/gegenprobe-python.json` |
| Fehlerprobe | das veränderte Byte wird als genau eine falsche Prüfsumme gemeldet; die Übernahme wird verweigert, 0 Bilder übernommen | `gegenprobe` |

`archivprobe/manifest-sha256.txt` ist das Manifest des Pakets aus der Verwaltung, `archivprobe/bildbeitraege-index.json`
seine Bildliste. Die ZIP-Pakete selbst (über 100 MB) liegen nur auf dem Messrechner. Ihre SHA-256:

```
1875c5434c162fdafba24c21ddc68acc8646e1b2dece36da404eb2810411f7fa  spurensuche-archiv.zip
91b8c610db7b53e2779e50d6172c49fa5cd8df1138a9dc0e637a5752f0921098  ausstellung-archiv.zip
```

## Grenzen

- Lehrkraft, Gruppen, Familien und Entscheidungen sind simuliert. Die Bilder sind echte Ausgaben des Collage-Moduls,
  aber nicht von Kindern gestaltet.
- Gemessen wurde eine kleine Instanz auf einem Rechner. Wie lange Export und Übernahme bei Tausenden Bildern dauern,
  zeigt diese Probe nicht.
- Das Zielsystem ist hier eine zweite Instanz derselben Software. Eine Übernahme in eine andere Software bleibt eine
  eigene Probemigration mit Zuordnungsliste.
