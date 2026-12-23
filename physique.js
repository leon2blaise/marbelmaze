// Physique de la bille, en unités de case (1 = largeur d'une case du labyrinthe).
const Physique = (() => {
  const REGLAGES = {
    rayon: 0.17,          // rayon de la bille
    // Trou piégé : assez petit pour qu'une bille qui longe le mur d'un couloir passe à côté.
    rayonPiege: 0.22,
    // Accélération : une bille qui roule reçoit 5/7 de la gravité (le reste la fait tourner).
    // CASES_PAR_METRE fixe l'échelle : une case ≈ 3,5 cm d'un vrai plateau.
    casesParMetre: 28,
    sensibilite: 0.6,     // < 1 : plus calme que la réalité, plus jouable
    zoneMorte: 0.12,      // m/s² : en dessous, on considère la tablette à plat (bruit du capteur)
    roulement: 0.6,       // freinage du roulement (par seconde)
    rebond: 0.35,         // part de la vitesse renvoyée par un mur
    frottementMur: 0.1,   // perte de vitesse le long d'un mur lors d'un choc
    vitesseMax: 12,       // cases/s
  };

  function creerBille(depart) {
    return { x: depart.x, y: depart.y, vx: 0, vy: 0, rayon: REGLAGES.rayon };
  }

  // Fait avancer la bille de dt secondes ; g = gravité dans le plan de l'écran (m/s²).
  // Renvoie l'intensité du plus fort choc contre un mur (cases/s), pour un éventuel son.
  function avancer(bille, g, dt, murs) {
    let gx = g.x, gy = g.y;
    if (Math.hypot(gx, gy) < REGLAGES.zoneMorte) { gx = 0; gy = 0; }
    const a = (5 / 7) * REGLAGES.casesParMetre * REGLAGES.sensibilite;
    // Sous-pas : la bille ne parcourt jamais plus d'un tiers de son rayon d'un coup,
    // pour ne jamais traverser un mur même lancée à pleine vitesse.
    const vitesse = Math.hypot(bille.vx, bille.vy) + Math.hypot(gx, gy) * a * dt;
    const n = Math.max(1, Math.ceil((vitesse * dt) / (bille.rayon / 3)));
    const h = dt / n;
    let choc = 0;
    for (let i = 0; i < n; i++) {
      bille.vx += gx * a * h;
      bille.vy += gy * a * h;
      const frein = Math.max(0, 1 - REGLAGES.roulement * h);
      bille.vx *= frein; bille.vy *= frein;
      const v = Math.hypot(bille.vx, bille.vy);
      if (v > REGLAGES.vitesseMax) { bille.vx *= REGLAGES.vitesseMax / v; bille.vy *= REGLAGES.vitesseMax / v; }
      bille.x += bille.vx * h;
      bille.y += bille.vy * h;
      for (const m of murs) choc = Math.max(choc, collision(bille, m));
    }
    return choc;
  }

  // Cercle contre rectangle : repousse la bille hors du mur et la fait rebondir.
  function collision(b, m) {
    const px = Math.max(m.x, Math.min(b.x, m.x + m.l));
    const py = Math.max(m.y, Math.min(b.y, m.y + m.h));
    let dx = b.x - px, dy = b.y - py;
    let d = Math.hypot(dx, dy);
    if (d >= b.rayon) return 0;
    let nx, ny;
    if (d > 1e-9) { nx = dx / d; ny = dy / d; }
    else {
      // Centre dans le mur (ne devrait pas arriver) : sortir par le côté le plus proche.
      const cotes = [[b.x - m.x, -1, 0], [m.x + m.l - b.x, 1, 0], [b.y - m.y, 0, -1], [m.y + m.h - b.y, 0, 1]];
      cotes.sort((p, q) => p[0] - q[0]);
      [, nx, ny] = cotes[0];
      d = -cotes[0][0];
    }
    b.x += nx * (b.rayon - d);
    b.y += ny * (b.rayon - d);
    const vn = b.vx * nx + b.vy * ny;
    if (vn >= 0) return 0;
    // Composante normale renvoyée (rebond) ; un vrai choc freine aussi le long du mur,
    // mais une bille qui roule simplement en appui contre un mur n'est pas freinée.
    const vraiChoc = -vn > 0.5;
    const garde = vraiChoc ? 1 - REGLAGES.frottementMur : 1;
    const renvoi = vraiChoc ? REGLAGES.rebond : 0;
    const tx = b.vx - vn * nx, ty = b.vy - vn * ny;
    b.vx = tx * garde - renvoi * vn * nx;
    b.vy = ty * garde - renvoi * vn * ny;
    return -vn;
  }

  // La bille tombe quand son centre passe au-dessus du trou.
  function dansLeTrou(bille, trou, rayonTrou) {
    return Math.hypot(bille.x - trou.x, bille.y - trou.y) < rayonTrou - bille.rayon * 0.3;
  }

  // Choc entre deux billes de même masse : on les sépare, puis elles échangent leur vitesse
  // le long de la ligne qui joint leurs centres (avec un peu de perte).
  function entreBilles(a, b) {
    const dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy), min = a.rayon + b.rayon;
    if (d >= min || d < 1e-9) return;
    const nx = dx / d, ny = dy / d, recouvrement = (min - d) / 2;
    a.x -= nx * recouvrement; a.y -= ny * recouvrement;
    b.x += nx * recouvrement; b.y += ny * recouvrement;
    const rapprochement = (a.vx - b.vx) * nx + (a.vy - b.vy) * ny;
    if (rapprochement <= 0) return;
    const j = rapprochement * (1 + 0.8) / 2;
    a.vx -= j * nx; a.vy -= j * ny; b.vx += j * nx; b.vy += j * ny;
  }

  // Choc contre un obstacle rond en mouvement (astéroïde), bien plus lourd que la bille : lui ne dévie pas.
  // La bille est repoussée, sans jamais entrer dans un mur. Renvoie vrai si elle est coincée
  // entre l'obstacle et un mur : c'est alors à l'obstacle de reculer.
  function contreObstacle(b, o, murs) {
    let dx = b.x - o.x, dy = b.y - o.y, d = Math.hypot(dx, dy);
    const min = b.rayon + o.rayon;
    if (d >= min) return false;
    if (d < 1e-9) { dx = 1; dy = 0; d = 1; b.x = o.x; }
    const nx = dx / d, ny = dy / d;
    b.x = o.x + nx * min; b.y = o.y + ny * min;
    const vn = (b.vx - o.vx) * nx + (b.vy - o.vy) * ny;
    if (vn < 0) { b.vx -= 1.7 * vn * nx; b.vy -= 1.7 * vn * ny; }
    for (const m of murs) collision(b, m);
    return Math.hypot(b.x - o.x, b.y - o.y) < min - 0.01 && o.vx * nx + o.vy * ny > 0;
  }

  return { REGLAGES, creerBille, avancer, dansLeTrou, entreBilles, contreObstacle };
})();

if (typeof module !== "undefined") module.exports = { Physique };
