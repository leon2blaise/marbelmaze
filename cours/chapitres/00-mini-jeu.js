// Morceaux du mini Marble Maze construit aux chapitres 13 à 18, assemblés pour les codes de départ et les solutions.
globalThis.MINI_JEU = (() => {
  const entete = `const canvas = document.getElementById("jeu");
const ctx = canvas.getContext("2d");
`;
  const touches = `const touches = {};
addEventListener("keydown", e => { touches[e.key] = true; });
addEventListener("keyup", e => { touches[e.key] = false; });
`;
  const plan = `const TAILLE = 40;
const plan = [
  "##########",
  "#S..#...O#",
  "#.#.#.##.#",
  "#.#...#..#",
  "#.###.#.##",
  "#..O#...A#",
  "##########",
];
`;
  const lirePlan = `
function lirePlan(plan) {
  const niveau = { murs: [], trous: [], depart: null, arrivee: null };
  for (let l = 0; l < plan.length; l++) {
    for (let c = 0; c < plan[l].length; c++) {
      const lettre = plan[l][c];
      const centre = { x: (c + 0.5) * TAILLE, y: (l + 0.5) * TAILLE };
      if (lettre === "#") niveau.murs.push({ x: c * TAILLE, y: l * TAILLE, l: TAILLE, h: TAILLE });
      if (lettre === "O") niveau.trous.push(centre);
      if (lettre === "S") niveau.depart = centre;
      if (lettre === "A") niveau.arrivee = centre;
    }
  }
  return niveau;
}
`;
  const collision = `
function collision(bille, mur) {
  const px = Math.max(mur.x, Math.min(bille.x, mur.x + mur.l));
  const py = Math.max(mur.y, Math.min(bille.y, mur.y + mur.h));
  const dx = bille.x - px;
  const dy = bille.y - py;
  const d = Math.hypot(dx, dy);
  if (d >= bille.rayon || d === 0) return;
  const nx = dx / d;
  const ny = dy / d;
  bille.x += nx * (bille.rayon - d);
  bille.y += ny * (bille.rayon - d);
  const vn = bille.vx * nx + bille.vy * ny;
  if (vn >= 0) return;
  bille.vx -= (1 + REBOND) * vn * nx;
  bille.vy -= (1 + REBOND) * vn * ny;
}
`;
  const avancer = (murs = "  for (const mur of niveau.murs) collision(bille, mur);\n") => `
function avancer(dt) {
  let ax = 0;
  let ay = 0;
  if (touches.ArrowRight) ax = PENTE;
  if (touches.ArrowLeft) ax = -PENTE;
  if (touches.ArrowDown) ay = PENTE;
  if (touches.ArrowUp) ay = -PENTE;
  bille.vx = (bille.vx + ax * dt) * (1 - FROTTEMENT * dt);
  bille.vy = (bille.vy + ay * dt) * (1 - FROTTEMENT * dt);
  const v = Math.hypot(bille.vx, bille.vy);
  if (v > VITESSE_MAX) {
    bille.vx *= VITESSE_MAX / v;
    bille.vy *= VITESSE_MAX / v;
  }
  bille.x += bille.vx * dt;
  bille.y += bille.vy * dt;
${murs}}
`;
  const reglages = `const PENTE = 500;
const FROTTEMENT = 0.6;
const VITESSE_MAX = 300;
const REBOND = 0.35;
`;
  const cercle = `
function cercle(x, y, rayon, couleur) {
  ctx.fillStyle = couleur;
  ctx.beginPath();
  ctx.arc(x, y, rayon, 0, 2 * Math.PI);
  ctx.fill();
}
`;
  const dessiner = (milieu = "", fin = "") => `
function dessiner() {
  ctx.fillStyle = "seagreen";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = "royalblue";
  for (const mur of niveau.murs) ctx.fillRect(mur.x, mur.y, mur.l, mur.h);
${milieu}  cercle(bille.x, bille.y, bille.rayon, "silver");
${fin}}
`;
  const boucle = (corps = "  avancer(dt);") => `
let precedent = 0;
function boucle(t) {
  const dt = Math.min((t - precedent) / 1000, 1 / 30);
  precedent = t;
${corps}
  dessiner();
  requestAnimationFrame(boucle);
}
requestAnimationFrame(boucle);`;
  const bille = `
const niveau = lirePlan(plan);
const bille = { x: niveau.depart.x, y: niveau.depart.y, vx: 0, vy: 0, rayon: 10 };
`;
  // Plans d'essai pour les corrections : la case visée est juste à droite du départ.
  const couloir = lettre => ["##########", `#S..${lettre}....#`, ...Array(4).fill("##########"), "##########"];
  return { entete, touches, plan, lirePlan, collision, avancer, reglages, cercle, dessiner, boucle, bille, couloir };
})();
