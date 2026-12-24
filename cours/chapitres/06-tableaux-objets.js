CHAPITRES[6] = {
  objectif: "Ranger ses données : une liste de trous dans un tableau, une bille complète dans un objet.",
  etapes: [
    { type: "texte", html: `
      <h2>Les tableaux : une liste numérotée</h2>
      <p>Marble Maze a des dizaines de murs. Pas question de créer <code>mur1</code>, <code>mur2</code>, <code>mur3</code>… On les met dans un <strong>tableau</strong>, entre crochets :</p>
      <pre class="exemple">const temps = [32, 18, 25];
console.log(temps[0]);       // 32 : le premier porte le numéro 0
console.log(temps.length);   // 3 : le nombre d'éléments
temps.push(40);              // ajoute 40 à la fin</pre>
      <p>Pour tout parcourir, la boucle <code>for…of</code> est la plus simple. Elle donne chaque élément, l'un après l'autre :</p>
      <pre class="exemple">for (const t of temps) {
  console.log(t);
}</pre>
      <div class="arduino"><h3>Vous connaissez Arduino ?</h3><p>Même numérotation à partir de 0. Mais ici, le tableau peut grandir, et il connaît sa taille.</p></div>` },
    { type: "essai", id: "6-essai-tableau", langage: "js", code:
`const niveaux = ["Les pièges", "Le volcan", "L'océan"];
niveaux.push("Les quatre billes");

for (const nom of niveaux) {
  console.log(nom);
}
console.log(\`\${niveaux.length} niveaux, le premier est \${niveaux[0]}\`);`, suite: `<p>Essayez d'afficher <code>niveaux[10]</code>. Cette case n'existe pas : vous obtenez <code>undefined</code>.</p>` },
    { type: "exercice", id: "6-record", langage: "js", titre: "Trouver le record",
      consigne: `<p>Affichez le plus petit temps du tableau, uniquement avec une boucle et une condition.</p><p>La méthode : on suppose que le premier est le meilleur, puis on compare avec tous les autres.</p>`,
      depart: `const temps = [32, 18, 25];\nlet record = temps[0];\n\n`,
      indices: ["Dans la boucle, posez la question : ce temps est-il plus petit que record ?", "Si oui, il devient le nouveau record : record = t;", "Le console.log vient après la boucle."],
      solution: `const temps = [32, 18, 25];\nlet record = temps[0];\n\nfor (const t of temps) {\n  if (t < record) record = t;\n}\nconsole.log(record);`,
      cas: [[{}, "18"], [{ temps: [12, 50, 31] }, "12"], [{ temps: [9, 8, 7, 3] }, "3"], [{ temps: [44] }, "44"]] },
    { type: "texte", html: `
      <h2>Les objets : une fiche</h2>
      <p>Une bille a une position, un rayon, une vitesse. Toutes ces informations vont ensemble : on les range dans un <strong>objet</strong>, entre accolades. Chaque information a un nom, qu'on appelle une <strong>propriété</strong>.</p>
      <pre class="exemple">const bille = { x: 2, y: 3, rayon: 0.17 };
console.log(bille.x);     // on lit avec un point
bille.x = bille.x + 1;    // on modifie de la même façon</pre>
      <p>L'objet est créé avec <code>const</code>, et pourtant on change son contenu. C'est permis : la fiche reste la même, on réécrit seulement une de ses lignes.</p>` },
    { type: "exercice", id: "6-bille", langage: "js", voir: ["bille"], titre: "La fiche de la bille",
      consigne: `<ol><li>Créez un objet <code>bille</code> avec <code>x</code> à 2, <code>y</code> à 5 et <code>vitesse</code> à 3 ;</li><li>faites-la avancer : ajoutez sa vitesse à son <code>x</code> ;</li><li>affichez son <code>x</code>.</li></ol>`,
      depart: `// Votre bille ici\n`,
      indices: ["const bille = { x: 2, y: 5, vitesse: 3 };", "bille.x = bille.x + bille.vitesse;"],
      solution: `const bille = { x: 2, y: 5, vitesse: 3 };\nbille.x = bille.x + bille.vitesse;\nconsole.log(bille.x);`,
      verifier: ({ valeurs: { bille }, sortie }) => {
        if (!bille || typeof bille !== "object") return "Je ne trouve pas d'objet nommé « bille ».";
        for (const p of ["x", "y", "vitesse"]) if (typeof bille[p] !== "number") return `Il manque la propriété « ${p} », avec un nombre.`;
        if (bille.y !== 5 || bille.vitesse !== 3) return "y doit valoir 5 et vitesse 3.";
        if (bille.x === 2) return "La bille n'a pas encore avancé.";
        if (bille.x !== 5) return `x vaut ${bille.x} à la fin, il devrait valoir 5.`;
        return sortie.includes("5") ? null : "Il reste à afficher bille.x.";
      } },
    { type: "texte", html: `
      <h2>Un tableau d'objets</h2>
      <p>Voici la combinaison la plus utile : une liste de fiches. Tous les trous d'un niveau tiennent dans une seule variable :</p>
      <pre class="exemple">const trous = [{ x: 1, y: 1 }, { x: 5, y: 2 }];
for (const trou of trous) {
  console.log(\`Un trou en \${trou.x}, \${trou.y}\`);
}</pre>` },
    { type: "exercice", id: "6-trous", langage: "js", titre: "La bille est-elle dans un trou ?",
      consigne: `<p>Affichez <code>Tombée</code> si la bille est sur la même case (même x <strong>et</strong> même y) qu'un des trous. Sinon, affichez <code>Ouf</code>.</p><p>Attention : une seule ligne doit s'afficher, même avec beaucoup de trous.</p>`,
      depart: `const bille = { x: 5, y: 2 };\nconst trous = [{ x: 1, y: 1 }, { x: 5, y: 2 }, { x: 7, y: 3 }];\nlet tombee = false;\n\n`,
      indices: ["La boucle ne doit rien afficher. Elle met seulement tombee à true quand elle trouve un trou sur la case de la bille.", "if (trou.x === bille.x && trou.y === bille.y) tombee = true;", "Après la boucle : if (tombee) … else …"],
      solution: `const bille = { x: 5, y: 2 };\nconst trous = [{ x: 1, y: 1 }, { x: 5, y: 2 }, { x: 7, y: 3 }];\nlet tombee = false;\n\nfor (const trou of trous) {\n  if (trou.x === bille.x && trou.y === bille.y) tombee = true;\n}\nif (tombee) {\n  console.log("Tombée");\n} else {\n  console.log("Ouf");\n}`,
      cas: [[{}, "Tombée"], [{ bille: { x: 5, y: 3 } }, "Ouf"], [{ trous: [] }, "Ouf"], [{ bille: { x: 1, y: 1 } }, "Tombée"], [{ bille: { x: 1, y: 2 } }, "Ouf"]] },
    { type: "jeu", html: `<p>La vraie bille est créée par cette ligne de <code>physique.js</code>, et les dossiers du menu par celle de <code>niveaux.js</code> :</p>`,
      extraits: [{ fichier: "physique.js", langage: "js", code: `return { x: depart.x, y: depart.y, vx: 0, vy: 0, rayon: REGLAGES.rayon };` }, { fichier: "niveaux.js", langage: "js", code: `{ nom: "Première partie", niveaux: [1, 2, 3, 4, 5] },` }],
      suite: `<p><code>vx</code> et <code>vy</code> sont les vitesses vers la droite et vers le bas. La deuxième ligne montre un tableau rangé dans un objet : tout s'emboîte.</p><p>Vous avez terminé les bases, Iz. À partir du prochain chapitre, on dessine !</p>` },
    { type: "quiz", questions: [
      { question: "const t = [10, 20, 30]; Que vaut t[1] ?", choix: ["10", "20", "30"], bonne: 1, explication: "La numérotation commence à 0, donc t[1] est le deuxième." },
      { question: "Comment lire la position x de l'objet bille ?", choix: ["bille.x", "x.bille", "bille(x)"], bonne: 0, explication: "Le nom de l'objet, un point, le nom de la propriété." },
      { question: "Pour retenir la position de 12 trous, le mieux est…", choix: ["24 variables", "Un seul grand texte", "Un tableau de 12 objets"], bonne: 2, explication: "Une boucle for…of suffit ensuite pour tous les traiter." },
    ] },
  ],
};
