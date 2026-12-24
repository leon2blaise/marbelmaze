CHAPITRES[4] = {
  objectif: "Répéter sans recopier : une boucle peut dessiner cent murs avec trois lignes de code.",
  etapes: [
    { type: "texte", html: `
      <h2>La boucle for</h2>
      <p>Iz, vous souvenez-vous du compte à rebours du chapitre 1 ? Pour partir de 100, il aurait fallu cent lignes. Une <strong>boucle</strong> répète un bloc à votre place :</p>
      <pre class="exemple">for (let i = 0; i < 4; i++) {
  console.log(i);
}</pre>
      <p>Entre les parenthèses, il y a trois morceaux séparés par des points-virgules :</p>
      <ol><li><code>let i = 0</code> : le départ du compteur ;</li>
      <li><code>i &lt; 4</code> : la question posée avant chaque tour. Oui, on fait un tour. Non, on sort ;</li>
      <li><code>i++</code> : ce qu'on fait à la fin de chaque tour, ici ajouter 1.</li></ol>
      <div class="arduino"><h3>Vous connaissez Arduino ?</h3><p>C'est la même boucle, avec <code>let i</code> au lieu de <code>int i</code>.</p></div>` },
    { type: "essai", id: "4-essai-for", langage: "js", code:
`for (let i = 0; i < 4; i++) {
  console.log(\`Tour numéro \${i}\`);
}
console.log("Fini");`, suite: `<p>Le premier tour porte le numéro 0 et le dernier le numéro 3. Cela fait bien 4 tours. Les programmeurs comptent presque toujours à partir de 0.</p>` },
    { type: "exercice", id: "4-rebours", langage: "js", titre: "Le compte à rebours, en mieux",
      consigne: `<p>Affichez tous les nombres de <code>depart</code> jusqu'à <code>1</code>, puis <code>Partez !</code></p><p>Pour reculer, le compteur part de <code>depart</code> et on lui enlève 1 à chaque tour avec <code>i--</code>.</p>`,
      depart: `const depart = 5;\n\n`,
      indices: ["Le compteur commence à depart, et on continue tant que i est supérieur ou égal à 1.", "for (let i = depart; i >= 1; i--) { … }", "« Partez ! » s'affiche une seule fois : après la boucle, donc après l'accolade fermante."],
      solution: `const depart = 5;\n\nfor (let i = depart; i >= 1; i--) {\n  console.log(i);\n}\nconsole.log("Partez !");`,
      cas: [[{}, "5\n4\n3\n2\n1\nPartez !"], [{ depart: 3 }, "3\n2\n1\nPartez !"], [{ depart: 10 }, "10\n9\n8\n7\n6\n5\n4\n3\n2\n1\nPartez !"]] },
    { type: "texte", html: `
      <h2>Construire petit à petit</h2>
      <p>Une boucle peut aussi fabriquer un résultat morceau par morceau. On prépare une variable avant la boucle, et on y ajoute quelque chose à chaque tour :</p>
      <pre class="exemple">let total = 0;
for (let i = 1; i <= 3; i++) {
  total = total + i;
}
console.log(total);   // 1 + 2 + 3 = 6</pre>
      <p>Avec des textes, <code>+</code> colle les morceaux bout à bout : <code>"ab" + "cd"</code> donne <code>"abcd"</code>.</p>` },
    { type: "exercice", id: "4-mur", langage: "js", titre: "Le mur du haut",
      consigne: `<p>Dans Marble Maze, les labyrinthes sont dessinés avec du texte. Le mur du haut d'un labyrinthe de 3 cases s'écrit <code>+--+--+--+</code>.</p>
        <p>Fabriquez ce mur pour n'importe quel nombre de <code>colonnes</code>, puis affichez-le en une fois.</p>`,
      depart: `const colonnes = 3;\nlet mur = "+";\n\n`,
      indices: ["Le mur commence par un +. Chaque case ajoute toujours le même morceau : lequel ?", "À chaque tour : mur = mur + \"--+\";", "Le console.log vient après la boucle, pour n'afficher que le résultat final."],
      solution: `const colonnes = 3;\nlet mur = "+";\n\nfor (let c = 0; c < colonnes; c++) {\n  mur = mur + "--+";\n}\nconsole.log(mur);`,
      cas: [[{}, "+--+--+--+"], [{ colonnes: 1 }, "+--+"], [{ colonnes: 6 }, "+--+--+--+--+--+--+"]] },
    { type: "texte", html: `
      <h2>Une boucle dans une boucle</h2>
      <p>Un labyrinthe est une grille : des lignes, et dans chaque ligne des colonnes. Pour visiter toutes les cases, on met une boucle dans une autre. À chaque tour de la grande, la petite fait <strong>tous</strong> ses tours.</p>
      <h2>La boucle while</h2>
      <p><code>while</code> (« tant que ») sert quand on ne sait pas d'avance combien de tours il faudra :</p>
      <pre class="exemple">let vitesse = 100;
while (vitesse > 10) {
  vitesse = vitesse / 2;   // on freine jusqu'à être assez lent
}</pre>
      <p>Attention : si la condition reste toujours vraie, la boucle ne s'arrête jamais. Ici, vous pouvez essayer sans crainte, je coupe le programme au bout de 2 secondes.</p>` },
    { type: "exercice", id: "4-grille", langage: "js", titre: "Visiter toutes les cases",
      consigne: `<p>Affichez les coordonnées de chaque case, ligne par ligne, sous la forme <code>colonne,ligne</code>. Pour 3 colonnes et 2 lignes :</p><p><code>0,0</code> <code>1,0</code> <code>2,0</code> puis <code>0,1</code> <code>1,1</code> <code>2,1</code>, une par ligne affichée.</p>`,
      depart: `const colonnes = 3;\nconst lignes = 2;\n\n`,
      indices: ["La grande boucle parcourt les lignes (l), la petite les colonnes (c).", "À l'intérieur des deux : console.log(`${c},${l}`);"],
      solution: "const colonnes = 3;\nconst lignes = 2;\n\nfor (let l = 0; l < lignes; l++) {\n  for (let c = 0; c < colonnes; c++) {\n    console.log(`${c},${l}`);\n  }\n}",
      cas: [[{}, "0,0\n1,0\n2,0\n0,1\n1,1\n2,1"], [{ colonnes: 1, lignes: 3 }, "0,0\n0,1\n0,2"]] },
    { type: "jeu", html: `<p>Voici comment <code>niveaux.js</code> parcourt un labyrinthe. Ce sont vos deux boucles, avec les mêmes noms :</p>`,
      extraits: [{ fichier: "niveaux.js", langage: "js", code: `for (let l = 0; l < lignes; l++) {\nfor (let c = 0; c < colonnes; c++) {` }, { fichier: "physique.js", langage: "js", code: `for (let i = 0; i < n; i++) {` }],
      suite: `<p>La dernière ligne vient de la physique. Quand la bille va vite, le jeu découpe son déplacement en <code>n</code> petits pas, pour qu'elle ne saute jamais par-dessus un mur.</p>` },
    { type: "quiz", questions: [
      { question: "for (let i = 0; i < 5; i++) : combien de tours ?", choix: ["4", "5", "6"], bonne: 1, explication: "i prend les valeurs 0, 1, 2, 3 et 4 : cinq tours." },
      { question: "Que se passe-t-il si la condition d'un while est toujours vraie ?", choix: ["La boucle ne s'arrête jamais", "L'ordinateur s'arrête après 100 tours", "Rien, elle est ignorée"], bonne: 0, explication: "C'est une boucle infinie. Il faut toujours que quelque chose change dans la boucle." },
      { question: "Une grille de 4 colonnes et 3 lignes : combien de fois passe-t-on dans la boucle intérieure ?", choix: ["3", "7", "12"], bonne: 2, explication: "4 cases pour chacune des 3 lignes : 4 × 3 = 12." },
    ] },
  ],
};
