"""Passerelle d'inclinaison Marble Maze pour une vue WebKitGTK (menu de la tablette).

Les navigateurs (WebKitGTK, Firefox) ne transmettent pas l'accéléromètre aux pages
sous Linux. Le programme qui héberge la vue web (le menu à tuiles) offre donc au jeu
un canal de messages WebKit, `marblemaze`, qui lit l'accéléromètre directement
(/sys/bus/iio) et renvoie la gravité dans le repère de l'écran.

Le canal ne répond qu'à la page du jeu : toute autre page reçoit un refus.

Pendant que le jeu est affiché, la rotation automatique de l'écran est verrouillée
(sinon l'écran pivoterait quand on penche la tablette pour jouer) ; elle est rétablie
dès que la vue quitte le jeu, et au démarrage suivant du menu si celui-ci s'est arrêté
entre-temps.

Utilisation dans le programme hôte, après la création de la vue :
    import marblemaze_passerelle
    marblemaze_passerelle.installer(vue_web)

Messages (texte JSON) et réponses (texte JSON) :
    {"op": "ping"}  -> {"ok": true, "service": "marblemaze-passerelle", "version": 1}
    {"op": "lire"}  -> {"ok": true, "gx": .., "gy": .., "gz": .., "orientation": ".."}
        gx, gy : gravité dans le plan de l'écran, en m/s² (x vers la droite, y vers le bas) ;
        gz : composante perpendiculaire à l'écran (≈ +9,8 tablette posée à plat, écran vers le haut).
    erreur          -> {"error": message}
"""
import glob
import json
import os
import sys
from pathlib import Path

HANDLER = 'marblemaze'
VERSION = 1
PAGE = 'file://' + str(Path.home() / '.local/share/menu-demarrage/apps/marblemaze/')
MARQUEUR = Path.home() / '.cache/marblemaze-rotation-verrouillee'
SCHEMA = 'org.gnome.settings-daemon.peripherals.touchscreen'


def page_autorisee(uri):
    return bool(uri) and uri.startswith(PAGE)


# ---------- Accéléromètre ----------

def lire_matrice(texte):
    """« a, b, c; d, e, f; g, h, i » -> matrice 3×3 de flottants."""
    lignes = [[float(v) for v in ligne.split(',')] for ligne in texte.strip().split(';')]
    if len(lignes) != 3 or any(len(l) != 3 for l in lignes):
        raise ValueError('matrice de montage invalide : ' + texte)
    return lignes


# Matrices mesurées à la main, quand celle fournie par le système est fausse.
# Acer Aspire SW3-013 : udev donne « 0, -1, 0; -1, 0, 0; 0, 0, 1 », qui inverse la gauche
# et la droite (calibré le 2026-12-23 : debout bord bas sur la table, x brut ≈ +g ;
# bord droit sur la table, y brut ≈ -g).
MATRICES_CALIBREES = {
    'Aspire SW3-013': '0, 1, 0; -1, 0, 0; 0, 0, 1',
}


def modele_appareil():
    try:
        with open('/sys/class/dmi/id/product_name', encoding='utf-8') as f:
            return f.read().strip()
    except OSError:
        return ''


def matrice_udev(dossier):
    """Matrice de montage : calibrée à la main si connue, sinon celle d'udev (ACCEL_MOUNT_MATRIX)."""
    calibree = MATRICES_CALIBREES.get(modele_appareil())
    if calibree:
        return lire_matrice(calibree)
    try:
        nom = os.path.basename(os.path.realpath(dossier))
        with open('/run/udev/data/+iio:' + nom, encoding='utf-8') as f:
            for ligne in f:
                if ligne.startswith('E:ACCEL_MOUNT_MATRIX='):
                    return lire_matrice(ligne.split('=', 1)[1])
    except (OSError, ValueError):
        pass
    try:
        with open(os.path.join(dossier, 'in_accel_mount_matrix'), encoding='utf-8') as f:
            return lire_matrice(f.read())
    except (OSError, ValueError):
        return [[1, 0, 0], [0, 1, 0], [0, 0, 1]]


class Accelerometre:
    def __init__(self):
        self.dossier = None
        for d in glob.glob('/sys/bus/iio/devices/iio:device*'):
            if os.path.exists(os.path.join(d, 'in_accel_x_raw')):
                self.dossier = d
                break
        if not self.dossier:
            raise OSError('aucun accéléromètre trouvé')
        with open(os.path.join(self.dossier, 'in_accel_scale'), encoding='utf-8') as f:
            self.echelle = float(f.read())
        self.matrice = matrice_udev(self.dossier)

    def mesure(self):
        """Accélération mesurée dans le repère de l'appareil (orientation « normal »), m/s²."""
        brut = []
        for axe in 'xyz':
            with open(os.path.join(self.dossier, 'in_accel_%s_raw' % axe), encoding='utf-8') as f:
                brut.append(int(f.read()) * self.echelle)
        return [sum(m * v for m, v in zip(ligne, brut)) for ligne in self.matrice]


def orientation_de(x, y, z):
    """Même calcul qu'iio-sensor-proxy (orientation.c) ; None si indécis (tablette à plat)."""
    import math
    seuil = 35
    portrait = round(math.degrees(math.atan2(x, math.sqrt(y * y + z * z))))
    paysage = round(math.degrees(math.atan2(-y, math.sqrt(x * x + z * z))))
    if abs(portrait) > seuil and abs(paysage) < seuil:
        return 'right-up' if portrait > 0 else 'left-up'
    if abs(paysage) > seuil and abs(portrait) < seuil:
        return 'normal' if paysage > 0 else 'bottom-up'
    return None


