#!/usr/bin/env bash
# Copie le jeu sur la tablette ; il suffit ensuite de rouvrir la tuile « Marble Maze » du menu.
set -euo pipefail
TABLETTE="${TABLETTE:-musse@192.168.1.132}"
DEST=".local/share/menu-demarrage/apps/marblemaze/"
cd "$(dirname "$0")"
rsync -av --delete --exclude .git --exclude deploy.sh --exclude README.md ./ "$TABLETTE:$DEST"
echo "Déployé sur $TABLETTE:~/$DEST"
