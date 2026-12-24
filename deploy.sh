#!/usr/bin/env bash
# Copie le jeu et sa passerelle d'inclinaison sur la tablette ;
# il suffit ensuite de rouvrir la tuile « Marble Maze » du menu.
# (Une modification de la passerelle ne prend effet qu'au redémarrage du menu.)
set -euo pipefail
TABLETTE="${TABLETTE:-musse@192.168.1.132}"
JEU=".local/share/menu-demarrage/apps/marblemaze/"
PASSERELLE=".local/share/marblemaze/"
cd "$(dirname "$0")"
rsync -av --delete --exclude .git --exclude deploy.sh --exclude README.md --exclude COURS-LISEZ-MOI.md --exclude passerelle --exclude outils --exclude tests --exclude cours ./ "$TABLETTE:$JEU"
rsync -av --delete --exclude __pycache__ passerelle/ "$TABLETTE:$PASSERELLE"
echo "Déployé sur $TABLETTE : ~/$JEU et ~/$PASSERELLE"
