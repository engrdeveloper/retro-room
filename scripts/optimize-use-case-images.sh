#!/usr/bin/env bash
set -euo pipefail
dir="$(cd "$(dirname "$0")/.." && pwd)/public/use-cases"
mkdir -p "$dir"
shopt -s nullglob
for png in "$dir"/*.png; do
  webp="${png%.png}.webp"
  if command -v cwebp >/dev/null 2>&1; then
    cwebp -quiet -q 62 -resize 960 0 "$png" -o "$webp"
  elif command -v magick >/dev/null 2>&1; then
    magick "$png" -resize 960x -quality 62 "$webp"
  elif command -v ffmpeg >/dev/null 2>&1; then
    ffmpeg -y -i "$png" -vf "scale=960:-2" -c:v libwebp -quality 62 "$webp" >/dev/null 2>&1
  elif python3 -c "import PIL" >/dev/null 2>&1; then
    python3 - "$png" "$webp" <<'PY'
import sys
from PIL import Image
image = Image.open(sys.argv[1]).convert("RGB")
image.thumbnail((960, 960))
image.save(sys.argv[2], "WEBP", quality=62, method=6)
PY
  else
    echo "No image encoder available" >&2
    exit 1
  fi
  rm -f "$png"
done
total=$(du -sb "$dir" | awk '{print $1}')
echo "use-case images: ${total} bytes"
if [ "$total" -gt 3145728 ]; then
  echo "use-case images exceed 3 MB" >&2
  exit 1
fi
