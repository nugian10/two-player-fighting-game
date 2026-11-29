#!/bin/bash
# Capture the shots in shots.json as real renders of the game running in
# headless Chrome, then convert to JPEG (long side 1280, quality 85).
# Usage: ./capture.sh [port] — the game server must already be running there.
set -e
PORT="${1:-8231}"
CHROME="$HOME/.cache/ms-playwright/chromium-1254/chrome-linux64/chrome"
ROOT="$(cd "$(dirname "$0")" && pwd)"
mkdir -p "$ROOT/screenshots"
python3 - "$ROOT" "$PORT" "$CHROME" <<'EOF'
import json, subprocess, sys, os
from PIL import Image
root, port, chrome = sys.argv[1], sys.argv[2], sys.argv[3]
with open(os.path.join(root, "shots.json")) as f:
    shots = json.load(f)
for shot in shots:
    name, query = shot["name"], shot["query"]
    png = f"/tmp/shot-{name}.png"
    url = f"http://127.0.0.1:{port}/{query}"
    subprocess.run([chrome, "--headless=new", "--disable-gpu", "--no-sandbox",
                    "--hide-scrollbars", "--force-device-scale-factor=1",
                    "--window-size=1280,800", "--virtual-time-budget=10000",
                    f"--screenshot={png}", url],
                   check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    img = Image.open(png).convert("RGB")
    out = os.path.join(root, "screenshots", name)
    img.save(out, "JPEG", quality=85)
    size = os.path.getsize(out)
    print(f"{name}: {img.size[0]}x{img.size[1]} {size} bytes")
    assert size <= 262144, f"{name} over 256 KiB"
    assert max(img.size) <= 1280 and min(img.size) >= 480, f"{name} bad dimensions"
print("all screenshots captured")
EOF
