// Vérifications sans navigateur : node tests/test.js
const assert = require("assert");
const { NIVEAUX, PARTIES, lireNiveau } = require("../niveaux.js");
const { Physique } = require("../physique.js");
const { Fonderie } = require("../fonderie.js");

// 1. Chaque niveau et chaque salle bonus se lit et a une solution (parcours en largeur sur les cases).
function atteignables(n, plan, depuis, evite = []) {
  const ouvert = (c, l, dc, dl) => {
    if (dc === 1) return plan[2 * l + 1][3 * (c + 1)] !== "|";
    if (dc === -1) return plan[2 * l + 1][3 * c] !== "|";
    if (dl === 1) return plan[2 * (l + 1)][3 * c + 1] !== "-";
    return plan[2 * l][3 * c + 1] !== "-";
  };
  const d = [Math.floor(depuis.x), Math.floor(depuis.y)], vus = new Set([d.join(), ...evite]), file = [d];
  while (file.length) {
    const [c, l] = file.shift();
    for (const [dc, dl] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const cc = c + dc, ll = l + dl;
      if (cc < 0 || ll < 0 || cc >= n.colonnes || ll >= n.lignes || vus.has(`${cc},${ll}`) || !ouvert(c, l, dc, dl)) continue;
      vus.add(`${cc},${ll}`); file.push([cc, ll]);
    }
  }
  return vus;
}
const caseDe = p => `${Math.floor(p.x)},${Math.floor(p.y)}`;
for (const brut of NIVEAUX) {
  const n = lireNiveau(brut), plan = brut.plan;
  assert(plan.every(l => l.length === plan[0].length), `${n.nom} : lignes de longueurs différentes`);
  const zone = atteignables(n, plan, n.depart);
  assert(zone.has(caseDe(n.arrivee)), `${n.nom} : l'arrivée est inaccessible`);
  n.roses.forEach((r, i) => assert(zone.has(caseDe(r)), `${n.nom} : le trou rose ${i + 1} est inaccessible`));
  if (brut.secret) {
    const s = n.secret, faux = n.secrets[0];
    const caseFaux = `${Math.floor(faux.x + faux.l / 2 - 0.5)},${Math.floor(faux.y + faux.h / 2)}`;
    assert(zone.has(caseFaux), `${n.nom} : le passage secret est inaccessible`);
    const zs = atteignables(s, brut.secret.plan, s.depart);
    assert([1, 2, 3].every(k => s.portails.some(p => p.niveau === k && zs.has(caseDe(p)))), `${n.nom} : sorties secrètes inaccessibles`);
    console.log(`  ✓ passage secret → « ${s.nom} », sorties vers les niveaux ${s.portails.map(p => p.niveau).join(", ")} accessibles`);
  }
  console.log(`✓ ${n.nom} : ${n.colonnes}×${n.lignes} cases, ${n.murs.length} murs, solution trouvée`
    + (n.roses.length ? `, ${n.roses.length} trous roses accessibles` : ""));
  (brut.salles || []).forEach((s, i) => {
    const salle = n.salles[i];
    assert(s.plan.every(l => l.length === s.plan[0].length), `${salle.nom} : lignes de longueurs différentes`);
    assert(salle.bonus, `Salle ${salle.nom} : il manque l'étoile B`);
    if (s.cle) assert(["violet", "or", "argent", "orange"].includes(salle.cle), `${salle.nom} : couleur de bille inconnue « ${s.cle} »`);
    else assert(["bouchons", "teleporteur", "multibille", "invincible"].includes(salle.typeBonus), `Salle ${salle.nom} : bonus inconnu « ${salle.typeBonus} »`);
    const z = atteignables(salle, s.plan, salle.depart);
    assert(z.has(caseDe(salle.bonus)) && z.has(caseDe(salle.arrivee)), `Salle ${salle.nom} : étoile ou sortie inaccessible`);
    console.log(`  ✓ salle bonus « ${salle.nom} » : ${salle.colonnes}×${salle.lignes}, étoile et sortie accessibles`);
  });
}

