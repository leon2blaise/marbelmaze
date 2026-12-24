(() => {
const M = MINI_JEU;
const monde = `const niveau = { murs: [
  { x: 0, y: 0, l: 400, h: 20 }, { x: 0, y: 280, l: 400, h: 20 },
  { x: 0, y: 0, l: 20, h: 300 }, { x: 380, y: 0, l: 20, h: 300 },
  { x: 180, y: 90, l: 40, h: 120 },
] };
const bille = { x: 80, y: 150, vx: 0, vy: 0, rayon: 15 };
`;
const programme = collision => M.entete + monde + M.reglages + M.touches + collision + M.avancer() + M.cercle + M.dessiner() + M.boucle();
const trou = M.collision.replace(/  bille\.x \+= nx[\s\S]*?\n\}/, "  // 1. Repousser la bille hors du mur\n\n  // 2. La faire rebondir\n\n}");

const bords = corps => M.entete + `const bille = { x: 100, y: 80, vx: 260, vy: 190, rayon: 20 };
const REBOND = 0.8;
` + M.cercle + `
let precedent = 0;
function boucle(t) {
  const dt = Math.min((t - precedent) / 1000, 0.05);
  precedent = t;
  bille.x += bille.vx * dt;
  bille.y += bille.vy * dt;

${corps}
  ctx.fillStyle = "seagreen";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  cercle(bille.x, bille.y, bille.rayon, "silver");
  requestAnimationFrame(boucle);
}
requestAnimationFrame(boucle);`;
const gauche = `  if (bille.x < bille.rayon) {
    bille.x = bille.rayon;
    bille.vx = -bille.vx * REBOND;
  }
`;
const VOIR = ["bille.x", "bille.y", "bille.vx", "bille.vy"];

CHAPITRES[14] = {
  objectif: "La fonction la plus maligne du jeu : repousser la bille hors du mur, puis la faire rebondir.",
  etapes: [
    { type: "texte", html: `
      <h2>Rebondir sur un bord</h2>
      <p>Une bille arrive sur le bord gauche. Il faut faire deux choses :</p>
      <ol><li>la <strong>remettre en place</strong>, pour qu'elle ne soit pas à moitié sortie ;</li>
      <li><strong>retourner sa vitesse</strong> horizontale : <code>vx</code> change de signe.</li></ol>
      <p>Une vraie bille perd de l'énergie dans le choc. On multiplie donc par un nombre plus petit que 1, ici <code>REBOND</code>.</p>` },
    { type: "exercice", id: "14-bords", langage: "canvas", voir: VOIR, titre: "Le billard", simulation: { images: 300 },
      consigne: `<p>Le bord gauche est fait. Ajoutez les trois autres, sur le même modèle.</p>`,
      depart: bords(gauche + "\n  // À vous : à droite, en haut, en bas\n"),
      indices: ["À droite, la limite est canvas.width - bille.rayon.", "En haut et en bas, on retourne vy, pas vx."],
      solution: bords(gauche + `  if (bille.x > canvas.width - bille.rayon) {
    bille.x = canvas.width - bille.rayon;
    bille.vx = -bille.vx * REBOND;
  }
  if (bille.y < bille.rayon) {
    bille.y = bille.rayon;
    bille.vy = -bille.vy * REBOND;
  }
  if (bille.y > canvas.height - bille.rayon) {
    bille.y = canvas.height - bille.rayon;
    bille.vy = -bille.vy * REBOND;
  }
`),
      verifier: ({ images }) => {
        const v = images.map(i => i.valeurs);
        for (const p of v) {
          if (p["bille.x"] > 380.01) return "La bille dépasse le bord droit.";
          if (p["bille.y"] > 280.01) return "La bille dépasse le bord du bas.";
          if (p["bille.y"] < 19.99) return "La bille dépasse le bord du haut.";
          if (p["bille.x"] < 19.99) return "La bille dépasse le bord gauche : gardez le premier bloc.";
        }
        const suites = axe => v.map(p => p["bille.v" + axe]).filter((n, i, t) => i && n !== t[i - 1]);
        const vx = suites("x"), vy = suites("y");
        if (!vx.length || !(Math.abs(vx[0] + 260 * 0.8) < 1)) return "À droite, vx doit changer de signe et être multiplié par REBOND.";
        if (vy.length < 2 || !(Math.abs(vy[0] + 190 * 0.8) < 1)) return "En bas, vy doit changer de signe et être multiplié par REBOND.";
        return Math.abs(vy[1] - 190 * 0.64) < 1 ? null : "En haut aussi, vy doit changer de signe et être multiplié par REBOND.";
      } },
    { type: "texte", html: `
      <h2>Rebondir sur n'importe quel mur</h2>
      <p>Et sur un coin ? Ni gauche, ni haut : quelque part entre les deux. Il faut une méthode qui marche dans toutes les directions.</p>
      <p>Au chapitre 13, vous avez trouvé le point du mur le plus proche. La flèche qui part de ce point et va vers le centre de la bille indique par où <strong>repousser</strong> la bille. On la raccourcit pour qu'elle mesure exactement 1, et on l'appelle la <strong>normale</strong> : <code>(nx, ny)</code>.</p>
      <pre class="exemple">const nx = dx / d;   // mur à gauche de la bille : nx = 1 et ny = 0
const ny = dy / d;   // sol sous la bille : nx = 0 et ny = -1</pre>
      <p><strong>Étape 1, repousser.</strong> La bille est enfoncée de <code>bille.rayon - d</code>. On la déplace d'autant, dans le sens de la normale.</p>
      <p><strong>Étape 2, rebondir.</strong> On calcule quelle part de la vitesse va vers le mur :</p>
      <pre class="exemple">const vn = bille.vx * nx + bille.vy * ny;</pre>
      <p>Si <code>vn</code> est négatif, la bille fonce dans le mur. S'il est positif, elle s'en éloigne déjà : rien à faire. Pour rebondir, on enlève cette part, puis on en rajoute un peu dans l'autre sens :</p>
      <pre class="exemple">bille.vx -= (1 + REBOND) * vn * nx;
bille.vy -= (1 + REBOND) * vn * ny;</pre>
      <p>C'est le passage le plus difficile du cours, Iz. Si tout n'est pas clair à la première lecture, c'est normal. Essayez d'abord, puis revenez lire.</p>` },
    { type: "essai", id: "14-essai", langage: "js", code: `// La bille descend vers la droite et tape le sol.
let vx = 100;
let vy = 80;
const nx = 0;      // le sol pousse vers le haut
const ny = -1;
const REBOND = 0.5;

const vn = vx * nx + vy * ny;
console.log(\`Vitesse vers le sol : \${vn}\`);

vx -= (1 + REBOND) * vn * nx;
vy -= (1 + REBOND) * vn * ny;
console.log(\`Après le choc : vx = \${vx}, vy = \${vy}\`);`, suite: `<p>La vitesse horizontale n'a pas changé. La verticale est repartie vers le haut, deux fois plus faible. Avec <code>nx = -1</code> et <code>ny = 0</code>, vous simulez un mur à droite.</p>` },
    { type: "exercice", id: "14-collision", langage: "canvas", voir: VOIR, titre: "La fonction collision",
      consigne: `<p>Complétez la fin de <code>collision</code> avec les deux étapes. Ensuite, jouez : la bille doit rebondir sur les bords et sur le bloc du milieu, coins compris.</p>`,
      depart: programme(trou),
      indices: ["Étape 1 : bille.x += nx * (bille.rayon - d); et la même chose pour y avec ny.", "Étape 2 : calculez vn. Si vn >= 0, on sort avec return.", "Puis les deux lignes de rebond du cours."],
      solution: programme(M.collision),
      verifier: async ({ code, relancer, tenir }) => {
        for (const cles of [["ArrowRight"], ["ArrowLeft"], ["ArrowDown"], ["ArrowUp"], ["ArrowRight", "ArrowDown"]]) {
          const { images, erreur } = await relancer(code, { images: 240, touches: cles.flatMap(k => tenir(k, 2, 239)) }); if (erreur) return erreur.message;
          for (const { valeurs: b } of images) {
            const x = b["bille.x"], y = b["bille.y"];
            if (x < 34 || x > 366 || y < 34 || y > 266) return "La bille s'enfonce dans un mur du bord : l'étape 1 doit la repousser.";
            if (Math.hypot(x - Math.max(180, Math.min(x, 220)), y - Math.max(90, Math.min(y, 210))) < 14) return "La bille s'enfonce dans le bloc du milieu.";
          }
          if (cles.length === 1 && cles[0] !== "ArrowUp") {
            const axe = cles[0] === "ArrowDown" ? "bille.vy" : "bille.vx", s = cles[0] === "ArrowLeft" ? -1 : 1, v = images.map(i => i.valeurs[axe] * s);
            const choc = v.findIndex(n => n < -1);
            if (choc < 0) return "La bille s'arrête contre le mur, mais elle ne rebondit pas : c'est l'étape 2.";
            const r = -v[choc] / v[choc - 1];
            if (r < 0.25 || r > 0.45) return `Après le choc, la bille repart avec ${Math.round(r * 100)} % de sa vitesse. Avec REBOND à 0.35, ce devrait être environ 35 %.`;
          }
        }
        return null;
      } },
    { type: "jeu", html: `<p>La suite de la fonction <code>collision</code> du vrai jeu. Vous savez maintenant la lire en entier :</p>`,
      extraits: [{ fichier: "physique.js", langage: "js", code: `if (d > 1e-9) { nx = dx / d; ny = dy / d; }\nb.x += nx * (b.rayon - d);\nb.y += ny * (b.rayon - d);\nconst vn = b.vx * nx + b.vy * ny;\nif (vn >= 0) return 0;` }],
      suite: `<p>Ensuite, le vrai jeu ajoute une finesse. Si le choc est très faible, la bille ne rebondit pas du tout. Sinon, elle tremblerait sans arrêt en roulant le long d'un mur. <code>1e-9</code> est une façon d'écrire 0,000000001.</p>` },
    { type: "quiz", questions: [
      { question: "Que se passe-t-il si on retourne la vitesse sans remettre la bille en place ?", choix: ["Rien de spécial", "Elle peut rester coincée dans le mur", "Elle va plus vite"], bonne: 1, explication: "Encore enfoncée à l'image suivante, elle se retourne une deuxième fois, puis une troisième…" },
      { question: "vn est positif. Que fait la bille ?", choix: ["Elle s'éloigne déjà du mur", "Elle fonce dedans", "Elle est arrêtée"], bonne: 0, explication: "La normale pointe hors du mur : aller dans son sens, c'est s'éloigner." },
      { question: "REBOND vaut 0. Que se passe-t-il au choc ?", choix: ["La bille traverse", "La bille repart à la même vitesse", "La bille s'arrête contre le mur, ou glisse le long"], bonne: 2, explication: "La part de vitesse vers le mur disparaît, le reste continue." },
    ] },
  ],
};
})();
