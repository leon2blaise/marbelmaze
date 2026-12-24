#!/usr/bin/env bash
# Lance tous les tests : structure des niveaux (Node) puis déroulement d'une partie (Chromium sans écran).
set -euo pipefail
cd "$(dirname "$0")/.."
node tests/test.js
node tests/cours.js
CHROME="${CHROME:-$(ls -d ~/.cache/ms-playwright/chromium-*/chrome-linux64/chrome 2>/dev/null | head -1)}"
[ -x "$CHROME" ] || CHROME=$(command -v chromium || command -v google-chrome || true)
[ -n "$CHROME" ] || { echo "Chromium introuvable : test du déroulement ignoré"; exit 0; }
node tests/cours-navigateur.js "$CHROME"
# Les deux moitiés du parcours sont indépendantes : on les lance en même temps.
parcours() { "$CHROME" --headless=new --no-sandbox --disable-gpu --allow-file-access-from-files \
  --virtual-time-budget=5000 --dump-dom "file://$PWD/tests/parcours.html?partie=$1" 2>/dev/null \
  | sed -n '/<pre id="resultat">/,/<\/pre>/p' | sed 's/<[^>]*>//g'; }
sorties=$(mktemp -d); trap 'rm -rf "$sorties"' EXIT
for p in 1 2; do parcours $p > "$sorties/$p" & done
wait
cat "$sorties/1" "$sorties/2"
grep -q "TOUT EST BON" "$sorties/1" && grep -q "TOUT EST BON" "$sorties/2"
