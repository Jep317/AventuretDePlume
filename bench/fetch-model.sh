#!/bin/sh
# Télécharge le modèle de Pronunciada et le fichier du français (les mêmes que le jeu) dans bench/models.
set -e
cd "$(dirname "$0")" && mkdir -p models && cd models
for f in model.onnx pronunciada-fr.bin; do
  [ -s "$f" ] || curl -fsSL -o "$f" "https://huggingface.co/spaces/kimitonatsu/pronunciada/resolve/main/models/$f"
done
ls -la
