(() => {
// Cases atteignables dans un plan au format du vrai jeu, sans passer par « evite ».
function atteint(n, evite = []) {
  const cle = p => `${Math.floor(p.x)},${Math.floor(p.y)}`, p = n.plan, vus = new Set([cle(n.depart), ...evite.map(cle)]), file = [[Math.floor(n.depart.x), Math.floor(n.depart.y)]];
  while (file.length) {
    const [c, l] = file.shift();
    for (const [cc, ll, mur] of [[c + 1, l, p[2 * l + 1][3 * (c + 1)] === "|"], [c - 1, l, p[2 * l + 1][3 * c] === "|"], [c, l + 1, p[2 * (l + 1)][3 * c + 1] === "-"], [c, l - 1, p[2 * l][3 * c + 1] === "-"]])
      if (!mur && cc >= 0 && ll >= 0 && cc < n.colonnes && ll < n.lignes && !vus.has(`${cc},${ll}`)) { vus.add(`${cc},${ll}`); file.push([cc, ll]); }
  }
  return vus.has(cle(n.arrivee));
}
// Lit le niveau avec la vraie fonction du jeu. Renvoie { n } ou { conseil }.
function controler(niveau) {
  if (!niveau || !Array.isArray(niveau.plan)) return { conseil: "Je ne trouve pas d'objet « niveau » avec un « plan »." };
  const { plan } = niveau, i = plan.findIndex(l => l.length !== plan[0].length);
  if (i >= 0) return { conseil: `La ligne ${i + 1} du plan a ${plan[i].length} caractères, la première en a ${plan[0].length}. Elles doivent toutes avoir la même longueur.` };
  if ((plan[0].length - 1) % 3 || plan.length % 2 === 0) return { conseil: "Le plan est mal formé : chaque ligne est faite de « +-- » ou « |   », et le plan commence et finit par une ligne de murs." };
  let n;
  try { n = lireNiveau(niveau); } catch { return { conseil: "Il manque le départ S ou l'arrivée A, ou bien il y a un trou rose P sans salle bonus." }; }
  if (!n.arrivee) return { conseil: "Il manque l'arrivée A." };
  const bords = plan[0].replace(/[+-]/g, "") + plan.at(-1).replace(/[+-]/g, "") + plan.filter((_, k) => k % 2).map(l => (l[0] + l.at(-1)).replace(/\|/g, "")).join("");
  if (bords) return { conseil: "Le labyrinthe est ouvert sur l'extérieur : fermez tout le tour avec des murs." };
  if (!atteint(n)) return { conseil: "On ne peut pas aller du départ à l'arrivée. Ouvrez un passage." };
  if (!atteint(n, n.pieges)) return { conseil: "Tous les chemins passent par un trou. C'est très difficile : laissez au moins un chemin sans piège." };
  return { n };
}

CHAPITRES[20] = {
  objectif: "Votre propre niveau, jouable sur la tablette. Vous allez utiliser le vrai format du jeu.",
  etapes: [
    { type: "texte", html: `
      <h2>Le format des plans</h2>
      <p>Dans <code>niveaux.js</code>, les murs sont des traits entre les cases. Chaque case occupe 3 caractères de large et 2 lignes de haut :</p>
      <pre class="exemple">"+--+--+--+",
"|S    |  |",
"+  +  +  +",
"|  |    A|",
"+--+--+--+",</pre>
      <ul><li><code>--</code> est un mur horizontal, et deux espaces un passage ;</li><li><code>|</code> est un mur vertical, et un espace un passage ;</li><li><code>+</code> marque les coins : ils ne bougent jamais ;</li><li>une lettre se place dans une des deux colonnes de la case : <code>S</code>, <code>A</code>, ou <code>O</code> pour un trou.</li></ul>
      <p>Toutes les lignes doivent avoir la <strong>même longueur</strong>. C'est l'erreur la plus fréquente.</p>` },
    { type: "exercice", id: "20-passage", langage: "js", voir: ["niveau"], apercu: true, titre: "Ouvrir le passage",
      consigne: `<p>Dans ce labyrinthe, la bille ne peut pas atteindre l'arrivée. Lancez pour voir l'aperçu, puis enlevez un mur, en le remplaçant par des espaces.</p>`,
      depart: `const niveau = {\n  nom: "Petit test",\n  plan: [\n    "+--+--+--+--+",\n    "|S    |     |",\n    "+--+  +  +  +",\n    "|     |  |  |",\n    "+  +--+--+  +",\n    "|        | A|",\n    "+--+--+--+--+",\n  ],\n};`,
      indices: ["Regardez le mur vertical entre la zone de gauche et celle de droite.", "Par exemple, dans « |S    |     | », remplacez le deuxième | par un espace. La ligne garde ses 13 caractères."],
      solution: `const niveau = {\n  nom: "Petit test",\n  plan: [\n    "+--+--+--+--+",\n    "|S          |",\n    "+--+  +  +  +",\n    "|     |  |  |",\n    "+  +--+--+  +",\n    "|        | A|",\n    "+--+--+--+--+",\n  ],\n};`,
      verifier: ({ valeurs: { niveau } }) => controler(niveau).conseil || null },
    { type: "exercice", id: "20-creation", langage: "js", voir: ["niveau"], apercu: true, titre: "Votre niveau",
      consigne: `<p>Iz, à vous de créer ! Dessinez un niveau d'au moins <strong>8 colonnes et 6 lignes</strong>, avec un nom, un départ, une arrivée et au moins <strong>3 trous</strong>. Il doit rester un chemin sans piège.</p>
        <p>Partez de cette grille vide et ajoutez des murs. Lancez souvent pour voir le résultat.</p>`,
      depart: `const niveau = {\n  nom: "À vous de choisir",\n  plan: [\n${["+--+--+--+--+--+--+--+--+", ...Array.from({ length: 6 }, (_, l) => ["|" + (l ? "                       " : "S                      ") + "|", l < 5 ? "+  +  +  +  +  +  +  +  +" : "+--+--+--+--+--+--+--+--+"]).flat()].map(l => `    "${l}",`).join("\n")}\n  ],\n};`,
      indices: ["Commencez par tracer le bon chemin de S à A, puis fermez le reste avec des murs.", "Ajoutez ensuite des impasses, et placez les trous près du bon chemin pour mettre la pression.", "Pour un mur horizontal, remplacez les deux espaces entre deux + par --. Pour un mur vertical, remplacez un espace, à la place d'un |."],
      solution: `const niveau = {\n  nom: "Le serpent",\n  plan: [\n    "+--+--+--+--+--+--+--+--+",\n    "|S          |           |",\n    "+--+--+--+  +  +--+--+  +",\n    "|        |  |  |     |  |",\n    "+  +--+  +  +  +  +  +  +",\n    "|     |  |     |  |     |",\n    "+--+  +  +--+--+  +--+--+",\n    "|     |           | O   |",\n    "+  +--+--+--+--+--+--+  +",\n    "|           |           |",\n    "+  +--+--+  +  +--+--+  +",\n    "|    O   |     | O     A|",\n    "+--+--+--+--+--+--+--+--+",\n  ],\n};`,
      verifier: ({ valeurs: { niveau } }) => {
        const { n, conseil } = controler(niveau); if (conseil) return conseil;
        if (n.colonnes < 8 || n.lignes < 6) return `Votre niveau mesure ${n.colonnes} × ${n.lignes} cases. Il en faut au moins 8 × 6.`;
        if (!niveau.nom || niveau.nom === "À vous de choisir") return "Le labyrinthe marche ! Il lui manque un nom à vous.";
        if (n.pieges.length < 3) return `Il y a ${n.pieges.length} trou${n.pieges.length > 1 ? "s" : ""}, il en faut au moins 3.`;
        return n.murs.length < 8 ? "Ajoutez encore des murs : pour l'instant, c'est presque une grande salle vide." : null;
      } },
    { type: "texte", html: `
      <div class="mission"><h3>Mission : votre niveau dans le vrai jeu</h3>
      <ol><li>Ouvrez <code>niveaux.js</code> et trouvez la fin du tableau <code>NIVEAUX</code> : c'est la ligne <code>];</code> juste avant le commentaire « Le menu range les niveaux dans des dossiers » ;</li>
      <li>avant cette ligne, collez votre niveau, <strong>de l'accolade ouvrante à l'accolade fermante</strong>, sans <code>const niveau =</code>, et terminez par une virgule : <code>},</code></li>
      <li>juste en dessous, dans <code>PARTIES</code>, ajoutez son numéro à la troisième partie : <code>niveaux: [8, 9]</code> devient <code>niveaux: [8, 9, 10]</code> ;</li>
      <li>enregistrez, puis <a href="../index.html#niveau10" target="_blank">jouez à votre niveau</a> avec les flèches ;</li>
      <li>dans un terminal, lancez <code>./tests/lancer.sh</code> : le jeu vérifie votre niveau ;</li>
      <li>si tout est bon, lancez <code>./deploy.sh</code> et jouez-y sur la tablette !</li></ol>
      <p>Dans le menu, votre niveau reste verrouillé tant que « Le grand circuit » n'est pas terminé. Le lien ci-dessus y va directement.</p></div>
      <h3>Pour aller plus loin</h3>
      <p>Ajoutez <code>theme: "volcan"</code>, <code>"ocean"</code>, <code>"usine"</code>, <code>"cubes"</code> ou <code>"circuit"</code> après le nom, et le décor change. Toutes les lettres possibles sont expliquées en haut de <code>niveaux.js</code> : poissons, flammes, trous qui s'ouvrent…</p>` },
    { type: "jeu", html: `<p>Comment <code>lireNiveau</code> trouve la taille du labyrinthe :</p>`,
      extraits: [{ fichier: "niveaux.js", langage: "js", code: `const colonnes = (plan[0].length - 1) / 3, lignes = (plan.length - 1) / 2;\nif (!Number.isInteger(colonnes) || !Number.isInteger(lignes))` }],
      suite: `<p>Une ligne contient 3 caractères par case, plus 1 pour le dernier mur. Si le calcul ne tombe pas sur un nombre entier, le plan est mal formé, et le jeu le dit avec <code>throw new Error(…)</code>, qui déclenche une erreur exprès.</p>` },
    { type: "quiz", questions: [
      { question: "Un labyrinthe de 5 colonnes : combien de caractères par ligne ?", choix: ["15", "16", "5"], bonne: 1, explication: "5 × 3 + 1 = 16." },
      { question: "Pourquoi garder un chemin sans piège ?", choix: ["Sinon le jeu plante", "Pour gagner plus de points", "Pour que le niveau reste faisable et agréable"], bonne: 2, explication: "Créer un niveau, c'est aussi penser au plaisir du joueur." },
      { question: "Que se passe-t-il si une ligne du plan est trop courte ?", choix: ["Les murs se décalent, et le test signale l'erreur", "Le jeu ajoute des espaces", "La ligne est ignorée"], bonne: 0, explication: "C'est pour cela que tests/test.js compare toutes les longueurs." },
    ] },
  ],
};
})();
