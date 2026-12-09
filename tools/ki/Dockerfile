# KI-Bilddienst (Option 1, nur zum Prüfen und als Muster): offenes Bildmodell FLUX.2 [klein] 4B hinter tools/ki-dienst.py.
# Nicht Teil der Spurensuche selbst; die App spricht ihn über SPUR_KI_DIENST an und fällt ohne ihn auf die Collage zurück.
# Braucht eine NVIDIA-Grafikkarte mit 12 GB. Das Modell (Apache-2.0) wird nicht ins Bild gelegt, sondern als
# Hugging-Face-Zwischenspeicher eingehängt (HF_HOME).
FROM python:3.12-slim-bookworm
RUN pip install --no-cache-dir torch==2.11.0 --index-url https://download.pytorch.org/whl/cu128 \
 && pip install --no-cache-dir diffusers==0.43.0 transformers==5.27.0 accelerate==1.16.0 bitsandbytes==0.50.2 \
      safetensors==0.8.0 sentencepiece==0.2.3 huggingface_hub==2.6.0 pillow==13.0.0
# Triton (in PyTorch) übersetzt beim ersten Lauf kleine Hilfsprogramme und braucht dafür einen C-Compiler
RUN apt-get update && apt-get install -y --no-install-recommends gcc libc6-dev && rm -rf /var/lib/apt/lists/*
COPY ki-dienst.py /dienst/ki-dienst.py
ENV PYTORCH_CUDA_ALLOC_CONF=expandable_segments:True HF_HUB_OFFLINE=1 PYTHONUNBUFFERED=1
EXPOSE 8188
CMD ["python", "/dienst/ki-dienst.py", "--host", "127.0.0.1", "--port", "8188", "--vorladen"]