ROTATIONS_MUTTER = {0: 'normal', 1: 'left-up', 2: 'bottom-up', 3: 'right-up'}


def rotation_ecran():
    """Rotation réelle de l'écran principal, lue auprès de GNOME (Mutter) ; None si indisponible."""
    try:
        from gi.repository import Gio
        bus = Gio.bus_get_sync(Gio.BusType.SESSION)
        etat = bus.call_sync('org.gnome.Mutter.DisplayConfig', '/org/gnome/Mutter/DisplayConfig',
                             'org.gnome.Mutter.DisplayConfig', 'GetCurrentState',
                             None, None, Gio.DBusCallFlags.NONE, 2000, None).unpack()
        ecrans = etat[2]
        principal = next((e for e in ecrans if e[4]), ecrans[0])
        return ROTATIONS_MUTTER.get(principal[3] % 4)
    except Exception as erreur:  # noqa: BLE001
        sys.stderr.write('Passerelle Marble Maze : rotation inconnue (%s)\n' % erreur)
        return None


def gravite_ecran(mesure, orientation):
    """Gravité dans le plan de l'écran (x droite, y bas), selon la rotation de l'écran.

    L'accéléromètre au repos mesure l'opposé de la gravité : on inverse le signe.
    """
    gx, gy, gz = -mesure[0], -mesure[1], -mesure[2]
    if orientation == 'bottom-up':
        return -gx, -gy, gz
    if orientation == 'left-up':
        return -gy, gx, gz
    if orientation == 'right-up':
        return gy, -gx, gz
    return gx, gy, gz


# ---------- Verrouillage de la rotation de l'écran ----------

def _reglages():
    from gi.repository import Gio
    source = Gio.SettingsSchemaSource.get_default()
    if not source or not source.lookup(SCHEMA, True):
        return None
    return Gio.Settings.new(SCHEMA)


def verrouiller_rotation():
    """Verrouille la rotation si elle ne l'était pas ; le marqueur permet de la rétablir."""
    reglages = _reglages()
    if reglages and not reglages.get_boolean('orientation-lock'):
        MARQUEUR.parent.mkdir(parents=True, exist_ok=True)
        MARQUEUR.touch()
        reglages.set_boolean('orientation-lock', True)


def liberer_rotation():
    """Rétablit la rotation, seulement si c'est la passerelle qui l'avait verrouillée."""
    if MARQUEUR.exists():
        reglages = _reglages()
        if reglages:
            reglages.set_boolean('orientation-lock', False)
        MARQUEUR.unlink(missing_ok=True)


# ---------- Canal de messages ----------

class Etat:
    def __init__(self):
        self.capteur = None
        self.orientation = 'normal'   # rotation de l'écran figée à l'ouverture du jeu


def traiter(message, uri, etat):
    """Traite un message texte et renvoie la réponse texte."""
    try:
        if not page_autorisee(uri):
            return json.dumps({'error': 'Page non autorisée.'})
        demande = json.loads(message)
        op = demande.get('op') if isinstance(demande, dict) else None
        if op == 'ping':
            return json.dumps({'ok': True, 'service': 'marblemaze-passerelle', 'version': VERSION})
        if op == 'lire':
            if etat.capteur is None:
                etat.capteur = Accelerometre()
            gx, gy, gz = gravite_ecran(etat.capteur.mesure(), etat.orientation)
            return json.dumps({'ok': True, 'gx': round(gx, 3), 'gy': round(gy, 3), 'gz': round(gz, 3),
                               'orientation': etat.orientation})
        return json.dumps({'error': 'Opération inconnue.'})
    except Exception as erreur:  # noqa: BLE001 — la page ne doit jamais rester sans réponse
        return json.dumps({'error': 'Passerelle : %s' % erreur}, ensure_ascii=False)


def installer(vue):
    """Branche le canal sur la vue WebKit (WebKitGTK 6) ; sans effet si l'API manque."""
    import gi
    gi.require_version('JavaScriptCore', '6.0')
    from gi.repository import JavaScriptCore
    liberer_rotation()             # le menu s'était peut-être arrêté pendant une partie
    etat = Etat()
    gestionnaire = vue.get_user_content_manager()

    def recu(_gestionnaire, valeur, reponse):
        texte = traiter(valeur.to_string(), vue.get_uri(), etat)
        reponse.return_value(JavaScriptCore.Value.new_string(valeur.get_context(), texte))
        return True

    def adresse_changee(_vue, _param):
        if page_autorisee(vue.get_uri()):
            # Figer la rotation actuelle de l'écran, puis la verrouiller pendant la partie.
            orientation = rotation_ecran()
            if orientation is None:
                try:
                    if etat.capteur is None:
                        etat.capteur = Accelerometre()
                    orientation = orientation_de(*etat.capteur.mesure())
                except OSError as erreur:
                    sys.stderr.write('Passerelle Marble Maze : %s\n' % erreur)
            etat.orientation = orientation or etat.orientation
            verrouiller_rotation()
        else:
            liberer_rotation()

    if not gestionnaire.register_script_message_handler_with_reply(HANDLER, None):
        return False
    gestionnaire.connect('script-message-with-reply-received::' + HANDLER, recu)
    vue.connect('notify::uri', adresse_changee)
    return True
