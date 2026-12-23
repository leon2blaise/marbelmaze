#!/usr/bin/env bash
# Lance tous les tests : structure des niveaux (Node) puis déroulement d'une partie (Chromium sans écran).
set -euo pipefail
cd "$(dirname "$0")/.."
node tests/test.js
CHROME="${CHROME:-$(ls -d ~/.cache/ms-playwright/chromium-*/chrome-linux64/chrome 2>/dev/null | head -1)}"
[ -x "$CHROME" ] || CHROME=$(command -v chromium || command -v google-chrome || true)
[ -n "$CHROME" ] || { echo "Chromium introuvable : test du déroulement ignoré"; exit 0; }
resultat=$("$CHROME" --headless=new --no-sandbox --disable-gpu --allow-file-access-from-files \
  --virtual-time-budget=5000 --dump-dom "file://$PWD/tests/parcours.html" 2>/dev/null \
  | sed -n '/<pre id="resultat">/,/<\/pre>/p' | sed 's/<[^>]*>//g')
echo "$resultat"
grep -q "TOUT EST BON" <<<"$resultat"
