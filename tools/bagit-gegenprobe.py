#!/usr/bin/env python3
"""Unabhängige Gegenprobe von BagIt-Paketen in ZIP (BagIt 1.0, RFC 8493), nur mit der Python-Standardbibliothek.

Geschrieben ohne den Code der Anwendung (server/archiv.js), damit ein Fehler dort nicht auch hier steckt. Prüft je Paket:
ZIP-Prüfsummen (CRC), genau ein Wurzelordner, bagit.txt (Version 1.0, UTF-8), jede Zeile in manifest-sha256.txt (Datei
vorhanden, SHA-256 stimmt), jede Datei unter data/ steht im Manifest, Payload-Oxum in bag-info.txt, tagmanifest-sha256.txt.
Zählt dazu die Bildbeiträge: PNG mit 2048 × 2048 Pixeln (aus dem IHDR-Kopf), Vorschau, Eintrag in index.json.

Aufruf: python3 -I tools/bagit-gegenprobe.py <paket.zip> [<paket.zip> ...]
Ausgabe: JSON auf stdout; Rückgabe 0 nur, wenn jedes Paket in Ordnung ist.
"""
import hashlib
import json
import re
import struct
import sys
import zipfile

UUID = r"[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}"


def pruefe(pfad):
    fehler = []
    with zipfile.ZipFile(pfad) as z:
        kaputt = z.testzip()
        if kaputt:
            fehler.append(f"ZIP-Prüfsumme falsch: {kaputt}")
        namen = [n for n in z.namelist() if not n.endswith("/")]
        wurzeln = sorted({n.split("/", 1)[0] for n in namen})
        if len(wurzeln) != 1:
            fehler.append(f"nicht genau ein Wurzelordner: {wurzeln}")
        w = wurzeln[0]

        def lies(name):
            return z.read(f"{w}/{name}")

        bagit = lies("bagit.txt").decode("utf-8").splitlines()
        if bagit[:2] != ["BagIt-Version: 1.0", "Tag-File-Character-Encoding: UTF-8"]:
            fehler.append(f"bagit.txt: {bagit[:2]}")

        manifest = {}
        for zeile in lies("manifest-sha256.txt").decode("utf-8").splitlines():
            if zeile.strip():
                summe, name = zeile.split(None, 1)
                manifest[name] = summe
        nutzlast = [n[len(w) + 1:] for n in namen if n.startswith(f"{w}/data/")]
        bytes_gesamt = 0
        gleich = 0
        for name in nutzlast:
            inhalt = lies(name)
            bytes_gesamt += len(inhalt)
            if name not in manifest:
                fehler.append(f"nicht im Manifest: {name}")
            elif hashlib.sha256(inhalt).hexdigest() == manifest[name]:
                gleich += 1
            else:
                fehler.append(f"SHA-256 falsch: {name}")
        for name in manifest:
            if name not in nutzlast:
                fehler.append(f"im Manifest, aber nicht im Paket: {name}")

        info = lies("bag-info.txt").decode("utf-8")
        oxum = re.search(r"^Payload-Oxum: (\d+)\.(\d+)$", info, re.M)
        if not oxum or (int(oxum.group(1)), int(oxum.group(2))) != (bytes_gesamt, len(nutzlast)):
            fehler.append(f"Payload-Oxum stimmt nicht: {oxum.group(0) if oxum else 'fehlt'} gegen {bytes_gesamt}.{len(nutzlast)}")

        tag_gleich = 0
        for zeile in lies("tagmanifest-sha256.txt").decode("utf-8").splitlines():
            if zeile.strip():
                summe, name = zeile.split(None, 1)
                if hashlib.sha256(lies(name)).hexdigest() == summe:
                    tag_gleich += 1
                else:
                    fehler.append(f"Tag-Manifest falsch: {name}")

        pngs = [n for n in nutzlast if re.fullmatch(rf"data/bildbeitraege/{UUID}\.png", n)]
        png_2048 = 0
        for n in pngs:
            kopf = lies(n)[:24]
            if kopf[:8] == b"\x89PNG\r\n\x1a\n" and kopf[12:16] == b"IHDR" and struct.unpack(">II", kopf[16:24]) == (2048, 2048):
                png_2048 += 1
        vorschauen = [n for n in nutzlast if re.fullmatch(rf"data/bildbeitraege/{UUID}-vorschau\.(webp|jpg)", n)]
        index = json.loads(lies("data/bildbeitraege/index.json"))
        im_index = {e["kennung"] for e in index}
        bilder_ohne_index = [n for n in pngs if n.rsplit("/", 1)[1][:-4] not in im_index]
        if len(index) != len(pngs) or bilder_ohne_index:
            fehler.append(f"index.json {len(index)} Einträge, {len(pngs)} Bilder")
        if png_2048 != len(pngs):
            fehler.append(f"{len(pngs) - png_2048} Bilder nicht 2048 × 2048")
        if len(vorschauen) != len(pngs):
            fehler.append(f"{len(vorschauen)} Vorschauen zu {len(pngs)} Bildern")

    return {
        "paket": pfad.rsplit("/", 1)[-1], "ok": not fehler, "fehler": fehler,
        "dateienNutzlast": len(nutzlast), "bytesNutzlast": bytes_gesamt, "sha256Gleich": gleich,
        "tagdateienGleich": tag_gleich, "bildbeitraege": len(pngs), "png2048": png_2048,
        "vorschauen": len(vorschauen), "indexEintraege": len(index),
    }


if __name__ == "__main__":
    ergebnisse = [pruefe(p) for p in sys.argv[1:]]
    print(json.dumps({"werkzeug": f"Python {sys.version.split()[0]}, nur Standardbibliothek", "pakete": ergebnisse}, ensure_ascii=False, indent=2))
    sys.exit(0 if ergebnisse and all(e["ok"] for e in ergebnisse) else 1)
