(() => {
const M = MINI_JEU;
const trous = M.lirePlan.replace(/      if \(lettre === "O"\)[\s\S]*?niveau\.arrivee = centre;\n/, "      // À vous : les trous, le départ et l'arrivée\n");
const petit = ["#####", "#SO.#", "#..A#", "#####"];

CHAPITRES[15] = {
  objectif: "Dessiner un labyrinthe avec du texte, puis apprendre à l'ordinateur à le lire.",
  etapes: [
    { type: "texte", html: `
      <h2>Un labyrinthe en texte</h2>
      <p>Placer chaque mur avec des nombres serait interminable. On préfère dessiner le plan au clavier, une lettre par case :</p>
      <pre class="exemple">const plan = [
  "######",
  "#S..O#",
  "#.##.#",
  "#...A#",
  "######",
];</pre>
      <ul><li><code>#</code> : un mur ;</li><li><code>S</code> : le départ (<em>start</em>) ;</li><li><code>A</code> : l'arrivée ;</li><li><code>O</code> : un trou ;</li><li><code>.</code> : une case vide.</li></ul>
      <p>Un texte se lit comme un tableau de lettres : <code>"SOL"[0]</code> vaut <code>"S"</code>. Donc <code>plan[1]</code> est la deuxième ligne, et <code>plan[1][4]</code> sa cinquième lettre, ici <code>"O"</code>.</p>
      <p>Attention à l'ordre : d'abord la <strong>ligne</strong>, ensuite la <strong>colonne</strong>. <code>plan[l][c]</code>.</p>` },
    { type: "exercice", id: "15-compter", langage: "js", titre: "Compter les murs",
      consigne: `<p>Affichez le nombre de <code>#</code> dans le plan. Votre code doit marcher avec un plan de n'importe quelle taille.</p>`,
      depart: `const plan = [\n  "#####",\n  "#S.A#",\n  "#####",\n];\nlet murs = 0;\n\n`,
      indices: ["Deux boucles : l va jusqu'à plan.length, c jusqu'à plan[l].length.", "Dans les deux boucles : if (plan[l][c] === \"#\") murs++;", "Affichez murs une seule fois, à la fin."],
      solution: `const plan = [\n  "#####",\n  "#S.A#",\n  "#####",\n];\nlet murs = 0;\n\nfor (let l = 0; l < plan.length; l++) {\n  for (let c = 0; c < plan[l].length; c++) {\n    if (plan[l][c] === "#") murs++;\n  }\n}\nconsole.log(murs);`,
      cas: [[{}, "12"], [{ plan: ["#.#", "...", "..#", "##."] }, "5"], [{ plan: ["S......A"] }, "0"]] },
    { type: "exercice", id: "15-trouver", langage: "js", titre: "Où est le départ ?",
      consigne: `<p>Écrivez <code>trouver(plan, lettre)</code>. Elle renvoie un objet <code>{ c, l }</code> avec la colonne et la ligne de la lettre, ou <code>null</code> si elle n'est pas dans le plan.</p>
        <p><code>{ c, l }</code> est un raccourci pour <code>{ c: c, l: l }</code>.</p>`,
      depart: `const plan = [\n  "#####",\n  "#..S#",\n  "#A..#",\n  "#####",\n];\n\nfunction trouver(plan, lettre) {\n  \n}\n\nconsole.log(trouver(plan, "S"));   // {"c":3,"l":1}`,
      indices: ["Dans les deux boucles, dès qu'on tombe sur la bonne lettre : return { c, l };", "return arrête toute la fonction. Si on arrive après les boucles, c'est qu'on n'a rien trouvé : return null;"],
      solution: `const plan = [\n  "#####",\n  "#..S#",\n  "#A..#",\n  "#####",\n];\n\nfunction trouver(plan, lettre) {\n  for (let l = 0; l < plan.length; l++) {\n    for (let c = 0; c < plan[l].length; c++) {\n      if (plan[l][c] === lettre) return { c, l };\n    }\n  }\n  return null;\n}\n\nconsole.log(trouver(plan, "S"));`,
      attendus: { 'trouver(["#####","#..S#","#A..#","#####"], "S")': { c: 3, l: 1 }, 'trouver(["#####","#..S#","#A..#","#####"], "A")': { c: 1, l: 2 }, 'trouver(["..","..",".Z"], "Z")': { c: 1, l: 2 }, 'trouver(["..",".."], "S")': null } },
    { type: "texte", html: `
      <h2>Du plan aux pixels</h2>
      <p>La physique et le dessin ont besoin de pixels. Avec des cases de <code>TAILLE</code> pixels :</p>
      <ul><li>un <strong>mur</strong> est un rectangle qui part de (<code>c * TAILLE</code>, <code>l * TAILLE</code>) ;</li><li>un <strong>trou</strong>, le départ ou l'arrivée sont au <strong>centre</strong> de leur case : (<code>(c + 0.5) * TAILLE</code>, <code>(l + 0.5) * TAILLE</code>).</li></ul>` },
    { type: "exercice", id: "15-lire", langage: "js", titre: "La fonction lirePlan",
      consigne: `<p>Cette fonction transforme un plan en fiche complète. Les murs sont faits. Ajoutez chaque <code>O</code> au tableau <code>niveau.trous</code>, et rangez le centre de <code>S</code> et de <code>A</code> dans <code>niveau.depart</code> et <code>niveau.arrivee</code>.</p>`,
      depart: `const TAILLE = 40;\n${trous}\nconsole.log(lirePlan(["#SOA#"]));`,
      indices: ["Le centre de la case est déjà calculé dans la constante centre.", "Un tableau se remplit avec push : niveau.trous.push(centre);", "if (lettre === \"S\") niveau.depart = centre;"],
      solution: `const TAILLE = 40;\n${M.lirePlan}\nconsole.log(lirePlan(["#SOA#"]));`,
      attendus: { [`lirePlan(${JSON.stringify(petit)}).murs.length`]: 14, [`lirePlan(${JSON.stringify(petit)}).trous`]: [{ x: 100, y: 60 }], [`lirePlan(${JSON.stringify(petit)}).depart`]: { x: 60, y: 60 },
        [`lirePlan(${JSON.stringify(petit)}).arrivee`]: { x: 140, y: 100 }, 'lirePlan(["SOOA"]).trous.length': 2 } },
    { type: "jeu", html: `<p>La fonction <code>lireNiveau</code> du vrai jeu fait le même travail. Ses unités sont des cases, donc pas de multiplication par <code>TAILLE</code> :</p>`,
      extraits: [{ fichier: "niveaux.js", langage: "js", code: `if (contenu.includes("S")) depart = { x: c + 0.5, y: l + 0.5 };\nif (contenu.includes("A")) arrivee = { x: c + 0.5, y: l + 0.5 };\nif (contenu.includes("O")) pieges.push({ x: c + 0.5, y: l + 0.5 });\nif (contenu.includes("P")) roses.push({ x: c + 0.5, y: l + 0.5 });` }],
      suite: `<p>Il y a une différence : dans le vrai jeu, les murs sont des <strong>traits entre les cases</strong> (<code>+--+</code> et <code>|</code>), pas des cases pleines. Le plan est un peu plus long à écrire, mais les labyrinthes sont plus fins. Vous l'utiliserez au chapitre 20.</p>` },
    { type: "quiz", questions: [
      { question: "Comment lire la case de la ligne 2, colonne 5 ?", choix: ["plan[5][2]", "plan[2][5]", "plan[2, 5]"], bonne: 1, explication: "La ligne d'abord, puis la lettre dans cette ligne." },
      { question: "Des cases de 40 pixels : où est le centre horizontal de la colonne 2 ?", choix: ["80", "120", "100"], bonne: 2, explication: "(2 + 0,5) × 40 = 100." },
      { question: "Quel est le grand avantage d'un plan en texte ?", choix: ["On voit et on modifie le niveau facilement", "Le jeu tourne plus vite", "Le texte est plus joli"], bonne: 0, explication: "Un nouveau niveau se dessine au clavier, sans toucher au reste du code." },
    ] },
  ],
};
})();
