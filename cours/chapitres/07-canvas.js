CHAPITRES[7] = {
  objectif: "Le canvas est la feuille de dessin du jeu. Vous allez y peindre le sol et les premiers murs.",
  etapes: [
    { type: "texte", html: `
      <h2>Une feuille et un crayon</h2>
      <p>Dans le chapitre 1, vous avez vu la balise <code>&lt;canvas id="jeu"&gt;</code>. C'est une feuille blanche. Pour dessiner dessus, il faut d'abord la retrouver, puis demander son crayon, appelé <strong>contexte</strong> :</p>
      <pre class="exemple">const canvas = document.getElementById("jeu");
const ctx = canvas.getContext("2d");</pre>
      <p>Ces deux lignes commencent tous les programmes à partir d'ici. Je les écrirai pour vous.</p>
      <h2>Les coordonnées</h2>
      <p>Chaque point a deux nombres : <code>x</code> vers la droite, <code>y</code> <strong>vers le bas</strong>. Le point (0, 0) est en haut à gauche. C'est l'inverse des graphiques de maths, où y monte !</p>
      <p>Notre feuille mesure 400 pixels de large et 300 de haut.</p>
      <pre class="exemple">ctx.fillStyle = "tomato";          // la couleur du crayon
ctx.fillRect(50, 20, 100, 60);     // x, y, largeur, hauteur</pre>` },
    { type: "essai", id: "7-essai", langage: "canvas", code:
`const canvas = document.getElementById("jeu");
const ctx = canvas.getContext("2d");

ctx.fillStyle = "tomato";
ctx.fillRect(50, 20, 100, 60);

ctx.fillStyle = "gold";
ctx.fillRect(100, 50, 100, 60);`, suite: `<p>Le jaune passe devant : ce qui est dessiné en dernier recouvre le reste, comme de la peinture. Échangez les deux blocs pour voir.</p>` },
    { type: "exercice", id: "7-sol", langage: "canvas", titre: "Le sol et un mur",
      consigne: `<ol><li>Peignez toute la feuille en <code>"seagreen"</code>, avec <code>canvas.width</code> et <code>canvas.height</code> comme dimensions ;</li>
        <li>ajoutez un mur <code>"royalblue"</code> en x = 100, y = 50, large de 200 et haut de 20.</li></ol>`,
      depart: `const canvas = document.getElementById("jeu");\nconst ctx = canvas.getContext("2d");\n\n`,
      indices: ["Le sol part du coin en haut à gauche : x = 0, y = 0.", "ctx.fillRect(0, 0, canvas.width, canvas.height);", "Changez fillStyle avant de dessiner le mur."],
      solution: `const canvas = document.getElementById("jeu");\nconst ctx = canvas.getContext("2d");\n\nctx.fillStyle = "seagreen";\nctx.fillRect(0, 0, canvas.width, canvas.height);\n\nctx.fillStyle = "royalblue";\nctx.fillRect(100, 50, 200, 20);`,
      verifier: ({ images: [i], couleurEn }) => {
        for (const [x, y] of [[2, 2], [397, 2], [2, 297], [397, 297]]) if (couleurEn(i, x, y) !== "seagreen") return "Le sol « seagreen » ne couvre pas toute la feuille. Et il doit être peint avant le mur.";
        for (const [x, y] of [[102, 52], [298, 68]]) if (couleurEn(i, x, y) !== "royalblue") return "Je ne trouve pas le mur « royalblue » à l'endroit demandé.";
        for (const [x, y] of [[97, 60], [303, 60], [200, 47], [200, 73]]) if (couleurEn(i, x, y) !== "seagreen") return "Le mur est trop grand, ou décalé. Vérifiez ses quatre nombres.";
        return null;
      } },
    { type: "exercice", id: "7-cadre", langage: "canvas", titre: "Quatre murs autour du plateau",
      consigne: `<p>Entourez le plateau de quatre murs <code>"royalblue"</code>, d'épaisseur <code>e</code>. Le sol doit rester visible au milieu.</p>`,
      depart: `const canvas = document.getElementById("jeu");\nconst ctx = canvas.getContext("2d");\nconst e = 20;\n\nctx.fillStyle = "seagreen";\nctx.fillRect(0, 0, canvas.width, canvas.height);\n\nctx.fillStyle = "royalblue";\nctx.fillRect(0, 0, canvas.width, e);   // le mur du haut\n`,
      indices: ["Le mur de gauche part de (0, 0). Sa largeur est e et sa hauteur canvas.height.", "Le mur de droite commence à x = canvas.width - e.", "Le mur du bas commence à y = canvas.height - e."],
      solution: `const canvas = document.getElementById("jeu");\nconst ctx = canvas.getContext("2d");\nconst e = 20;\n\nctx.fillStyle = "seagreen";\nctx.fillRect(0, 0, canvas.width, canvas.height);\n\nctx.fillStyle = "royalblue";\nctx.fillRect(0, 0, canvas.width, e);\nctx.fillRect(0, canvas.height - e, canvas.width, e);\nctx.fillRect(0, 0, e, canvas.height);\nctx.fillRect(canvas.width - e, 0, e, canvas.height);`,
      verifier: async ({ code, relancer, changer, couleurEn }) => {
        for (const e of [20, 40]) {
          const autre = changer(code, { e }); if (!autre) return "Gardez la ligne « const e = 20; ».";
          const { images: [i], erreur } = await relancer(autre); if (erreur) return erreur.message;
          for (const [nom, x, y] of [["du haut", 200, e - 2], ["du bas", 200, 302 - e], ["de gauche", e - 2, 150], ["de droite", 402 - e, 150]])
            if (couleurEn(i, x, y) !== "royalblue") return `Il manque le mur ${nom}, ou son épaisseur n'est pas e.`;
          for (const [x, y] of [[200, e + 3], [200, 297 - e], [e + 3, 150], [397 - e, 150], [200, 150]]) if (couleurEn(i, x, y) !== "seagreen") return "Un mur déborde sur le sol.";
        }
        return null;
      } },
    { type: "texte", html: `
      <h2>Une grille</h2>
      <p>Si chaque case mesure 50 pixels, la colonne <code>c</code> commence à <code>x = c * 50</code>. Retenez cette idée : c'est elle qui transformera un plan de labyrinthe en dessin.</p>
      <p>Pour alterner les couleurs d'un damier, regardez si <code>c + l</code> est pair, c'est-à-dire si <code>(c + l) % 2 === 0</code>.</p>` },
    { type: "exercice", id: "7-damier", langage: "canvas", titre: "Le damier",
      consigne: `<p>Couvrez la feuille d'un damier de cases de 50 pixels : 8 colonnes et 6 lignes. La case en haut à gauche est <code>"seagreen"</code>, sa voisine <code>"mediumseagreen"</code>, et ainsi de suite.</p>`,
      depart: `const canvas = document.getElementById("jeu");\nconst ctx = canvas.getContext("2d");\nconst TAILLE = 50;\n\nfor (let l = 0; l < 6; l++) {\n  for (let c = 0; c < 8; c++) {\n    // Choisissez la couleur, puis dessinez la case\n  }\n}`,
      indices: ["Une condition choisit fillStyle : if ((c + l) % 2 === 0) … else …", "ctx.fillRect(c * TAILLE, l * TAILLE, TAILLE, TAILLE);"],
      solution: `const canvas = document.getElementById("jeu");\nconst ctx = canvas.getContext("2d");\nconst TAILLE = 50;\n\nfor (let l = 0; l < 6; l++) {\n  for (let c = 0; c < 8; c++) {\n    if ((c + l) % 2 === 0) ctx.fillStyle = "seagreen";\n    else ctx.fillStyle = "mediumseagreen";\n    ctx.fillRect(c * TAILLE, l * TAILLE, TAILLE, TAILLE);\n  }\n}`,
      verifier: ({ images: [i], couleurEn }) => {
        for (let l = 0; l < 6; l++) for (let c = 0; c < 8; c++) for (const d of [3, 47]) {
          const vue = couleurEn(i, c * 50 + d, l * 50 + d), voulue = (c + l) % 2 ? "mediumseagreen" : "seagreen";
          if (vue !== voulue) return `La case colonne ${c}, ligne ${l} devrait être « ${voulue} », ${vue ? `elle est « ${vue} »` : "elle est vide"}.`;
        }
        return null;
      } },
    { type: "jeu", html: `<p>Au début de l'affichage de <code>jeu.js</code>, vos deux lignes n'en font qu'une :</p>`, extraits: [{ fichier: "jeu.js", langage: "js", code: `const cv = document.getElementById("jeu"), ctx = cv.getContext("2d");` }],
      suite: `<p>Le jeu ne compte pas en pixels mais en <strong>cases</strong>. Une variable <code>echelle</code> dit combien de pixels fait une case, comme votre <code>TAILLE</code>. Ainsi, le labyrinthe s'adapte à tous les écrans.</p>` },
    { type: "quiz", questions: [
      { question: "Où se trouve le point (0, 0) du canvas ?", choix: ["Au centre", "En bas à gauche", "En haut à gauche"], bonne: 2, explication: "Et y augmente en descendant." },
      { question: "ctx.fillRect(10, 20, 30, 40) : quelle est la hauteur ?", choix: ["40", "30", "20"], bonne: 0, explication: "L'ordre est x, y, largeur, hauteur." },
      { question: "Le mur n'apparaît pas alors que son code est correct. Quelle cause est probable ?", choix: ["Le canvas est trop petit", "Le sol est peint après, par-dessus", "Il faut attendre un peu"], bonne: 1, explication: "Le dernier dessin recouvre les précédents." },
    ] },
  ],
};
