#!/usr/bin/env bash
# Browser-Matrix auf dem Messrechner: QR-Decoder und Offline-Abgleich in Chromium, Firefox und WebKit (Playwright im
# Container, compose.browser.yaml). Aufruf: tools/browsermatrix.sh nachweis/<datum>-browser   (unter flock starten)
# Umgebung: STAND (Commit der Code-Kopie für stand.txt; ohne Angabe der Commit des Klons)
set -uo pipefail
ZIEL="${1:?Zielordner, z. B. nachweis/2026-12-10-browser}"
mkdir -p "$ZIEL"
ZIEL="$(cd "$ZIEL" && pwd)"; ZIEL="${ZIEL#"$PWD"/}"
echo "${STAND:-$(git rev-parse --short HEAD 2>/dev/null || echo unbekannt)}" > "$ZIEL/stand.txt"
uptime > "$ZIEL/rechner-vorher.txt"; nproc >> "$ZIEL/rechner-vorher.txt"
export UID_GID="$(id -u):$(id -g)"
AUSGABE="$ZIEL" timeout 1800 docker compose -p spur-matrix -f compose.browser.yaml up --build --abort-on-container-exit --exit-code-from pruefer > "$ZIEL/browsermatrix.log" 2>&1
echo "browsermatrix=$?" > "$ZIEL/rueckgaben.txt"
docker compose -p spur-matrix -f compose.browser.yaml down -v > /dev/null 2>&1
uptime > "$ZIEL/rechner-nachher.txt"
cat "$ZIEL/rueckgaben.txt"
