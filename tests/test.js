// Vérifications sans navigateur : node tests/test.js
const assert = require("assert");
const { NIVEAUX, lireNiveau } = require("../niveaux.js");
const { Physique } = require("../physique.js");

// 1. Chaque niveau et chaque salle bonus se lit et a une solution (parcours en largeur sur les cases).
function atteignables(n, plan, depuis) {
  const ouvert = (c, l, dc, dl) => {
    if (dc === 1) return plan[2 * l + 1][3 * (c + 1)] !== "|";
    if (dc === -1) return plan[2 * l + 1][3 * c] !== "|";
    if (dl === 1) return plan[2 * (l + 1)][3 * c + 1] !== "-";
    return plan[2 * l][3 * c + 1] !== "-";
  };
  const d = [Math.floor(depuis.x), Math.floor(depuis.y)], vus = new Set([d.join()]), file = [d];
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
    assert([2, 3, 4].every(k => s.portails.some(p => p.niveau === k && zs.has(caseDe(p)))), `${n.nom} : sorties secrètes inaccessibles`);
    console.log(`  ✓ passage secret → « ${s.nom} », sorties vers les niveaux ${s.portails.map(p => p.niveau).join(", ")} accessibles`);
  }
  console.log(`✓ ${n.nom} : ${n.colonnes}×${n.lignes} cases, ${n.murs.length} murs, solution trouvée`
    + (n.roses.length ? `, ${n.roses.length} trous roses accessibles` : ""));
  (brut.salles || []).forEach((s, i) => {
    const salle = n.salles[i];
    assert(s.plan.every(l => l.length === s.plan[0].length), `${salle.nom} : lignes de longueurs différentes`);
    assert(salle.bonus, `Salle ${salle.nom} : il manque l'étoile B`);
    assert(["bouchons", "teleporteur", "multibille"].includes(salle.typeBonus), `Salle ${salle.nom} : bonus inconnu « ${salle.typeBonus} »`);
    const z = atteignables(salle, s.plan, salle.depart);
    assert(z.has(caseDe(salle.bonus)) && z.has(caseDe(salle.arrivee)), `Salle ${salle.nom} : étoile ou sortie inaccessible`);
    console.log(`  ✓ salle bonus « ${salle.nom} » : ${salle.colonnes}×${salle.lignes}, étoile et sortie accessibles`);
  });
}

// Astéroïdes : un vrai couloir (3 cases au moins), qui évite la case de départ.
for (const brut of NIVEAUX) {
  const n = lireNiveau(brut);
  for (const a of n.asteroides) {
    assert(a.fin - a.debut >= 2, `${n.nom} : couloir trop court pour un astéroïde`);
    const [c, l] = [Math.floor(n.depart.x), Math.floor(n.depart.y)];
    const [long, rang] = a.horizontal ? [c, l] : [l, c];
    assert(!(rang === a.rang && long >= a.debut && long <= a.fin), `${n.nom} : un astéroïde passe sur le départ`);
  }
  if (n.asteroides.length) console.log(`✓ ${n.nom} : ${n.asteroides.length} astéroïdes, couloirs corrects`);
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
