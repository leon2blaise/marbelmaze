#!/usr/bin/env bash
# Redémarre le menu de la tablette (nécessaire après une modification de la passerelle).
# Utilisation depuis le PC : ./outils/relancer-menu.sh
set -euo pipefail
TABLETTE="${TABLETTE:-musse@192.168.1.132}"
ssh "$TABLETTE" bash -s <<'DISTANT'
export WAYLAND_DISPLAY=wayland-0 XDG_RUNTIME_DIR=/run/user/$(id -u) DBUS_SESSION_BUS_ADDRESS=unix:path=/run/user/$(id -u)/bus
pkill -x menu-demarrage. || true     # nom du processus (tronqué), pas sa ligne de commande
sleep 1
setsid nohup env GSK_RENDERER=gl GTK_IM_MODULE=ibus "$HOME/.local/bin/menu-demarrage.py" >/tmp/menu-demarrage.log 2>&1 </dev/null &
sleep 4
pgrep -x menu-demarrage. >/dev/null && echo "Menu relancé." || { echo "Le menu ne tourne pas :"; cat /tmp/menu-demarrage.log; exit 1; }
grep -v MESA /tmp/menu-demarrage.log || true
DISTANT
