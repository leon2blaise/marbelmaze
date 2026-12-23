// Inclinaison de la tablette, quelle que soit la source :
//  - « capteur » : passerelle du menu de la tablette (canal WebKit « marblemaze ») ;
//  - « doigt »   : glisser sur l'écran penche le plateau dans ce sens ;
//  - « clavier » : flèches du clavier (essais sur PC).
// lire() renvoie toujours la gravité dans le plan de l'écran, en m/s² (x droite, y bas).
const Inclinaison = (() => {
  const G = 9.81, PENTE_MAX = 0.5;   // doigt/clavier : au plus ~30° d'inclinaison simulée

  function demarrer(surface) {
    const etat = { source: "clavier", orientation: null, erreur: null,
                   gx: 0, gy: 0, lire: () => ({ x: etat.gx, y: etat.gy }) };

    // --- Capteur, via la passerelle ---
    const canal = window.webkit && window.webkit.messageHandlers && window.webkit.messageHandlers.marblemaze;
    let enCours = false;
    function interroger() {
      if (enCours) return;
      enCours = true;
      canal.postMessage(JSON.stringify({ op: "lire" })).then(texte => {
        const r = JSON.parse(texte);
        if (r.ok) { etat.source = "capteur"; etat.gx = r.gx; etat.gy = r.gy; etat.orientation = r.orientation; etat.erreur = null; }
        else etat.erreur = r.error;
      }).catch(e => { etat.erreur = String(e); }).finally(() => { enCours = false; });
    }
    if (canal) setInterval(interroger, 1000 / 60);

    // --- Doigt : le plateau penche vers là où le doigt a glissé ---
    let depart = null;
    surface.addEventListener("pointerdown", e => { depart = { x: e.clientX, y: e.clientY }; });
    surface.addEventListener("pointermove", e => {
      if (!depart || etat.source === "capteur") return;
      const echelle = Math.min(innerWidth, innerHeight) / 3;     // un tiers d'écran = pente max
      etat.source = "doigt";
      etat.gx = G * PENTE_MAX * Math.max(-1, Math.min(1, (e.clientX - depart.x) / echelle));
      etat.gy = G * PENTE_MAX * Math.max(-1, Math.min(1, (e.clientY - depart.y) / echelle));
    });
    addEventListener("pointerup", () => { depart = null; if (etat.source === "doigt") { etat.gx = 0; etat.gy = 0; } });

    // --- Clavier ---
    const touches = new Set();
    function clavier() {
      if (etat.source === "capteur") return;
      etat.source = "clavier";
      etat.gx = G * PENTE_MAX * ((touches.has("ArrowRight") ? 1 : 0) - (touches.has("ArrowLeft") ? 1 : 0));
      etat.gy = G * PENTE_MAX * ((touches.has("ArrowDown") ? 1 : 0) - (touches.has("ArrowUp") ? 1 : 0));
    }
    addEventListener("keydown", e => { if (e.key.startsWith("Arrow")) { touches.add(e.key); clavier(); e.preventDefault(); } });
    addEventListener("keyup", e => { touches.delete(e.key); clavier(); });

    return etat;
  }

  return { demarrer };
})();
