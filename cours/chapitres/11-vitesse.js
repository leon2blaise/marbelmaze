(() => {
const programme = corps => `const canvas = document.getElementById("jeu");
const ctx = canvas.getContext("2d");
const bille = { x: 60, y: 150, vx: 0, vy: 0, rayon: 15 };
const touches = {};
addEventListener("keydown", e => { touches[e.key] = true; });
addEventListener("keyup", e => { touches[e.key] = false; });

function avancer(dt) {
${corps}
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
const VOIR = ["bille.x", "bille.y", "bille.vx", "bille.vy"];

CHAPITRES[11] = {
  objectif: "Pourquoi une vraie bille ne démarre-t-elle pas d'un coup ? Parce qu'on ne règle pas sa vitesse : on la pousse.",
  etapes: [
    { type: "texte", html: `
      <h2>Position, vitesse, accélération</h2>
      <p>Au chapitre 10, la bille passait de l'arrêt à la pleine vitesse en un instant. Dans la réalité, quand vous penchez un plateau, la bille part doucement, puis va de plus en plus vite.</p>
      <ul><li>La <strong>vitesse</strong> dit de combien change la position chaque seconde.</li>
      <li>L'<strong>accélération</strong> dit de combien change la vitesse chaque seconde.</li></ul>
      <p>Cela donne deux lignes, une par étage :</p>
      <pre class="exemple">bille.vx += ax * dt;         // la pente change la vitesse
bille.x += bille.vx * dt;    // la vitesse change la position</pre>
      <p><code>vx</code> est la vitesse horizontale et <code>ax</code> l'accélération horizontale. On fait la même chose en vertical, avec <code>vy</code> et <code>ay</code>.</p>` },
    { type: "essai", id: "11-essai", langage: "js", code: `// Une bille sur une pente, seconde par seconde\nlet x = 0;\nlet v = 0;\nconst a = 10;\n\nfor (let s = 1; s <= 5; s++) {\n  v = v + a;\n  x = x + v;\n  console.log(\`Après \${s} s : vitesse \${v}, position \${x}\`);\n}`,
      suite: `<p>La vitesse grandit régulièrement, et la position de plus en plus vite. Mettez <code>a = 0</code> et <code>v = 10</code> : sans pente, la bille garde sa vitesse.</p>` },
    { type: "exercice", id: "11-pente", langage: "canvas", voir: VOIR, titre: "La descente", simulation: { images: 61 },
      consigne: `<p>Le plateau penche vers la droite, avec une accélération <code>ax</code> de 200. Dans <code>avancer</code>, faites changer la vitesse, puis la position.</p>`,
      depart: programme("  const ax = 200;\n  "),
      indices: ["Il faut deux lignes, celles du cours.", "bille.vx += ax * dt; puis bille.x += bille.vx * dt;"],
      solution: programme("  const ax = 200;\n  bille.vx += ax * dt;\n  bille.x += bille.vx * dt;"),
      verifier: ({ valeurs: v }) => {
        if (Math.abs(v["bille.vx"]) < 1) return "La vitesse bille.vx ne change pas.";
        if (Math.abs(v["bille.vx"] - 205) > 12) return `Après une seconde, la vitesse est de ${Math.round(v["bille.vx"])}. Elle devrait être proche de 200 : avez-vous multiplié par dt ?`;
        if (Math.abs(v["bille.x"] - 60) < 1) return "La vitesse augmente, mais la position ne bouge pas encore.";
        return Math.abs(v["bille.x"] - 165) < 14 ? null : "La position n'avance pas comme prévu : elle doit augmenter de bille.vx * dt.";
      } },
    { type: "exercice", id: "11-pencher", langage: "canvas", voir: VOIR, titre: "Penchez le plateau",
      consigne: `<p>Les flèches vont maintenant choisir la pente. Droite et gauche règlent <code>ax</code>, à <code>PENTE</code> ou <code>-PENTE</code>. Bas et haut règlent <code>ay</code>. Puis la vitesse et la position suivent, en horizontal <strong>et</strong> en vertical.</p>`,
      depart: programme("  const PENTE = 300;\n  let ax = 0;\n  let ay = 0;\n  if (touches.ArrowRight) ax = PENTE;\n  "),
      indices: ["if (touches.ArrowLeft) ax = -PENTE; et la même idée pour ay.", "Il faut ensuite quatre lignes : vx, vy, x et y."],
      solution: programme("  const PENTE = 300;\n  let ax = 0;\n  let ay = 0;\n  if (touches.ArrowRight) ax = PENTE;\n  if (touches.ArrowLeft) ax = -PENTE;\n  if (touches.ArrowDown) ay = PENTE;\n  if (touches.ArrowUp) ay = -PENTE;\n  bille.vx += ax * dt;\n  bille.vy += ay * dt;\n  bille.x += bille.vx * dt;\n  bille.y += bille.vy * dt;"),
      verifier: async ({ code, relancer, tenir }) => {
        for (const [key, axe, sens, nom] of [["ArrowRight", "x", 1, "droite"], ["ArrowLeft", "x", -1, "gauche"], ["ArrowDown", "y", 1, "bas"], ["ArrowUp", "y", -1, "haut"]]) {
          const { images, erreur } = await relancer(code, { images: 60, touches: tenir(key, 5, 35) }); if (erreur) return erreur.message;
          const v = i => images[i].valeurs["bille.v" + axe], p = i => images[i].valeurs["bille." + axe];
          if (Math.sign(Math.round(v(34))) !== sens) return `La flèche « ${nom} » ne donne pas la bonne vitesse à la bille.`;
          if (Math.abs(Math.abs(v(34)) - 150) > 15) return `Avec la flèche « ${nom} », l'accélération n'est pas PENTE * dt.`;
          if (Math.abs(v(59) - v(36)) > 0.01) return "Quand on relâche la touche, la bille doit garder sa vitesse.";
          if (Math.abs((p(59) - p(58)) - v(59) / 60) > 0.05) return "La position doit avancer de la vitesse multipliée par dt.";
        }
        return null;
      } },
    { type: "texte", html: `<h2>Ça glisse !</h2><p>Relâchez les flèches : la bille continue tout droit, pour toujours. C'est normal. Sans rien pour la freiner, un objet garde sa vitesse, comme une sonde dans l'espace. Il manque le frottement, et c'est le prochain chapitre.</p>` },
    { type: "jeu", html: `<p>Voici le cœur de <code>physique.js</code>. Ce sont exactement vos quatre lignes :</p>`,
      extraits: [{ fichier: "physique.js", langage: "js", code: `bille.vx += gx * a * h;\nbille.vy += gy * a * h;\nbille.x += bille.vx * h;\nbille.y += bille.vy * h;` }],
      suite: `<ul><li><code>gx</code> et <code>gy</code> viennent de la tablette : c'est la part de la gravité qui tire vers la droite et vers le bas de l'écran ;</li><li><code>a</code> règle la sensibilité ;</li><li><code>h</code> est un petit <code>dt</code>.</li></ul>
      <p>Un commentaire du jeu explique qu'une vraie bille ne reçoit que 5/7 de la gravité : le reste sert à la faire tourner sur elle-même.</p>` },
    { type: "quiz", questions: [
      { question: "Une bille roule à 100 pixels par seconde, sans pente ni frottement. Une minute plus tard ?", choix: ["Elle s'est arrêtée", "Elle roule toujours à 100", "Elle va plus vite"], bonne: 1, explication: "Sans accélération, la vitesse ne change pas." },
      { question: "Pencher la tablette change directement…", choix: ["La position", "Le rayon", "L'accélération"], bonne: 2, explication: "L'accélération change la vitesse, qui change la position." },
      { question: "vx vaut -50. Que fait la bille ?", choix: ["Elle va vers la gauche", "Elle ralentit", "C'est impossible"], bonne: 0, explication: "Une vitesse négative fait diminuer x." },
    ] },
  ],
};
})();