// Dossiers : chaque niveau (sauf le tutoriel) est rangé une seule fois.
assert.deepStrictEqual(PARTIES.flatMap(p => p.niveaux).sort((a, b) => a - b), NIVEAUX.map((_, i) => i).filter(i => !NIVEAUX[i].tutoriel), "niveau absent d'un dossier, ou rangé deux fois");
// Usine : chemin sans acide, murs électriques posés sur de vrais murs, flammes sur le chemin.
for (const brut of NIVEAUX.filter(b => b.theme === "usine")) {
  const n = lireNiveau(brut);
  assert(n.pieges.length && n.electriques.length && n.flammes.length, `${n.nom} : il manque l'acide, l'électricité ou les flammes`);
  assert(n.salles.some(s => s.typeBonus === "invincible"), `${n.nom} : pas de labyrinthe d'invincibilité`);
  for (const m of n.electriques) assert(n.murs.some(w => m.x >= w.x - 1e-9 && m.y >= w.y - 1e-9 && m.x + m.l <= w.x + w.l + 1e-9 && m.y + m.h <= w.y + w.h + 1e-9), `${n.nom} : mur électrique dans le vide`);
  for (const m of n.electriques) assert(!n.mursPerces.some(w => m.x + m.l / 2 > w.x && m.x + m.l / 2 < w.x + w.l && m.y + m.h / 2 > w.y && m.y + m.h / 2 < w.y + w.h), `${n.nom} : une bille invincible ne traverse pas ce mur électrique`);
  for (const m of n.electriques) assert(m.x > 0.5 && m.y > 0.5 && m.x + m.l < n.colonnes - 0.5 && m.y + m.h < n.lignes - 0.5, `${n.nom} : mur électrique sur le bord, la bille sortirait du plateau`);
  assert(atteignables(n, brut.plan, n.depart, n.pieges.concat(n.roses).map(caseDe)).has(caseDe(n.arrivee)), `${n.nom} : l'acide bloque le seul chemin`);
  for (const r of n.roses) assert(atteignables(n, brut.plan, n.depart, n.pieges.map(caseDe)).has(caseDe(r)), `${n.nom} : l'acide bloque un trou rose`);
  console.log(`✓ ${n.nom} : ${n.pieges.length} trous d'acide, ${n.electriques.length} murs électriques, ${n.flammes.length} murs de flammes`);
}
// Zombies : loin du départ, et un chemin sans lave mène à la sortie et aux trous roses.
for (const brut of NIVEAUX) {
  const n = lireNiveau(brut);
  if (!n.zombies.length) continue;
  const sur = atteignables(n, brut.plan, n.depart, n.pieges.map(caseDe));
  for (const p of [n.arrivee, ...n.roses, ...n.zombies]) assert(sur.has(caseDe(p)), `${n.nom} : la lave bloque la case ${caseDe(p)}`);
  for (const f of n.zombies) assert(Math.hypot(f.x - n.depart.x, f.y - n.depart.y) > 4, `${n.nom} : zombie trop près du départ`);
  console.log(`✓ ${n.nom} : ${n.zombies.length} zombies, chemin sans lave jusqu'à la sortie`);
}
// Circuit : arrivée au fond d'un cul-de-sac (la fente barre la piste), repaire à l'écart mais pas collé au départ.
for (const brut of NIVEAUX.filter(b => b.theme === "circuit")) {
  const n = lireNiveau(brut), [c, l] = caseDe(n.arrivee).split(",").map(Number), p = brut.plan;
  const ouvertures = [p[2 * l + 1][3 * c] !== "|", p[2 * l + 1][3 * (c + 1)] !== "|", p[2 * l][3 * c + 1] !== "-", p[2 * l + 2][3 * c + 1] !== "-"].filter(Boolean).length;
  assert.strictEqual(ouvertures, 1, `${n.nom} : l'arrivée doit avoir une seule entrée`);
  assert(n.karts.length >= 3 && n.repaire && Math.hypot(n.repaire.x - n.depart.x, n.repaire.y - n.depart.y) >= 2.5, `${n.nom} : karts ou repaire mal placés`);
  assert(atteignables(n, p, n.depart, [caseDe(n.repaire)]).has(caseDe(n.arrivee)), `${n.nom} : le repaire bloque le seul chemin`);
  console.log(`✓ ${n.nom} : ${n.karts.length} karts, repaire du Croque-Pneus à l'écart, arrivée en travers de la piste`);
}
// L'invincibilité n'existe pas dans la première partie.
for (const i of PARTIES[0].niveaux.concat(0)) assert(!(NIVEAUX[i].salles || []).some(s => s.bonus === "invincible"), "invincibilité hors de la deuxième partie");
// Boss : départ sur la plateforme noire, aucun trou au début, nids accessibles, loin de la plateforme et de la sortie.
for (const brut of NIVEAUX) {
  const n = lireNiveau(brut);
  if (!n.plateforme.length || n.coulee) continue;
  const zone = atteignables(n, brut.plan, n.depart);
  assert(n.plateforme.some(p => p.join() === caseDe(n.depart)), `${n.nom} : le départ n'est pas sur la plateforme`);
  assert(!n.pieges.length && !n.mobiles.length && n.nids.length, `${n.nom} : pièges au départ, ou aucun nid`);
  for (const d of n.nids) {
    assert(zone.has(caseDe(d)), `${n.nom} : nid inaccessible`);
    assert(Math.hypot(d.x - n.depart.x, d.y - n.depart.y) >= 3 && Math.hypot(d.x - n.arrivee.x, d.y - n.arrivee.y) > 1.5, `${n.nom} : nid trop près du départ ou de la sortie`);
  }
  assert(atteignables(n, brut.plan, n.depart, n.nids.map(caseDe)).size > n.nids.length && atteignables(n, brut.plan, n.depart, n.nids.map(caseDe)).has(caseDe(n.arrivee)), `${n.nom} : pas de chemin qui évite tous les nids`);
  console.log(`✓ ${n.nom} : plateforme de ${n.plateforme.length} cases, ${n.nids.length} nids, aucun piège au départ`);
}

