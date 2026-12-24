// Règles du boss de la deuxième partie : la lave qui inonde les couloirs et fait fondre les murs,
// et le bras mécanique qui pose des murs brûlants devant la bille.
// Aucun dessin ici (voir jeu.js) : on peut donc tester ces règles sans navigateur.
const Fonderie = (() => {
  const REGLAGES = {
    // Lave (cases par seconde) : elle accélère quand la bille est loin devant, et ralentit quand elle la talonne.
    lave: { vitesse: 0.38, parCase: 0.03, maxi: 0.9, fonte: 10, fuite: 0.12 },
    // fonte : secondes de contact avant de traverser un mur ; fuite : à travers un mur fondu, elle suinte, 8 fois plus lentement
    bras: {
      premiere: 1.5,         // secondes entre l'arrivée de la lave et le premier mur
      guette: 0.6,           // temps minimum à guetter la bille, mur en main, avant d'attaquer
      vise: 1.1, pose: 0.35, retour: 0.9, trempe: 0.6,   // durée de chaque geste ; il trempe le mur suivant dans le chaudron
      patience: 2,           // après 2 s sans pouvoir barrer la route, il ferme un passage sur le côté
      suivi: 2.5,            // vitesse de la main quand elle suit la bille (cases par seconde)
      mini: 2, maxi: 9,      // il pose le mur de 2 à 9 cases devant la bille
      detour: 16,            // jamais plus de 16 cases de détour
      // Il laisse toujours un chemin que la bille peut finir avant la lave, à 75 % de son allure moyenne depuis le début
      // (bornée entre 0,3 et 0,8 case par seconde) : il est donc plus clément avec un joueur prudent.
      allure: { part: 0.75, mini: 0.3, maxi: 0.8 },
    },
  };
  const caseDe = (e, p) => Math.floor(p.y) * e.z.colonnes + Math.floor(p.x);     // les cases sont numérotées ligne par ligne

  // Chaque passage entre deux cases voisines a un numéro ; murs[passage] = 0 (ouvert), 1 (mur du plan) ou 2 (posé par le bras).
  function creer(z) {
    const n = z.colonnes * z.lignes, voisins = [], murs = new Uint8Array(2 * n), p = z.plan;
    for (let i = 0; i < n; i++) {
      const c = i % z.colonnes, l = Math.floor(i / z.colonnes), v = [];
      if (c + 1 < z.colonnes) { v.push([i + 1, 2 * i]); if (p[2 * l + 1][3 * (c + 1)] === "|") murs[2 * i] = 1; }
      if (c > 0) v.push([i - 1, 2 * (i - 1)]);
      if (l + 1 < z.lignes) { v.push([i + z.colonnes, 2 * i + 1]); if (p[2 * (l + 1)][3 * c + 1] === "-") murs[2 * i + 1] = 1; }
      if (l > 0) v.push([i - z.colonnes, 2 * (i - z.colonnes) + 1]);
      voisins.push(v);
    }
    const e = { z, voisins, murs, fondus: new Uint8Array(2 * n), chaleur: new Float32Array(2 * n), poses: [], coule: false, depuis: 0, parcouru: 0, derniere: null, allure: REGLAGES.bras.allure.mini, vitesse: REGLAGES.lave.vitesse,
                lave: Array(n).fill(null), inondees: 0, calcul: 0 };
    // Le bras est fixé au mur de la sortie, en face de son entrée ; le chaudron est posé sur un mur à côté.
    const a = z.arrivee, ia = caseDe(e, a), entree = voisins[ia].find(([, k]) => !murs[k])[0], [ec, el] = lieu(z, entree);
    e.socle = { x: a.x - (ec + 0.5 - a.x) * 0.5, y: a.y - (el + 0.5 - a.y) * 0.5 };
    e.chaudron = el + 0.5 === a.y ? { x: a.x, y: a.y - 0.5 } : { x: a.x - 0.5, y: a.y };
    e.bras = { phase: "trempe", p: 0, x: e.chaudron.x, y: e.chaudron.y, de: null, cible: null, porte: false, patience: REGLAGES.bras.patience, attente: REGLAGES.bras.premiere };
    return e;
  }
  function lieu(z, i) { return [i % z.colonnes, Math.floor(i / z.colonnes)]; }

  // Dans combien de secondes la lave atteindra chaque case : par les couloirs, ou en suintant à travers un mur fondu.
  // Deux calculs à la fois : cases 0 à n-1 pour la vraie coulée, n à 2n-1 pour la lave qui suinte (plus lente).
  function arriveeLave(e, enPlus = -1) {
    const n = e.lave.length, t = new Float64Array(2 * n).fill(Infinity), file = [], pas = [1 / e.vitesse, 1 / (e.vitesse * REGLAGES.lave.fuite)];
    e.lave.forEach((f, i) => { if (f) { const s = f.debit < 1 ? 1 : 0; t[i + s * n] = (1 - f.p) * pas[s]; file.push(i + s * n); } });
    for (let q = 0; q < file.length; q++) {
      const x = file[q], i = x % n;
      for (const [v, k] of e.voisins[i]) {
        const mur = e.murs[k] || k === enPlus, s = x >= n || mur || e.fondus[k] ? 1 : 0;
        const d = t[x] + (mur ? REGLAGES.lave.fonte - e.chaleur[k] : 0) + (e.lave[v] && (s || e.lave[v].debit === 1) ? 0 : pas[s]);
        if (d < t[v + s * n] - 1e-9) { t[v + s * n] = d; file.push(v + s * n); }
      }
    }
    return t.subarray(0, n).map((d, i) => Math.min(d, t[i + n]));
  }

  // Plus court chemin de la bille à la sortie, sans passer par la lave. Avec « marge », une bille qui roule à l'allure
  // prévue doit aussi atteindre chaque case avant la lave. Renvoie la liste des numéros de cases, ou null.
  function chemin(e, bille, { enPlus = -1, marge = false } = {}) {
    const but = caseDe(e, e.z.arrivee), depart = caseDe(e, bille), n = e.lave.length;
    const avant = new Int32Array(n).fill(-2), pas = new Int32Array(n), file = [depart], t = marge ? arriveeLave(e, enPlus) : null;
    avant[depart] = -1;
    for (let q = 0; q < file.length; q++) {
      const i = file[q];
      if (i === but) { const c = []; for (let k = i; k !== -1; k = avant[k]) c.unshift(k); return c; }
      for (const [v, k] of e.voisins[i]) {
        if (avant[v] !== -2 || e.murs[k] || k === enPlus || e.lave[v]) continue;
        if (marge && t[v] < (pas[i] + 1) / e.allure + 1.5) continue;
        avant[v] = i; pas[v] = pas[i] + 1; file.push(v);
      }
    }
    return null;
  }

  // ---------- Lave ----------
  // Chaque case inondée retient d'où vient la lave (de), son remplissage (p, de 0 à 1) et son âge en secondes.
  function inonder(e, i, de, debit = 1) { e.lave[i] = { de, p: 0, age: 0, debit }; e.inondees++; }
  function avancerLave(e, bille, dt) {
    const R = REGLAGES.lave;
    if ((e.calcul -= dt) <= 0) {                       // la distance à la bille n'est recalculée que 5 fois par seconde
      e.calcul = 0.2;
      const d = new Int32Array(e.lave.length).fill(-1), file = [caseDe(e, bille)]; let ecart = 0; d[file[0]] = 0;
      for (let q = 0; q < file.length; q++) {
        if (e.lave[file[q]]) { ecart = d[file[q]]; break; }
        for (const [v, k] of e.voisins[file[q]]) if (d[v] < 0 && !e.murs[k]) { d[v] = d[file[q]] + 1; file.push(v); }
      }
      e.vitesse = Math.min(R.maxi, R.vitesse + R.parCase * ecart);
    }
    for (let i = 0; i < e.lave.length; i++) {
      const f = e.lave[i];
      if (!f) continue;
      f.age += dt;
      if (f.p < 1) { f.p = Math.min(1, f.p + e.vitesse * f.debit * dt); continue; }
      for (const [v, k] of e.voisins[i]) {
        if (e.murs[k]) {                                // en contact avec un mur : il chauffe, puis il fond
          if (e.lave[v]?.p >= 1 && v < i) continue;     // lave des deux côtés : on ne compte qu'une fois
          e.chaleur[k] += dt;
          if (e.chaleur[k] >= R.fonte) { e.murs[k] = 0; e.fondus[k] = 1; e.poses = e.poses.filter(m => m.passage !== k); }
        } else if (!e.lave[v]) inonder(e, v, i, e.fondus[k] ? R.fuite : f.debit);
        else if (f.debit === 1 && !e.fondus[k]) e.lave[v].debit = 1;      // la vraie coulée rattrape la fuite
      }
    }
  }
  // Le bord de la lave part de 0,1 case avant l'entrée de la case (l'épaisseur du demi-mur).
  function dansLaLave(e, b) {
    const i = caseDe(e, b), f = e.lave[i];
    if (!f) return false;
    const [c, l] = lieu(e.z, i);
    if (f.de < 0) return Math.hypot(b.x - c - 0.5, b.y - l - 0.5) < f.p * 0.6;
    const [vc, vl] = lieu(e.z, f.de);
    const avance = vc !== c ? (vc < c ? b.x - c : c + 1 - b.x) : vl < l ? b.y - l : l + 1 - b.y;
    return f.p >= 1 || avance < f.p - 0.13;
  }

  // ---------- Bras mécanique ----------
  // Le rectangle du mur d'un passage (même épaisseur que les autres murs).
  function rectangle(z, k) {
    const e = z.epaisseur, [c, l] = lieu(z, k >> 1);
    return k % 2 ? { x: c - e / 2, y: l + 1 - e / 2, l: 1 + e, h: e, vertical: false } : { x: c + 1 - e / 2, y: l - e / 2, l: e, h: 1 + e, vertical: true };
  }
  const passage = (e, a, b) => e.voisins[a].find(([v]) => v === b)[1];
  // Où poser le prochain mur : devant la bille, sur son plus court chemin, à condition qu'il reste un autre chemin sûr. Sinon null.
  function choisirMur(e, bille) {
    const R = REGLAGES.bras, direct = chemin(e, bille);
    if (!direct) return null;
    for (let i = R.mini; i <= R.maxi && i + 2 < direct.length; i++) {
      const k = passage(e, direct[i], direct[i + 1]), autre = chemin(e, bille, { enPlus: k, marge: true });
      if (autre && autre.length - direct.length <= R.detour) return { passage: k, ...rectangle(e.z, k) };
    }
    if (e.bras.patience > 0) return null;
    // Rien à barrer depuis un moment : il ferme un passage sur le côté du chemin.
    for (let i = R.mini; i <= R.maxi && i + 1 < direct.length; i++) for (const [v, k] of e.voisins[direct[i]]) {
      if (!e.murs[k] && !e.fondus[k] && !e.lave[v] && !direct.includes(v)) return { passage: k, cote: true, ...rectangle(e.z, k) };
    }
    return null;
  }
  // Au moment de lâcher le mur : la bille n'est pas dessous, ce mur est toujours devant elle, et il reste un chemin sûr.
  function peutPoser(e, bille, m) {
    const dx = bille.x - Math.max(m.x, Math.min(bille.x, m.x + m.l)), dy = bille.y - Math.max(m.y, Math.min(bille.y, m.y + m.h));
    if (Math.hypot(dx, dy) < bille.rayon + 0.15) return false;
    const direct = chemin(e, bille);
    if (m.cote) return !!direct && !direct.some((c, i) => i && passage(e, direct[i - 1], c) === m.passage);
    return !!direct && direct.some((c, i) => i && passage(e, direct[i - 1], c) === m.passage) && !!chemin(e, bille, { enPlus: m.passage, marge: true });
  }
  const doux = q => q * q * (3 - 2 * q);
  // Le bras ne rentre jamais : il guette la bille avec un mur brûlant en main, vise, pose, puis va tremper le mur suivant.
  function avancerBras(e, bille, dt) {
    const R = REGLAGES.bras, b = e.bras;
    const passer = (phase, cible) => Object.assign(b, { phase, p: 0, de: { x: b.x, y: b.y }, cible, patience: R.patience });
    if (b.attente > 0) b.attente -= dt;
    if (b.phase === "guette") {
      // Il plane au-dessus du chemin, 3 cases devant la bille
      const route = e.route || [], [c, l] = lieu(e.z, route.length ? route[Math.min(3, route.length - 1)] : caseDe(e, bille));
      const dx = c + 0.5 - b.x, dy = l + 0.5 - b.y, d = Math.hypot(dx, dy), pas = Math.min(d, R.suivi * dt);
      if (d > 1e-6) { b.x += dx / d * pas; b.y += dy / d * pas; }
      if ((b.reflexion = (b.reflexion || 0) - dt) > 0) return null;
      b.reflexion = 0.25; e.route = chemin(e, bille);
      if (!e.coule || b.attente > 0) return null;
      const m = choisirMur(e, bille);
      b.patience -= 0.25;
      if (!m) return null;
      passer("vise", { ...m, cx: m.x + m.l / 2, cy: m.y + m.h / 2 });
      return "vise";
    }
    b.p = Math.min(1, b.p + dt / R[b.phase]);
    const but = b.phase === "vise" ? { x: b.cible.cx, y: b.cible.cy } : b.phase === "retour" ? e.chaudron : null;
    if (but) { b.x = b.de.x + (but.x - b.de.x) * doux(b.p); b.y = b.de.y + (but.y - b.de.y) * doux(b.p); }
    if (b.p < 1) return null;
    if (b.phase === "vise") { passer("pose", b.cible); return null; }
    if (b.phase === "pose") {
      if (peutPoser(e, bille, b.cible)) {
        e.poses.push({ ...b.cible, instant: e.depuis }); e.murs[b.cible.passage] = 2; e.chaleur[b.cible.passage] = 0; b.porte = false;
        passer("retour", null);
        return "pose";
      }
      b.attente = R.guette; passer("guette", null);      // raté : il garde son mur et recommence à guetter
      return "renonce";
    }
    if (b.phase === "retour") { passer("trempe", null); return null; }
    b.porte = true; b.attente = Math.max(b.attente, R.guette); passer("guette", null);
    return null;
  }

  // Une image du combat. Renvoie ce qui vient d'arriver : « coule », « vise », « pose », « renonce », « brulee » ou null.
  function avancer(e, bille, dt) {
    if (!e.coule) {
      if (e.z.plateforme.some(([c, l]) => c === Math.floor(bille.x) && l === Math.floor(bille.y))) { avancerBras(e, bille, dt); return null; }
      e.coule = true; e.bras.attente = REGLAGES.bras.premiere;
      inonder(e, caseDe(e, e.z.depart), -1);
      return "coule";
    }
    e.depuis += dt;
    const R = REGLAGES.bras.allure, d = e.derniere ? Math.hypot(bille.x - e.derniere.x, bille.y - e.derniere.y) : 0;
    if (d < 1) e.parcouru += d;                       // plus d'une case d'un coup : la bille a été déplacée (tests)
    e.derniere = { x: bille.x, y: bille.y };
    e.allure = Math.max(R.mini, Math.min(R.maxi, e.parcouru / Math.max(1, e.depuis) * R.part));
    avancerLave(e, bille, dt);
    if (dansLaLave(e, bille)) return "brulee";
    return avancerBras(e, bille, dt);
  }

  return { REGLAGES, creer, avancer, chemin, lieu, rectangle, dansLaLave };
})();

if (typeof module !== "undefined") module.exports = { Fonderie };
