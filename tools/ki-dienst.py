#!/usr/bin/env python3
"""KI-Bilddienst für das optionale KI-Bild: ein offenes Bildmodell hinter einer kleinen HTTP-Schnittstelle.

Die Spurensuche selbst enthält kein Modell. Sie schickt dem Dienst nur einen Auftrag, den sie aus geprüften Bausteinen
gebaut hat (spiele/collage/prompt.js), und zeigt das Bild mit der Kennzeichnung „KI-generiert“. Der Dienst ist
austauschbar: jede Software, die dieselbe Schnittstelle bedient, kann ihn ersetzen.

Schnittstelle (nur im internen Netz, nie öffentlich):
  GET  /status  -> {"modell": "...", "bereit": true}
  POST /bild    {"prompt": "<englisch>", "seed": <int>, "kante": 768}  ->  image/webp
                Kopfzeilen: X-Modell, X-Rechenzeit-Ms. Ein Auftrag nach dem anderen (eine Grafikkarte).

Stapelbetrieb (Beispielbilder vorab erzeugen):
  ki-dienst.py --stapel auftraege.json --ziel <ordner>
  auftraege.json: [{"schluessel": "...", "en": "...", "seed": 123}, ...]; schreibt <ordner>/<schluessel>.webp und
  <ordner>/stapel.json (Modell, Rechenzeit je Bild, SHA-256).

Modell: FLUX.2 [klein] 4B (black-forest-labs/FLUX.2-klein-4B, Apache-2.0), 4 Schritte, über diffusers. Läuft auf einer
Grafikkarte mit 12 GB (Textkodierer in 4 Bit). Umgebung: PYTORCH_CUDA_ALLOC_CONF=expandable_segments:True.
"""

import argparse
import hashlib
import io
import json
import sys
import threading
import time
import traceback
from http.server import BaseHTTPRequestHandler, HTTPServer

MODELL = "black-forest-labs/FLUX.2-klein-4B"
SCHRITTE = 4
_pipeline = None
_sperre = threading.Lock()


def pipeline():
    """Textkodierer (Qwen3) in 4 Bit, Bildmodell und Bilddekoder in bf16, alles auf der Grafikkarte (≈ 11 GB)."""
    global _pipeline
    if _pipeline is None:
        import torch
        from diffusers import Flux2KleinPipeline
        from transformers import BitsAndBytesConfig, Qwen3ForCausalLM

        kodierer = Qwen3ForCausalLM.from_pretrained(
            MODELL, subfolder="text_encoder", torch_dtype=torch.bfloat16, device_map={"": 0},
            quantization_config=BitsAndBytesConfig(load_in_4bit=True, bnb_4bit_quant_type="nf4", bnb_4bit_compute_dtype=torch.bfloat16),
        )
        p = Flux2KleinPipeline.from_pretrained(MODELL, text_encoder=kodierer, torch_dtype=torch.bfloat16)
        p.transformer.to("cuda")
        p.vae.to("cuda")
        p.set_progress_bar_config(disable=True)
        _pipeline = p
    return _pipeline


def male(prompt: str, seed: int, kante: int) -> tuple[bytes, int]:
    import torch

    kante = max(256, min(1024, int(kante) // 16 * 16))
    with _sperre:
        t = time.perf_counter()
        bild = pipeline()(
            prompt=prompt,
            height=kante,
            width=kante,
            num_inference_steps=SCHRITTE,
            generator=torch.Generator("cpu").manual_seed(int(seed)),
        ).images[0]
        ms = round((time.perf_counter() - t) * 1000)
    puffer = io.BytesIO()
    bild.save(puffer, "WEBP", quality=85, method=6)
    return puffer.getvalue(), ms


class Dienst(BaseHTTPRequestHandler):
    def _json(self, status, daten):
        roh = json.dumps(daten).encode()
        self.send_response(status)
        self.send_header("Content-Type", "application/json")
        self.send_header("Content-Length", str(len(roh)))
        self.end_headers()
        self.wfile.write(roh)

    def do_GET(self):
        if self.path == "/status":
            return self._json(200, {"modell": MODELL, "schritte": SCHRITTE, "bereit": _pipeline is not None})
        return self._json(404, {"fehler": "unbekannt"})

    def do_POST(self):
        if self.path != "/bild":
            return self._json(404, {"fehler": "unbekannt"})
        try:
            laenge = int(self.headers.get("Content-Length", "0"))
            if laenge > 8192:
                return self._json(413, {"fehler": "zu-gross"})
            auftrag = json.loads(self.rfile.read(laenge))
            prompt = str(auftrag["prompt"])[:1000]
            daten, ms = male(prompt, int(auftrag.get("seed", 0)), int(auftrag.get("kante", 768)))
        except Exception as e:  # noqa: BLE001 – der Dienst antwortet immer, die App fällt auf die Collage zurück
            traceback.print_exc()
            return self._json(500, {"fehler": type(e).__name__})
        self.send_response(200)
        self.send_header("Content-Type", "image/webp")
        self.send_header("Content-Length", str(len(daten)))
        self.send_header("X-Modell", MODELL)
        self.send_header("X-Rechenzeit-Ms", str(ms))
        self.end_headers()
        self.wfile.write(daten)

    def log_message(self, fmt, *args):
        sys.stderr.write("%s %s\n" % (time.strftime("%H:%M:%S"), fmt % args))


def stapel(auftraege_datei: str, ziel: str, kante: int):
    import os

    auftraege = json.load(open(auftraege_datei, encoding="utf-8"))
    os.makedirs(ziel, exist_ok=True)
    t0 = time.perf_counter()
    pipeline()
    laden_ms = round((time.perf_counter() - t0) * 1000)
    bilder = []
    for i, a in enumerate(auftraege):
        daten, ms = male(a["en"], a["seed"], kante)
        with open(os.path.join(ziel, f"{a['schluessel']}.webp"), "wb") as f:
            f.write(daten)
        bilder.append({"schluessel": a["schluessel"], "seed": a["seed"], "rechenzeitMs": ms, "bytes": len(daten), "sha256": hashlib.sha256(daten).hexdigest()})
        print(f"{i + 1}/{len(auftraege)} {a['schluessel']} {ms} ms", flush=True)
    import torch

    json.dump({
        "modell": MODELL, "lizenz": "Apache-2.0", "schritte": SCHRITTE, "kante": kante, "ladenMs": laden_ms,
        "grafikkarte": torch.cuda.get_device_name(0) if torch.cuda.is_available() else None,
        "erzeugt": time.strftime("%Y-%m-%dT%H:%M:%S%z"), "bilder": bilder,
    }, open(os.path.join(ziel, "stapel.json"), "w", encoding="utf-8"), indent=2)


if __name__ == "__main__":
    a = argparse.ArgumentParser()
    a.add_argument("--port", type=int, default=8188)
    a.add_argument("--host", default="127.0.0.1")
    a.add_argument("--stapel")
    a.add_argument("--ziel")
    a.add_argument("--kante", type=int, default=768)
    a.add_argument("--vorladen", action="store_true", help="Modell vor dem ersten Auftrag laden")
    o = a.parse_args()
    if o.stapel:
        stapel(o.stapel, o.ziel, o.kante)
    else:
        if o.vorladen:
            pipeline()
        HTTPServer((o.host, o.port), Dienst).serve_forever()