// Boss de la lave : départ dans un coin, sortie au milieu, long chemin ; un robot qui prend toujours le plus court chemin
// doit pouvoir gagner à plusieurs vitesses, et le bras ne doit jamais l'enfermer.
function robot(z, vitesse, hesitation) {
  const e = Fonderie.creer(z), b = { x: z.depart.x, y: z.depart.y, rayon: Physique.REGLAGES.rayon }, dt = 1 / 20;
  let vers = null, murs = 0, attente = 0, t = 0;
  for (; t < 300; t += dt) {
    if (vers && murs > vers.murs) { vers = null; attente = hesitation; }     // un mur vient de tomber : il réfléchit
    if ((attente -= dt) <= 0) {
      if (!vers) {
        const c = Fonderie.chemin(e, b);
        if (!c) return { fin: "enfermée", murs, t, e };
        if (c.length < 2) return { fin: "gagné", murs, t, e };
        vers = { c: Fonderie.lieu(z, c[1]), murs };
      }
      const dx = vers.c[0] + 0.5 - b.x, dy = vers.c[1] + 0.5 - b.y, d = Math.hypot(dx, dy), pas = Math.min(d, vitesse * dt);
      if (d > 1e-6) { b.x += dx / d * pas; b.y += dy / d * pas; }
      if (d - pas < 1e-6) vers = null;
    }
    const quoi = Fonderie.avancer(e, b, dt);
    if (quoi === "pose") murs++;
    if (quoi === "brulee") return { fin: "brûlée", murs, t, e };
  }
  return { fin: "trop long", murs, t, e };
}
for (const brut of NIVEAUX.filter(b => b.coulee)) {
  const n = lireNiveau(brut), e = Fonderie.creer(n), long = Fonderie.chemin(e, n.depart).length - 1, sortie = Math.floor(n.arrivee.y) * n.colonnes + Math.floor(n.arrivee.x);
  assert.strictEqual(caseDe(n.depart), "0,0", `${n.nom} : le départ n'est pas dans un coin`);
  assert.strictEqual(caseDe(n.arrivee), `${(n.colonnes - 1) / 2},${(n.lignes - 1) / 2}`, `${n.nom} : la sortie n'est pas au milieu`);
  assert.strictEqual(e.voisins[sortie].filter(([, k]) => !e.murs[k]).length, 1, `${n.nom} : la sortie doit avoir une seule entrée`);
  assert(long >= 50, `${n.nom} : labyrinthe trop court (${long} cases)`);
  const essais = [[0.55, 0.3], [0.65, 0.4], [0.8, 0.8], [1, 1], [1.3, 0.4], [1.8, 0.4], [2.3, 0.3]].map(([v, h]) => ({ v, ...robot(n, v, h) }));
  for (const r of essais) assert(r.fin === "gagné" && r.murs >= 3, `${n.nom} : robot à ${r.v} case/s : ${r.fin}, ${r.murs} murs`);
  assert(essais[1].e.fondus.includes(1), `${n.nom} : la lave n'a traversé aucun mur`);
  assert.notStrictEqual(robot(n, 0.2, 0.5).fin, "gagné", `${n.nom} : la lave ne rattrape pas une bille très lente`);
  // Un mur fond après 10 secondes de contact, pas avant
  const f = Fonderie.creer(n), loin = { x: n.arrivee.x, y: n.arrivee.y, rayon: 0.17 };
  let debut = null, fin = null;
  const k = f.voisins[0].map(([, p]) => p).find(p => f.murs[p]);
  for (let t = 0; t < 60 && fin === null; t += 0.05) {
    Fonderie.avancer(f, loin, 0.05);
    if (debut === null && f.chaleur[k] > 0) debut = t;
    if (f.fondus[k]) fin = t;
  }
  assert(fin !== null && Math.abs(fin - debut - 10) < 0.2, `${n.nom} : le mur a fondu en ${fin - debut} s au lieu de 10`);
  console.log(`✓ ${n.nom} : sortie à ${long} cases ; murs fondus en 10 s ; robot gagnant aux ${essais.length} vitesses (${essais.map(r => `${r.murs} murs en ${r.t.toFixed(0)} s`).join(", ")})`);
}

