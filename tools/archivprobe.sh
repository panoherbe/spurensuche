#!/usr/bin/env bash
# Archivprobe mit Bildbeiträgen (simuliert) auf dem Messrechner, in drei Schritten:
#   1. Browser-Prüflauf test/e2e/archivprobe.js gegen eine Instanz mit den echten Inhalten (Docker, wie die anderen
#      Prüfläufe): Collagen erzeugen, übertragen, freigeben, exportieren, in eine leere Instanz übernehmen, vergleichen.
#   2. Gegenprobe ohne diese Software, wie in data/LIESMICH.txt des Pakets beschrieben: unzip und sha256sum -c in einem
#      Alpine-Container.
#   3. Unabhängiger Prüfer in Python, nur Standardbibliothek (tools/bagit-gegenprobe.py).
# Aufruf: tools/archivprobe.sh nachweis/<datum>-archiv     (unter flock starten, damit keine andere Messung mitläuft)
# Umgebung: STAND (Commit der Code-Kopie für stand.txt; ohne Angabe der Commit des Klons, sonst „unbekannt“)
set -uo pipefail
ZIEL="${1:?Zielordner, z. B. nachweis/2026-11-27-archiv}"
mkdir -p "$ZIEL/archivprobe"
ZIEL="$(cd "$ZIEL" && pwd)"; ZIEL="${ZIEL#"$PWD"/}"   # relativ zum Repository: der Prüfcontainer sieht es unter /app
STAND="${STAND:-$(git rev-parse --short HEAD 2>/dev/null || echo unbekannt)}"
export UID_GID="$(id -u):$(id -g)"
: > "$ZIEL/rueckgaben.txt"
echo "$STAND" > "$ZIEL/stand.txt"
uptime > "$ZIEL/rechner-vorher.txt"; nproc >> "$ZIEL/rechner-vorher.txt"
ergebnis() { echo "$2=$1" >> "$ZIEL/rueckgaben.txt"; echo "== $(date -u +%H:%M:%S) $2: Rückgabe $1"; }

AUSGABE="$ZIEL" PRUEFSKRIPT=test/e2e/archivprobe.js SPUR_TEST_INHALTE=/srv/spurensuche timeout 1800 \
  docker compose -p spur-archiv -f compose.test.yaml up --build --abort-on-container-exit --exit-code-from pruefer > "$ZIEL/archivprobe.log" 2>&1
ergebnis $? archivprobe
docker compose -p spur-archiv -f compose.test.yaml down -v > /dev/null 2>&1

for paket in spurensuche-archiv ausstellung-archiv; do
  docker run --rm -v "$PWD/$ZIEL/archivprobe":/p:ro alpine:3.22 sh -c \
    "cd /tmp && unzip -q /p/$paket.zip && cd spurensuche-archiv && sha256sum -c manifest-sha256.txt && sha256sum -c tagmanifest-sha256.txt" \
    > "$ZIEL/archivprobe/sha256sum-$paket.txt" 2>&1
  ergebnis $? "sha256sum_$paket"
done

python3 -I tools/bagit-gegenprobe.py "$ZIEL/archivprobe/spurensuche-archiv.zip" "$ZIEL/archivprobe/ausstellung-archiv.zip" \
  > "$ZIEL/archivprobe/gegenprobe-python.json"
ergebnis $? gegenprobe_python
uptime > "$ZIEL/rechner-nachher.txt"
