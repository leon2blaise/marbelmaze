(() => {
const programme = (corps, vx = 0, reglages = "") => `const canvas = document.getElementById("jeu");
const ctx = canvas.getContext("2d");
const bille = { x: 60, y: 150, vx: ${vx}, vy: 0, rayon: 15 };
const FROTTEMENT = 0.6;
const PENTE = 500;
${reglages}const touches = {};
addEventListener("keydown", e => { touches[e.key] = true; });
addEventListener("keyup", e => { touches[e.key] = false; });

function avancer(dt) {
  let ax = 0;
  let ay = 0;
  if (touches.ArrowRight) ax = PENTE;
  if (touches.ArrowLeft) ax = -PENTE;
  if (touches.ArrowDown) ay = PENTE;
  if (touches.ArrowUp) ay = -PENTE;
  bille.vx += ax * dt;
  bille.vy += ay * dt;
${corps}
  bille.x += bille.vx * dt;
  bille.y += bille.vy * dt;
}

let precedent = 0;
function boucle(t) {
  const dt = Math.min((t - precedent) / 1000, 0.05);
  precedent = t;
  avancer(dt);

  ctx.fillStyle = "seagreen";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = "silver";
  ctx.beginPath();
  ctx.arc(bille.x, bille.y, bille.rayon, 0, 2 * Math.PI);
  ctx.fill();
  requestAnimationFrame(boucle);
}
requestAnimationFrame(boucle);`;
const VOIR = ["bille.vx", "bille.vy"];
const FREIN = "\n  bille.vx *= 1 - FROTTEMENT * dt;\n  bille.vy *= 1 - FROTTEMENT * dt;\n";

CHAPITRES[12] = {
  objectif: "Freiner la bille naturellement, et l'empêcher d'aller trop vite pour le jeu.",
  etapes: [
    { type: "texte", html: `
      <h2>Perdre un peu de vitesse, tout le temps</h2>
      <p>Une bille qui roule frotte contre le plateau et contre l'air. Plus elle va vite, plus elle perd de vitesse. On enlève donc une <strong>fraction</strong> de la vitesse, pas un nombre fixe.</p>
      <p>Avec un frottement de 0,6, la bille perd environ 60 % de sa vitesse par seconde. Pendant une petite durée <code>dt</code>, il lui en reste donc :</p>
      <pre class="exemple">bille.vx = bille.vx * (1 - FROTTEMENT * dt);
bille.vx *= 1 - FROTTEMENT * dt;   // la même chose, en court</pre>` },
    { type: "essai", id: "12-essai", langage: "js", code: `const FROTTEMENT = 0.6;\nconst dt = 0.5;          // une demi-seconde par tour\nlet v = 100;\n\nfor (let i = 0; i < 8; i++) {\n  v *= 1 - FROTTEMENT * dt;\n  console.log(v.toFixed(1));\n}`,
      suite: `<p><code>toFixed(1)</code> garde un seul chiffre après la virgule. Remarquez : la vitesse chute vite au début, puis lentement. Essayez un frottement de 0.1, comme sur la glace.</p>` },
    { type: "exercice", id: "12-frein", langage: "canvas", voir: VOIR, titre: "La bille ralentit",
      consigne: `<p>Au départ, la bille est lancée vers la droite. Ajoutez le frottement sur <code>vx</code> et sur <code>vy</code>, à l'endroit indiqué.</p>`,
      depart: programme("\n  // Le frottement ici\n", 300),
      indices: ["bille.vx *= 1 - FROTTEMENT * dt;", "N'oubliez pas la même ligne pour vy."],
      solution: programme(FREIN, 300),
      verifier: async ({ code, relancer, tenir }) => {
        for (const cadence of [60, 120]) {
          const { valeurs, erreur } = await relancer(code, { cadence, images: cadence * 2 }); if (erreur) return erreur.message;
          const v = valeurs["bille.vx"];
          if (v > 250) return "La bille ne ralentit pas assez.";
          if (Math.abs(v - 89) > 10) return `Deux secondes après le départ, la vitesse est de ${Math.round(v)}. J'attendais environ 89 : le frottement doit être multiplié par dt.`;
        }
        const bas = (await relancer(code, { images: 120, touches: tenir("ArrowDown", 2, 32) })).images;
        return bas[115].valeurs["bille.vy"] < bas[35].valeurs["bille.vy"] * 0.7 ? null : "Le frottement manque sur vy : la bille ne ralentit pas en vertical.";
      } },
    { type: "texte", html: `
      <h2>Une vitesse maximale</h2>
      <p>Une bille trop rapide est injouable. Pire, entre deux images, elle pourrait sauter de l'autre côté d'un mur sans le toucher !</p>
      <p>On ne peut pas limiter <code>vx</code> et <code>vy</code> séparément, car en diagonale la vitesse réelle serait plus grande que la limite. La vraie vitesse, c'est encore Pythagore :</p>
      <pre class="exemple">const v = Math.hypot(bille.vx, bille.vy);</pre>
      <p>Si <code>v</code> dépasse le maximum, on multiplie <code>vx</code> et <code>vy</code> par <code>VITESSE_MAX / v</code>. Par exemple, à 600 pour un maximum de 300, on multiplie les deux par 0,5. La direction reste la même.</p>` },
    { type: "exercice", id: "12-max", langage: "canvas", voir: VOIR, titre: "Limiter la vitesse",
      consigne: `<p>Après le frottement, limitez la vitesse à <code>VITESSE_MAX</code>, dans toutes les directions.</p>`,
      depart: programme(FREIN + "\n  // La limite de vitesse ici\n", 0, "const VITESSE_MAX = 300;\n"),
      indices: ["Calculez v avec Math.hypot, puis comparez v à VITESSE_MAX.", "if (v > VITESSE_MAX) { bille.vx *= VITESSE_MAX / v; … }"],
      solution: programme(FREIN + `
  const v = Math.hypot(bille.vx, bille.vy);
  if (v > VITESSE_MAX) {
    bille.vx *= VITESSE_MAX / v;
    bille.vy *= VITESSE_MAX / v;
  }
`, 0, "const VITESSE_MAX = 300;\n"),
      verifier: async ({ code, relancer, tenir }) => {
        for (const cles of [["ArrowRight"], ["ArrowLeft"], ["ArrowDown"], ["ArrowRight", "ArrowUp"]]) {
          const { valeurs: b, erreur } = await relancer(code, { images: 120, touches: cles.flatMap(k => tenir(k, 2, 119)) }); if (erreur) return erreur.message;
          const v = Math.hypot(b["bille.vx"], b["bille.vy"]), ou = cles.length > 1 ? "en diagonale" : "en ligne droite";
          if (v > 306) return `La bille atteint ${Math.round(v)} ${ou}. Le maximum est 300.`;
          if (v < 280) return `La bille est trop lente ${ou} : elle plafonne à ${Math.round(v)} au lieu de 300.`;
          if (cles.length > 1 && Math.abs(b["bille.vx"] + b["bille.vy"]) > 5) return "En diagonale, la direction a changé : multipliez vx et vy par le même nombre.";
        }
        return null;
      } },
    { type: "jeu", html: `<p>Dans <code>physique.js</code>, juste entre la vitesse et la position :</p>`,
      extraits: [{ fichier: "physique.js", langage: "js", code: `const frein = Math.max(0, 1 - REGLAGES.roulement * h);\nbille.vx *= frein; bille.vy *= frein;\nconst v = Math.hypot(bille.vx, bille.vy);\nif (v > REGLAGES.vitesseMax) { bille.vx *= REGLAGES.vitesseMax / v; bille.vy *= REGLAGES.vitesseMax / v; }` }],
      suite: `<p>Les réglages sont réunis en haut du fichier, dans l'objet <code>REGLAGES</code>. Le frottement du vrai jeu s'appelle <code>roulement</code>, et il vaut 0,6, comme le vôtre.</p>
      <div class="mission"><h3>Mission : une bille sur la glace</h3><ol><li>Dans <code>physique.js</code>, trouvez <code>roulement: 0.6</code> et mettez 0.05 ;</li><li>enregistrez, puis <a href="../index.html#niveau1" target="_blank">jouez au niveau 1</a> ;</li><li>essayez ensuite 5, comme dans de la boue ;</li><li>remettez 0.6.</li></ol></div>` },
    { type: "quiz", questions: [
      { question: "Le frottement enlève…", choix: ["Une fraction de la vitesse", "Toujours 10 pixels par seconde", "De la position"], bonne: 0, explication: "Plus la bille va vite, plus elle est freinée." },
      { question: "vx = 300 et vy = 400. Quelle est la vitesse réelle ?", choix: ["700", "400", "500"], bonne: 2, explication: "Math.hypot(300, 400) = 500, selon Pythagore." },
      { question: "Que risque une bille beaucoup trop rapide ?", choix: ["De grossir", "De passer à travers un mur entre deux images", "Rien"], bonne: 1, explication: "Si elle avance de plus que l'épaisseur du mur en une image, elle ne le touche jamais." },
    ] },
  ],
};
})();