// 2. La bille ne traverse jamais un mur, même à pleine vitesse et tablette très penchée.
const n = lireNiveau(NIVEAUX[0]);
let traversees = 0;
for (const [gx, gy] of [[9.8, 0], [-9.8, 0], [0, 9.8], [0, -9.8], [7, 7], [-7, 5]]) {
  const b = Physique.creerBille(n.depart);
  b.vx = Math.sign(gx) * 12; b.vy = Math.sign(gy) * 12;
  for (let i = 0; i < 600; i++) {
    Physique.avancer(b, { x: gx, y: gy }, 1 / 20, n.murs);   // pas de temps le plus long autorisé
    const dedans = n.murs.some(m => b.x > m.x && b.x < m.x + m.l && b.y > m.y && b.y < m.y + m.h);
    const dehors = b.x < 0 || b.y < 0 || b.x > n.colonnes || b.y > n.lignes;
    if (dedans || dehors) traversees++;
  }
}
assert.strictEqual(traversees, 0, `${traversees} traversées de mur`);
console.log("✓ aucune traversée de mur (6 directions × 30 s à pleine vitesse)");

// 3. À plat, la bille reste immobile ; légèrement penchée, elle part.
const b = Physique.creerBille(n.depart);
for (let i = 0; i < 60; i++) Physique.avancer(b, { x: 0.05, y: 0.05 }, 1 / 60, n.murs);
assert(Math.hypot(b.x - n.depart.x, b.y - n.depart.y) < 1e-9, "la bille bouge alors que la tablette est à plat");
for (let i = 0; i < 30; i++) Physique.avancer(b, { x: 1.5, y: 0 }, 1 / 60, n.murs);
assert(b.x > n.depart.x + 0.1, "la bille ne part pas quand on penche");
console.log(`✓ immobile à plat, et part quand on penche (${(b.x - n.depart.x).toFixed(2)} case en 0,5 s à ~9°)`);

// 4. Pièges : jamais sur le départ, l'arrivée, un trou rose ou une étoile ; contournables en longeant un mur.
const zones = NIVEAUX.flatMap(b => { const n = lireNiveau(b); return [n, ...n.salles]; });
for (const n of zones) {
  for (const p of n.pieges.concat(n.mobiles || [])) {
    assert(Math.hypot(p.x - n.depart.x, p.y - n.depart.y) > 0.5, `${n.nom} : piège sur le départ`);
    assert(Math.hypot(p.x - n.arrivee.x, p.y - n.arrivee.y) > 0.5, `${n.nom} : piège sur l'arrivée`);
    for (const r of n.roses) assert(Math.hypot(p.x - r.x, p.y - r.y) > 0.5, `${n.nom} : piège sur un trou rose`);
    if (n.bonus) assert(Math.hypot(p.x - n.bonus.x, p.y - n.bonus.y) > 0.5, `${n.nom} : piège sur l'étoile`);
  }
  // Bille collée au mur d'un couloir : son centre est à (0,5 - demi-mur - rayon) du milieu du couloir.
  const longeMur = { x: 0.5 + (0.5 - n.epaisseur / 2 - Physique.REGLAGES.rayon), y: 0.5 };
  assert(!Physique.dansLeTrou({ ...longeMur, rayon: Physique.REGLAGES.rayon }, { x: 0.5, y: 0.5 }, Physique.REGLAGES.rayonPiege),
    `${n.nom} : un piège ne peut pas être contourné en longeant le mur`);
  const nb = n.pieges.length + (n.mobiles || []).length;
  if (nb) console.log(`✓ ${n.nom} : ${nb} trous (fixes et mouvants), tous contournables en longeant un mur`);
}
