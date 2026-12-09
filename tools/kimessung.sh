#!/usr/bin/env bash
# Messung KI-Bild (Option 1) auf dem Messrechner mit Grafikkarte: compose.ki.yaml (Instanz, KI-Bilddienst, Chrome,
# Prüflauf test/e2e/kibild.js). Aufruf: tools/kimessung.sh nachweis/<datum>-ki   (unter flock starten)
# Umgebung: HF_HOME_HOST (Hugging-Face-Zwischenspeicher mit black-forest-labs/FLUX.2-klein-4B), STAND
set -uo pipefail
ZIEL="${1:?Zielordner, z. B. nachweis/2026-12-10-ki}"
mkdir -p "$ZIEL"
ZIEL="$(cd "$ZIEL" && pwd)"; ZIEL="${ZIEL#"$PWD"/}"
echo "${STAND:-$(git rev-parse --short HEAD 2>/dev/null || echo unbekannt)}" > "$ZIEL/stand.txt"
uptime > "$ZIEL/rechner-vorher.txt"; nproc >> "$ZIEL/rechner-vorher.txt"
nvidia-smi --query-gpu=name,memory.total,driver_version --format=csv,noheader > "$ZIEL/grafikkarte.txt" 2>&1
export UID_GID="$(id -u):$(id -g)" HF_HOME_HOST="${HF_HOME_HOST:-$HOME/.cache/huggingface}"
AUSGABE="$ZIEL" timeout 2400 docker compose -p spur-ki -f compose.ki.yaml up --build --abort-on-container-exit --exit-code-from pruefer > "$ZIEL/kibild.log" 2>&1
echo "kibild=$?" > "$ZIEL/rueckgaben.txt"
docker compose -p spur-ki -f compose.ki.yaml logs ki > "$ZIEL/ki-dienst.log" 2>&1
docker compose -p spur-ki -f compose.ki.yaml down -v > /dev/null 2>&1
uptime > "$ZIEL/rechner-nachher.txt"
cat "$ZIEL/rueckgaben.txt"
