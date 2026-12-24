(() => {
const AVANT = `const canvas = document.getElementById("jeu");
const ctx = canvas.getContext("2d");
const bille = { x: 200, y: 150, rayon: 20 };
`;
const DESSIN = `
function dessiner() {
  ctx.fillStyle = "seagreen";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = "silver";
  ctx.beginPath();
  ctx.arc(bille.x, bille.y, bille.rayon, 0, 2 * Math.PI);
  ctx.fill();
}
`;
const TOUCHES = `const VITESSE = 200;   // pixels par seconde
const touches = {};
addEventListener("keydown", e => { touches[e.key] = true; });
addEventListener("keyup", e => { touches[e.key] = false; });
`;
const BOUCLE = corps => `
let precedent = 0;
function boucle(t) {
  const dt = Math.min((t - precedent) / 1000, 0.05);
  precedent = t;
${corps}
  dessiner();
  requestAnimationFrame(boucle);
}
requestAnimationFrame(boucle);`;
const QUATRE = `  if (touches.ArrowRight) bille.x += VITESSE * dt;
  if (touches.ArrowLeft) bille.x -= VITESSE * dt;
  if (touches.ArrowDown) bille.y += VITESSE * dt;
  if (touches.ArrowUp) bille.y -= VITESSE * dt;`;

CHAPITRES[10] = {
  objectif: "Prenez les commandes : la bille va obéir aux flèches du clavier.",
  etapes: [
    { type: "texte", html: `
      <h2>Écouter le clavier</h2>
      <p>Le navigateur surveille le clavier pour vous. Vous lui donnez une fonction, et il l'appelle à chaque touche enfoncée. On appelle cela un <strong>événement</strong> :</p>
      <pre class="exemple">addEventListener("keydown", e => {
  console.log(e.key);
});</pre>
      <p><code>e</code> est un objet qui décrit l'événement, et <code>e.key</code> est le nom de la touche. Les flèches s'appellent <code>ArrowLeft</code>, <code>ArrowRight</code>, <code>ArrowUp</code> et <code>ArrowDown</code>.</p>
      <p>Vous reconnaissez la fonction fléchée du chapitre 5 : <code>e =&gt; { … }</code> est une fonction sans nom, avec un paramètre <code>e</code>.</p>` },
    { type: "essai", id: "10-essai", langage: "canvas", code: `addEventListener("keydown", e => {\n  console.log(\`Enfoncée : \${e.key}\`);\n});\naddEventListener("keyup", e => {\n  console.log(\`Relâchée : \${e.key}\`);\n});`,
      suite: `<p>Cliquez dans le cadre blanc, puis appuyez sur des touches. <code>keyup</code> est l'événement « touche relâchée ».</p>` },
    { type: "exercice", id: "10-pas", langage: "canvas", voir: ["bille.x", "bille.y"], titre: "Pas à pas",
      consigne: `<p>À chaque appui sur la flèche droite, la bille avance de 10 pixels. Sur la flèche gauche, elle recule de 10. Complétez la fonction, puis redessinez.</p>`,
      depart: AVANT + DESSIN + `\naddEventListener("keydown", e => {\n  \n});\n\ndessiner();`,
      indices: ["if (e.key === \"ArrowRight\") bille.x = bille.x + 10;", "Après avoir déplacé la bille, appelez dessiner(); à l'intérieur de la fonction."],
      solution: AVANT + DESSIN + `\naddEventListener("keydown", e => {\n  if (e.key === "ArrowRight") bille.x = bille.x + 10;\n  if (e.key === "ArrowLeft") bille.x = bille.x - 10;\n  dessiner();\n});\n\ndessiner();`,
      verifier: async ({ code, relancer }) => {
        const appuis = async (...cles) => (await relancer(code, { images: 10, touches: cles.map((key, i) => ({ image: i + 1, type: "keydown", key })) }));
        const d = await appuis("ArrowRight", "ArrowRight"), g = await appuis("ArrowLeft"), a = await appuis("a");
        if (d.erreur) return d.erreur.message;
        if (d.valeurs["bille.x"] !== 220) return `Après deux appuis à droite, x vaut ${d.valeurs["bille.x"]} au lieu de 220.`;
        if (g.valeurs["bille.x"] !== 190) return `Après un appui à gauche, x vaut ${g.valeurs["bille.x"]} au lieu de 190.`;
        if (a.valeurs["bille.x"] !== 200) return "La bille bouge aussi avec les autres touches.";
        return d.images.some((i, k) => k > 0 && i.appels.length) || d.images[0].appels.length > 8 ? null : "La bille bouge, mais le dessin n'est pas refait : appelez dessiner().";
      } },
    { type: "texte", html: `
      <h2>Un mouvement fluide</h2>
      <p>Pas à pas, c'est saccadé, et on ne peut pas aller en diagonale. L'astuce des jeux vidéo : l'événement ne déplace rien, il <strong>note</strong> seulement quelles touches sont enfoncées. C'est la boucle du jeu qui déplace la bille.</p>
      <pre class="exemple">const touches = {};
addEventListener("keydown", e => { touches[e.key] = true; });
addEventListener("keyup", e => { touches[e.key] = false; });</pre>
      <p>Avec des crochets, <code>touches[e.key]</code> choisit la propriété dont le nom est dans <code>e.key</code>. Ensuite, <code>touches.ArrowRight</code> vaut <code>true</code> tant que la flèche droite est tenue.</p>
      <p>Petit raccourci : <code>a += b</code> veut dire <code>a = a + b</code>. De même, <code>a -= b</code> veut dire <code>a = a - b</code>.</p>` },
    { type: "exercice", id: "10-fluide", langage: "canvas", voir: ["bille.x", "bille.y"], titre: "Les quatre directions",
      consigne: `<p>La flèche droite fonctionne. Ajoutez les trois autres, dans la boucle. Pensez au sens de <code>y</code> !</p>`,
      depart: AVANT + TOUCHES + DESSIN + BOUCLE("  if (touches.ArrowRight) bille.x += VITESSE * dt;\n"),
      indices: ["Vers la gauche, x diminue : bille.x -= VITESSE * dt;", "Vers le bas, y augmente. Vers le haut, y diminue."],
      solution: AVANT + TOUCHES + DESSIN + BOUCLE(QUATRE),
      verifier: async ({ code, relancer, tenir }) => {
        for (const [key, axe, sens, nom] of [["ArrowRight", "bille.x", 1, "droite"], ["ArrowLeft", "bille.x", -1, "gauche"], ["ArrowDown", "bille.y", 1, "bas"], ["ArrowUp", "bille.y", -1, "haut"]]) {
          const { valeurs, erreur } = await relancer(code, { images: 40, touches: tenir(key, 5, 35) }); if (erreur) return erreur.message;
          const d = valeurs[axe] - (axe === "bille.x" ? 200 : 150);
          if (Math.abs(d) < 5) return `La flèche « ${nom} » ne déplace pas la bille.`;
          if (Math.sign(d) !== sens) return `La flèche « ${nom} » envoie la bille du mauvais côté.`;
          if (Math.abs(Math.abs(d) - 100) > 12) return `Avec la flèche « ${nom} », la vitesse n'est pas VITESSE * dt.`;
        }
        return null;
      } },
    { type: "exercice", id: "10-bords", langage: "canvas", voir: ["bille.x", "bille.y"], titre: "Rester dans l'écran", simulation: { images: 200 },
      consigne: `<p>Empêchez la bille de sortir. Son <strong>bord</strong> ne doit pas dépasser : à gauche, le centre s'arrête donc en <code>x = bille.rayon</code>.</p>`,
      depart: AVANT + TOUCHES + DESSIN + BOUCLE(QUATRE + "\n\n  // Les quatre limites ici\n"),
      indices: ["À gauche : if (bille.x < bille.rayon) bille.x = bille.rayon;", "À droite, la limite est canvas.width - bille.rayon.", "Même chose en haut et en bas, avec y et canvas.height."],
      solution: AVANT + TOUCHES + DESSIN + BOUCLE(QUATRE + `

  if (bille.x < bille.rayon) bille.x = bille.rayon;
  if (bille.x > canvas.width - bille.rayon) bille.x = canvas.width - bille.rayon;
  if (bille.y < bille.rayon) bille.y = bille.rayon;
  if (bille.y > canvas.height - bille.rayon) bille.y = canvas.height - bille.rayon;
`),
      verifier: async ({ code, relancer, tenir }) => {
        for (const [key, axe, limite, nom] of [["ArrowRight", "bille.x", 380, "droit"], ["ArrowLeft", "bille.x", 20, "gauche"], ["ArrowDown", "bille.y", 280, "du bas"], ["ArrowUp", "bille.y", 20, "du haut"]]) {
          const { valeurs, erreur } = await relancer(code, { images: 200, touches: tenir(key, 5, 199) }); if (erreur) return erreur.message;
          if (Math.abs(valeurs[axe] - limite) > 0.01) return `Contre le bord ${nom}, le centre de la bille est en ${Math.round(valeurs[axe])}. Il devrait être en ${limite}.`;
        }
        return null;
      } },
    { type: "jeu", html: `<p>Dans <code>inclinaison.js</code>, le clavier sert aux essais sur PC. On y retrouve votre astuce des touches notées :</p>`,
      extraits: [{ fichier: "inclinaison.js", langage: "js", code: `const touches = new Set();\naddEventListener("keydown", e => { if (e.key.startsWith("Arrow")) { touches.add(e.key); clavier(); e.preventDefault(); } });\naddEventListener("keyup", e => { touches.delete(e.key); clavier(); });` }],
      suite: `<p>Un <code>Set</code> est un sac sans doublons : on y met une touche, on l'enlève. Et <code>e.preventDefault()</code> dit au navigateur de ne pas faire défiler la page.</p><p>Mais dans Marble Maze, les flèches ne déplacent pas la bille. Elles <strong>penchent le plateau</strong>. C'est le sujet de la partie suivante !</p>` },
    { type: "quiz", questions: [
      { question: "Que contient e.key ?", choix: ["Le nom de la touche", "Le nombre d'appuis", "true ou false"], bonne: 0, explication: "Par exemple « ArrowUp » ou « a »." },
      { question: "Pourquoi noter les touches au lieu de déplacer la bille dans l'événement ?", choix: ["C'est obligatoire en JavaScript", "Pour utiliser moins de mémoire", "Pour un mouvement fluide, et plusieurs touches à la fois"], bonne: 2, explication: "La boucle du jeu lit les touches à chaque image." },
      { question: "La bille a un rayon de 20 et l'écran 400 de large. Quel est le plus grand x autorisé ?", choix: ["400", "380", "360"], bonne: 1, explication: "Le centre doit rester à un rayon du bord : 400 - 20." },
    ] },
  ],
};
})();
