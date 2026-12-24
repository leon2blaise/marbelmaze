CHAPITRES[8] = {
  objectif: "Un cercle, une ombre, un reflet : votre bille va prendre du volume.",
  etapes: [
    { type: "texte", html: `
      <h2>Tracer un cercle</h2>
      <p>Pas de fonction toute prête pour un cercle plein. On trace d'abord un chemin, puis on le remplit :</p>
      <pre class="exemple">ctx.beginPath();                        // nouveau tracé
ctx.arc(200, 150, 40, 0, 2 * Math.PI);  // centre x, centre y, rayon, angles
ctx.fill();                             // on remplit</pre>
      <p>Les deux derniers nombres sont les angles de départ et d'arrivée. En programmation, on les mesure en <strong>radians</strong> : un tour complet vaut <code>2 * Math.PI</code>, au lieu de 360 degrés.</p>
      <p>Si vous oubliez <code>beginPath</code>, les anciens tracés restent en mémoire et sont repeints avec la nouvelle couleur.</p>` },
    { type: "essai", id: "8-essai", langage: "canvas", code:
`const canvas = document.getElementById("jeu");
const ctx = canvas.getContext("2d");

ctx.fillStyle = "tomato";
ctx.beginPath();
ctx.arc(200, 150, 80, 0, 2 * Math.PI);
ctx.fill();`, suite: `<p>Remplacez <code>2 * Math.PI</code> par <code>Math.PI</code> : un demi-tour donne un demi-cercle.</p>` },
    { type: "exercice", id: "8-cercle", langage: "canvas", titre: "Une bille au centre",
      consigne: `<p>Dessinez une bille <code>"silver"</code> de rayon 20, au centre de la feuille. Trouvez le centre avec <code>canvas.width</code> et <code>canvas.height</code>.</p>`,
      depart: `const canvas = document.getElementById("jeu");\nconst ctx = canvas.getContext("2d");\nctx.fillStyle = "seagreen";\nctx.fillRect(0, 0, canvas.width, canvas.height);\n\n`,
      indices: ["Le centre est à la moitié de la largeur et à la moitié de la hauteur.", "ctx.arc(canvas.width / 2, canvas.height / 2, 20, 0, 2 * Math.PI);"],
      solution: `const canvas = document.getElementById("jeu");\nconst ctx = canvas.getContext("2d");\nctx.fillStyle = "seagreen";\nctx.fillRect(0, 0, canvas.width, canvas.height);\n\nctx.fillStyle = "silver";\nctx.beginPath();\nctx.arc(canvas.width / 2, canvas.height / 2, 20, 0, 2 * Math.PI);\nctx.fill();`,
      verifier: ({ images: [i], cercles }) => {
        const c = cercles(i)[0];
        if (!c) return "Je ne vois pas de cercle rempli. Il faut beginPath, arc, puis fill.";
        if (c.x !== 200 || c.y !== 150) return `Le centre de la bille est en ${c.x}, ${c.y}. J'attendais 200, 150.`;
        if (c.r !== 20) return `Le rayon vaut ${c.r}, il devrait valoir 20.`;
        return c.couleur === "silver" ? null : "La bille doit être « silver ».";
      } },
    { type: "exercice", id: "8-fonction", langage: "canvas", titre: "Une fonction pour les trous",
      consigne: `<p>Écrivez une fonction <code>dessinerTrou(x, y)</code> qui dessine un cercle <code>"crimson"</code> de rayon 15. Puis utilisez-la pour dessiner tous les trous du tableau, avec une boucle.</p>`,
      depart: `const canvas = document.getElementById("jeu");\nconst ctx = canvas.getContext("2d");\nconst trous = [{ x: 80, y: 60 }, { x: 200, y: 220 }, { x: 330, y: 100 }];\n\nfunction dessinerTrou(x, y) {\n  \n}\n\n`,
      indices: ["Le corps de la fonction ressemble à l'exercice précédent, avec x et y au lieu de nombres.", "for (const trou of trous) dessinerTrou(trou.x, trou.y);"],
      solution: `const canvas = document.getElementById("jeu");\nconst ctx = canvas.getContext("2d");\nconst trous = [{ x: 80, y: 60 }, { x: 200, y: 220 }, { x: 330, y: 100 }];\n\nfunction dessinerTrou(x, y) {\n  ctx.fillStyle = "crimson";\n  ctx.beginPath();\n  ctx.arc(x, y, 15, 0, 2 * Math.PI);\n  ctx.fill();\n}\n\nfor (const trou of trous) dessinerTrou(trou.x, trou.y);`,
      verifier: async ({ code, relancer, changer, cercles }) => {
        for (const trous of [[{ x: 80, y: 60 }, { x: 200, y: 220 }, { x: 330, y: 100 }], [{ x: 50, y: 50 }, { x: 90, y: 250 }]]) {
          const autre = changer(code, { trous }); if (!autre) return "Gardez le tableau « trous » du départ.";
          const { images: [i], erreur } = await relancer(autre); if (erreur) return erreur.message;
          const c = cercles(i);
          if (!c.length) return "Aucun trou dessiné. Avez-vous appelé la fonction dans une boucle ?";
          if (c.length !== trous.length) return `Avec ${trous.length} trous dans le tableau, je vois ${c.length} cercle${c.length > 1 ? "s" : ""}. (Un beginPath oublié redessine les anciens.)`;
          if (!trous.every((t, k) => c[k].x === t.x && c[k].y === t.y)) return "Les trous ne sont pas aux positions du tableau.";
          if (!c.every(k => k.r === 15 && k.couleur === "crimson")) return "Chaque trou doit être « crimson », de rayon 15.";
        }
        return null;
      } },
    { type: "texte", html: `
      <h2>Donner du volume</h2>
      <p>Une boule paraît ronde grâce à la lumière. Deux détails suffisent :</p>
      <ul><li>une <strong>ombre</strong> sur le sol, un peu décalée, à moitié transparente ;</li><li>un <strong>reflet</strong> clair, du côté de la lumière.</li></ul>
      <p>Pour la transparence, on utilise <code>"rgba(0, 0, 0, 0.3)"</code> : rouge, vert, bleu, de 0 à 255, puis l'opacité, de 0 (invisible) à 1.</p>` },
    { type: "exercice", id: "8-relief", langage: "canvas", titre: "La bille en relief",
      consigne: `<p>Complétez <code>dessinerBille(x, y)</code> pour dessiner trois cercles, <strong>dans cet ordre</strong> :</p>
        <ol><li>l'ombre : décalée de 5 à droite et de 8 en bas, rayon 20, couleur <code>"rgba(0, 0, 0, 0.3)"</code> ;</li><li>la bille : rayon 20, <code>"silver"</code> ;</li><li>le reflet : décalé de 7 à gauche et de 8 en haut, rayon 5, <code>"white"</code>.</li></ol>
        <p>La petite fonction <code>cercle</code> est là pour vous aider.</p>`,
      depart: `const canvas = document.getElementById("jeu");\nconst ctx = canvas.getContext("2d");\nctx.fillStyle = "seagreen";\nctx.fillRect(0, 0, canvas.width, canvas.height);\n\nfunction cercle(x, y, rayon, couleur) {\n  ctx.fillStyle = couleur;\n  ctx.beginPath();\n  ctx.arc(x, y, rayon, 0, 2 * Math.PI);\n  ctx.fill();\n}\n\nfunction dessinerBille(x, y) {\n  \n}\n\ndessinerBille(200, 150);`,
      indices: ["Vers la droite, c'est x + 5. Vers le haut, c'est y - 8.", "cercle(x + 5, y + 8, 20, \"rgba(0, 0, 0, 0.3)\");"],
      solution: `const canvas = document.getElementById("jeu");\nconst ctx = canvas.getContext("2d");\nctx.fillStyle = "seagreen";\nctx.fillRect(0, 0, canvas.width, canvas.height);\n\nfunction cercle(x, y, rayon, couleur) {\n  ctx.fillStyle = couleur;\n  ctx.beginPath();\n  ctx.arc(x, y, rayon, 0, 2 * Math.PI);\n  ctx.fill();\n}\n\nfunction dessinerBille(x, y) {\n  cercle(x + 5, y + 8, 20, "rgba(0, 0, 0, 0.3)");\n  cercle(x, y, 20, "silver");\n  cercle(x - 7, y - 8, 5, "white");\n}\n\ndessinerBille(200, 150);`,
      verifier: ({ images: [i], cercles }) => {
        const c = cercles(i), b = c.findIndex(k => k.couleur === "silver");
        if (c.length !== 3) return `Il faut 3 cercles, j'en vois ${c.length}.`;
        if (b < 0) return "Je ne trouve pas la bille « silver ».";
        if (b !== 1) return "L'ordre compte : l'ombre d'abord, la bille ensuite, le reflet en dernier.";
        const bon = (k, x, y, r) => k.x === x && k.y === y && k.r === r;
        if (!bon(c[1], 200, 150, 20)) return "La bille doit être en x, y, avec un rayon de 20.";
        if (!bon(c[0], 205, 158, 20)) return "L'ombre n'est pas au bon endroit : x + 5, y + 8, rayon 20.";
        if (!bon(c[2], 193, 142, 5)) return "Le reflet n'est pas au bon endroit : x - 7, y - 8, rayon 5.";
        return null;
      } },
    { type: "jeu", html: `<p>La vraie fonction <code>dessinerBille</code> suit la même recette, avec un raffinement : un <strong>dégradé</strong> au lieu d'une couleur unie.</p>`,
      extraits: [{ fichier: "jeu.js", langage: "js", code: `const dx = 3 + g.x * 0.4, dy = 5 + g.y * 0.4;\nconst corps = ctx.createRadialGradient(x - r * 0.35, y - r * 0.4, r * 0.1, x, y, r);\nctx.fillStyle = corps; ctx.beginPath(); ctx.arc(x, y, r, 0, 2 * Math.PI); ctx.fill();` }],
      suite: `<p>Première ligne : le décalage de l'ombre dépend de <code>g</code>, l'inclinaison de la tablette. L'ombre bouge quand on penche ! Regardez bien la prochaine fois que vous jouez.</p>` },
    { type: "quiz", questions: [
      { question: "Un tour complet, en radians :", choix: ["360", "2 * Math.PI", "Math.PI"], bonne: 1, explication: "Math.PI est un demi-tour, soit 180 degrés." },
      { question: "Pourquoi dessiner l'ombre avant la bille ?", choix: ["Pour que la bille la recouvre", "Parce qu'elle est plus foncée", "L'ordre n'a pas d'importance"], bonne: 0, explication: "Dans l'autre sens, l'ombre salirait la bille." },
      { question: "Que veut dire le 0.3 de rgba(0, 0, 0, 0.3) ?", choix: ["Un peu de rouge", "Un rayon", "Une couleur aux trois dixièmes opaque"], bonne: 2, explication: "On voit donc le sol à travers l'ombre." },
    ] },
  ],
};
