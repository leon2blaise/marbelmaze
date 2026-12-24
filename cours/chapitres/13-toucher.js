(() => {
const M = MINI_JEU;
const touche = `function touche(bille, mur) {
  const px = Math.max(mur.x, Math.min(bille.x, mur.x + mur.l));
  const py = Math.max(mur.y, Math.min(bille.y, mur.y + mur.h));
  return Math.hypot(bille.x - px, bille.y - py) < bille.rayon;
}
`;
const programme = couleur => M.entete + `const mur = { x: 180, y: 80, l: 60, h: 140 };
const bille = { x: 60, y: 150, rayon: 15 };
const VITESSE = 150;
` + M.touches + "\n" + touche + M.cercle + `
let precedent = 0;
function boucle(t) {
  const dt = Math.min((t - precedent) / 1000, 0.05);
  precedent = t;
  if (touches.ArrowRight) bille.x += VITESSE * dt;
  if (touches.ArrowLeft) bille.x -= VITESSE * dt;
  if (touches.ArrowDown) bille.y += VITESSE * dt;
  if (touches.ArrowUp) bille.y -= VITESSE * dt;

  ctx.fillStyle = "seagreen";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
${couleur}  ctx.fillRect(mur.x, mur.y, mur.l, mur.h);
  cercle(bille.x, bille.y, bille.rayon, "silver");
  requestAnimationFrame(boucle);
}
requestAnimationFrame(boucle);`;

CHAPITRES[13] = {
  objectif: "Comment l'ordinateur sait-il qu'une bille ronde touche un mur rectangulaire ? Une astuce, et trois lignes.",
  etapes: [
    { type: "texte", html: `
      <h2>L'astuce du point le plus proche</h2>
      <p>Un mur est un rectangle : un coin (<code>x</code>, <code>y</code>), une largeur <code>l</code> et une hauteur <code>h</code>. La bille est un cercle.</p>
      <p>On cherche le point du mur <strong>le plus proche du centre de la bille</strong>. Si ce point est à une distance plus petite que le rayon, la bille touche le mur. Sinon, elle ne le touche pas.</p>
      <h2>Trouver ce point</h2>
      <p>Prenons seulement l'horizontale. Le mur va de 180 à 240 :</p>
      <ul><li>bille à gauche, en x = 100 : le point le plus proche est le bord gauche, 180 ;</li><li>bille à droite, en x = 300 : c'est le bord droit, 240 ;</li><li>bille en face, en x = 200 : c'est 200, juste devant elle.</li></ul>
      <p>On garde donc le <code>x</code> de la bille, mais <strong>coincé</strong> entre 180 et 240.</p>` },
    { type: "exercice", id: "13-borner", langage: "js", titre: "Coincer un nombre",
      consigne: `<p>Écrivez <code>borner(valeur, min, max)</code>. Elle renvoie <code>valeur</code>, mais jamais moins que <code>min</code> ni plus que <code>max</code>.</p>`,
      depart: `function borner(valeur, min, max) {\n  \n}\n\nconsole.log(borner(100, 180, 240));   // 180\nconsole.log(borner(200, 180, 240));   // 200\nconsole.log(borner(300, 180, 240));   // 240`,
      indices: ["Deux conditions suffisent. Si la valeur est trop petite, on renvoie min.", "En une ligne : return Math.max(min, Math.min(valeur, max));"],
      solution: `function borner(valeur, min, max) {\n  return Math.max(min, Math.min(valeur, max));\n}\n\nconsole.log(borner(100, 180, 240));\nconsole.log(borner(200, 180, 240));\nconsole.log(borner(300, 180, 240));`,
      attendus: { "borner(100, 180, 240)": 180, "borner(200, 180, 240)": 200, "borner(300, 180, 240)": 240, "borner(-5, 0, 10)": 0 } },
    { type: "exercice", id: "13-touche", langage: "js", titre: "Touché ou pas ?",
      consigne: `<p>Écrivez <code>touche(bille, mur)</code>, qui renvoie <code>true</code> ou <code>false</code>. Trouvez d'abord le point le plus proche (<code>px</code>, <code>py</code>), puis comparez sa distance au rayon.</p>
        <p>Rappel : le mur va de <code>mur.x</code> à <code>mur.x + mur.l</code>, et de <code>mur.y</code> à <code>mur.y + mur.h</code>.</p>`,
      depart: `function borner(valeur, min, max) {\n  return Math.max(min, Math.min(valeur, max));\n}\n\nfunction touche(bille, mur) {\n  const px = \n  const py = \n  \n}\n\nconst mur = { x: 180, y: 80, l: 60, h: 140 };\nconsole.log(touche({ x: 170, y: 150, rayon: 15 }, mur));   // true\nconsole.log(touche({ x: 100, y: 150, rayon: 15 }, mur));   // false`,
      indices: ["const px = borner(bille.x, mur.x, mur.x + mur.l);", "La même chose pour py, avec y et h.", "return Math.hypot(bille.x - px, bille.y - py) < bille.rayon;"],
      solution: `function borner(valeur, min, max) {\n  return Math.max(min, Math.min(valeur, max));\n}\n\nfunction touche(bille, mur) {\n  const px = borner(bille.x, mur.x, mur.x + mur.l);\n  const py = borner(bille.y, mur.y, mur.y + mur.h);\n  return Math.hypot(bille.x - px, bille.y - py) < bille.rayon;\n}\n\nconst mur = { x: 180, y: 80, l: 60, h: 140 };\nconsole.log(touche({ x: 170, y: 150, rayon: 15 }, mur));\nconsole.log(touche({ x: 100, y: 150, rayon: 15 }, mur));`,
      attendus: { "touche({x:170,y:150,rayon:15}, {x:180,y:80,l:60,h:140})": true, "touche({x:100,y:150,rayon:15}, {x:180,y:80,l:60,h:140})": false, "touche({x:200,y:230,rayon:15}, {x:180,y:80,l:60,h:140})": true,
        "touche({x:200,y:240,rayon:15}, {x:180,y:80,l:60,h:140})": false, "touche({x:168,y:68,rayon:15}, {x:180,y:80,l:60,h:140})": false, "touche({x:172,y:72,rayon:15}, {x:180,y:80,l:60,h:140})": true } },
    { type: "exercice", id: "13-alarme", langage: "canvas", voir: ["bille.x"], titre: "Le mur s'allume",
      consigne: `<p>Dirigez la bille avec les flèches. Le mur doit être <code>"royalblue"</code> d'habitude, et devenir <code>"crimson"</code> tant que la bille le touche.</p>`,
      depart: programme(`  ctx.fillStyle = "royalblue";\n`),
      indices: ["La fonction touche est déjà écrite : utilisez-la dans une condition.", "if (touche(bille, mur)) ctx.fillStyle = \"crimson\"; à placer après la ligne qui met « royalblue »."],
      solution: programme(`  ctx.fillStyle = "royalblue";\n  if (touche(bille, mur)) ctx.fillStyle = "crimson";\n`),
      verifier: async ({ code, relancer, tenir, couleurEn }) => {
        const { images, erreur } = await relancer(code, { images: 130, touches: tenir("ArrowRight", 2, 129) }); if (erreur) return erreur.message;
        for (const i of images.slice(1)) {
          const x = i.valeurs["bille.x"], vu = couleurEn(i, 210, 90);
          if (Math.abs(x - 165) < 3 || Math.abs(x - 255) < 3) continue;
          const contact = x > 165 && x < 255;
          if (!contact && vu !== "royalblue") return "Le mur doit rester « royalblue » tant que la bille est loin.";
          if (contact && vu !== "crimson") return "La bille touche le mur, mais il n'est pas « crimson ».";
        }
        return null;
      } },
    { type: "jeu", html: `<p>Au début de la fonction <code>collision</code> de <code>physique.js</code>, le point le plus proche s'appelle aussi <code>(px, py)</code> :</p>`,
      extraits: [{ fichier: "physique.js", langage: "js", code: `const px = Math.max(m.x, Math.min(b.x, m.x + m.l));\nconst py = Math.max(m.y, Math.min(b.y, m.y + m.h));\nlet dx = b.x - px, dy = b.y - py;\nlet d = Math.hypot(dx, dy);\nif (d >= b.rayon) return 0;` }],
      suite: `<p>Le jeu utilise aussi cette formule pour les murs électriques et les flammes de l'usine d'acide, dans la fonction <code>auContact</code>.</p>` },
    { type: "quiz", questions: [
      { question: "Combien vaut Math.max(10, Math.min(50, 30)) ?", choix: ["10", "50", "30"], bonne: 2, explication: "Math.min(50, 30) donne 30, puis Math.max(10, 30) donne 30." },
      { question: "La bille touche le mur quand la distance au point le plus proche est…", choix: ["plus petite que le rayon", "égale à 0", "plus grande que le rayon"], bonne: 0, explication: "Le bord de la bille est à un rayon de son centre." },
      { question: "Un mur a x = 50 et l = 20. Où est son bord droit ?", choix: ["20", "70", "50"], bonne: 1, explication: "x + l = 70." },
    ] },
  ],
};
})();
