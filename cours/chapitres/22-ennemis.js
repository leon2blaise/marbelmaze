(() => {
const M = MINI_JEU;
const VOISINES = `function voisines(plan, c, l) {
  const libres = [];
  for (const [dc, dl] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
    if (plan[l + dl][c + dc] !== "#") libres.push([c + dc, l + dl]);
  }
  return libres;
}
`;
const PETIT = `const plan = [
  "#######",
  "#.....#",
  "#.###.#",
  "#.#...#",
  "#######",
];
`;
const chemin = corps => PETIT + "\n" + VOISINES + `
function longueur(plan, depart, but) {
  const distances = {};
  distances[depart] = 0;
  const file = [depart];
  while (file.length > 0) {
    const ici = file.shift();
    if (String(ici) === String(but)) return distances[ici];
${corps}  }
  return -1;   // aucun chemin
}

console.log(longueur(plan, [1, 1], [3, 3]));   // 8`;
const DEMO = M.entete + `const TAILLE = 40;
const VITESSE_ARAIGNEE = 1.5;   // cases par seconde
const plan = [
  "##########",
  "#...#....#",
  "#.#.#.##.#",
  "#.#...#..#",
  "#.###.#.##",
  "#...#....#",
  "##########",
];
let bille = [1, 1];
let araignee = [8, 5];
let attente = 0;

` + VOISINES + `
// Distance de chaque case jusqu'au but : la vague part du but.
function vague(but) {
  const distances = {};
  distances[but] = 0;
  const file = [but];
  while (file.length > 0) {
    const ici = file.shift();
    for (const v of voisines(plan, ici[0], ici[1])) {
      if (distances[v] !== undefined) continue;
      distances[v] = distances[ici] + 1;
      file.push(v);
    }
  }
  return distances;
}

addEventListener("keydown", e => {
  let [c, l] = bille;
  if (e.key === "ArrowRight") c++;
  if (e.key === "ArrowLeft") c--;
  if (e.key === "ArrowDown") l++;
  if (e.key === "ArrowUp") l--;
  if (plan[l][c] !== "#") bille = [c, l];
});

let precedent = 0;
function boucle(t) {
  const dt = Math.min((t - precedent) / 1000, 0.05);
  precedent = t;
  const distances = vague(bille);

  attente += dt;
  if (attente > 1 / VITESSE_ARAIGNEE && distances[araignee] > 0) {
    attente = 0;
    // Elle va sur la case voisine la plus proche de la bille.
    for (const v of voisines(plan, araignee[0], araignee[1])) {
      if (distances[v] < distances[araignee]) { araignee = v; break; }
    }
  }

  for (let l = 0; l < plan.length; l++) {
    for (let c = 0; c < plan[l].length; c++) {
      const d = distances[[c, l]];
      ctx.fillStyle = d === undefined ? "royalblue" : \`hsl(150, 50%, \${75 - d * 3}%)\`;
      ctx.fillRect(c * TAILLE, l * TAILLE, TAILLE, TAILLE);
      ctx.fillStyle = "black";
      ctx.font = "13px sans-serif";
      if (d !== undefined) ctx.fillText(d, c * TAILLE + 4, l * TAILLE + 14);
    }
  }
  for (const [position, couleur] of [[bille, "silver"], [araignee, "crimson"]]) {
    ctx.fillStyle = couleur;
    ctx.beginPath();
    ctx.arc((position[0] + 0.5) * TAILLE, (position[1] + 0.5) * TAILLE, 12, 0, 2 * Math.PI);
    ctx.fill();
  }
  requestAnimationFrame(boucle);
}
requestAnimationFrame(boucle);`;

CHAPITRES[22] = {
  objectif: "Comment l'araignée géante trouve-t-elle toujours son chemin jusqu'à vous ? Voici son secret.",
  etapes: [
    { type: "texte", html: `
      <h2>Aller droit dessus ne marche pas</h2>
      <p>Dans un labyrinthe, foncer vers la bille envoie l'araignée dans un mur. Il lui faut le <strong>plus court chemin</strong> par les couloirs.</p>
      <p>Imaginez que vous versez de l'eau sur la case de la bille. L'eau avance d'une case à la fois, dans tous les couloirs en même temps. On écrit sur chaque case le moment où l'eau l'atteint : 1, 2, 3… C'est sa distance.</p>
      <p>Il reste à l'araignée une règle toute simple : <strong>aller sur la case voisine dont le nombre est plus petit</strong>.</p>` },
    { type: "essai", id: "22-essai", langage: "canvas", code: DEMO, suite: `<p>Déplacez la bille grise avec les flèches. Regardez les nombres changer et l'araignée rouge suivre le chemin. Augmentez <code>VITESSE_ARAIGNEE</code> si vous vous sentez courageux.</p>` },
    { type: "texte", html: `<h2>Étape 1 : les cases voisines</h2><p>Depuis une case, on peut aller à droite, à gauche, en bas ou en haut, sauf s'il y a un mur. On note une case <code>[c, l]</code> : un petit tableau avec la colonne et la ligne.</p>` },
    { type: "exercice", id: "22-voisines", langage: "js", titre: "Où peut-on aller ?",
      consigne: `<p>Écrivez <code>voisines(plan, c, l)</code>. Elle renvoie le tableau des cases libres autour, <strong>dans cet ordre</strong> : droite, gauche, bas, haut. Une case est libre si elle n'est pas <code>"#"</code>.</p>`,
      depart: PETIT + `\nfunction voisines(plan, c, l) {\n  const libres = [];\n  if (plan[l][c + 1] !== "#") libres.push([c + 1, l]);   // à droite\n\n  return libres;\n}\n\nconsole.log(voisines(plan, 1, 1));   // [[2,1],[1,2]]`,
      indices: ["À gauche, la case est [c - 1, l], et sa lettre plan[l][c - 1].", "En bas, c'est la ligne l + 1 : plan[l + 1][c]."],
      solution: PETIT + `\nfunction voisines(plan, c, l) {\n  const libres = [];\n  if (plan[l][c + 1] !== "#") libres.push([c + 1, l]);\n  if (plan[l][c - 1] !== "#") libres.push([c - 1, l]);\n  if (plan[l + 1][c] !== "#") libres.push([c, l + 1]);\n  if (plan[l - 1][c] !== "#") libres.push([c, l - 1]);\n  return libres;\n}\n\nconsole.log(voisines(plan, 1, 1));`,
      attendus: { "voisines(plan, 1, 1)": [[2, 1], [1, 2]], "voisines(plan, 5, 3)": [[4, 3], [5, 2]], "voisines(plan, 3, 1)": [[4, 1], [2, 1]], "voisines(['###','#.#','###'], 1, 1)": [] } },
    { type: "texte", html: `
      <h2>Étape 2 : la vague</h2>
      <p>On utilise une <strong>file d'attente</strong>, comme à la boulangerie : premier arrivé, premier servi. <code>push</code> ajoute au bout, <code>shift</code> retire le premier.</p>
      <ol><li>On met la case de départ dans la file, avec la distance 0 ;</li><li>on prend la première case de la file ;</li><li>pour chaque voisine <strong>jamais vue</strong>, on note sa distance (celle d'ici, plus 1) et on l'ajoute à la file ;</li><li>on recommence jusqu'au but, ou jusqu'à ce que la file soit vide.</li></ol>
      <p>Cet algorithme s'appelle le <strong>parcours en largeur</strong>. Les GPS utilisent une version améliorée de la même idée.</p>` },
    { type: "exercice", id: "22-longueur", langage: "js", titre: "La longueur du chemin",
      consigne: `<p>Complétez la boucle avec le point 3 : pour chaque voisine de <code>ici</code> qui n'a pas encore de distance, notez sa distance et ajoutez-la à la file.</p><p><code>distances[v]</code> vaut <code>undefined</code> si la case <code>v</code> n'a jamais été vue.</p>`,
      depart: chemin("    // Les voisines ici\n"),
      indices: ["for (const v of voisines(plan, ici[0], ici[1])) { … }", "Si distances[v] === undefined, la case est nouvelle.", "distances[v] = distances[ici] + 1; puis file.push(v);"],
      solution: chemin(`    for (const v of voisines(plan, ici[0], ici[1])) {\n      if (distances[v] === undefined) {\n        distances[v] = distances[ici] + 1;\n        file.push(v);\n      }\n    }\n`),
      attendus: { "longueur(plan, [1, 1], [3, 3])": 8, "longueur(plan, [1, 1], [1, 1])": 0, "longueur(plan, [1, 3], [1, 1])": 2, 'longueur(["#####","#.#.#","#####"], [1, 1], [3, 1])': -1, 'longueur(["#####","#...#","#...#","#...#","#####"], [1, 1], [3, 3])': 4 } },
    { type: "jeu", html: `<p>Voici <code>cheminVers</code>, dans <code>jeu.js</code>. La vague part du but et s'arrête en atteignant l'araignée :</p>`,
      extraits: [{ fichier: "jeu.js", langage: "js", code: `const dist = { [cle(a)]: 0 }, file = [a];\nwhile (file.length) {\nconst p = file.shift();\nfor (const v of voisines(z, p[0], p[1])) {\ndist[cle(v)] = dist[cle(p)] + 1;\nif (cle(v) === but) return { suivante: p, longueur: dist[but] };\nfile.push(v);` }],
      suite: `<ul><li>Le même calcul sert à fixer le temps objectif des niveaux, et à vérifier dans les tests que l'arrivée est accessible.</li>
      <li>L'araignée du boss a d'autres tours : elle vise la case où vous <strong>allez</strong> entrer, bondit quand elle est proche, et escalade un mur si le raccourci en vaut la peine. Cherchez <code>murAGrimper</code>.</li>
      <li>Les poissons, eux, ne vous cherchent pas : à chaque case, ils tirent une direction au hasard. Cherchez <code>choisirCase</code>.</li></ul>` },
    { type: "quiz", questions: [
      { question: "Dans une file d'attente, quelle case est traitée d'abord ?", choix: ["La plus proche du but", "La première arrivée", "La dernière arrivée"], bonne: 1, explication: "push au bout, shift au début." },
      { question: "Pourquoi ignorer les cases déjà vues ?", choix: ["Sinon la vague tournerait sans fin", "Elles sont dangereuses", "Pour les dessiner autrement"], bonne: 0, explication: "Et leur première distance est forcément la plus courte." },
      { question: "L'araignée est sur une case 5. Où va-t-elle ?", choix: ["Sur une case 6", "Au hasard", "Sur une case voisine 4"], bonne: 2, explication: "Elle se rapproche d'un pas à chaque fois, jusqu'à 0." },
    ] },
  ],
};
})();
