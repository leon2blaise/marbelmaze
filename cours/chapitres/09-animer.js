CHAPITRES[9] = {
  objectif: "Un jeu est un dessin animé : 60 images par seconde, redessinées une à une.",
  etapes: [
    { type: "texte", html: `
      <h2>La boucle du jeu</h2>
      <p>Pour animer, on répète trois gestes très vite : calculer la nouvelle position, repeindre le sol, dessiner la bille. Le navigateur propose une fonction pour cela :</p>
      <pre class="exemple">function boucle() {
  // calculer, effacer, dessiner…
  requestAnimationFrame(boucle);   // « rappelle-moi à la prochaine image »
}
requestAnimationFrame(boucle);     // on lance la première</pre>
      <p>À la fin de son travail, la fonction demande à être rappelée. Remarquez qu'on écrit <code>boucle</code> sans parenthèses : on donne la machine elle-même, on ne la fait pas tourner tout de suite.</p>
      <div class="arduino"><h3>Vous connaissez Arduino ?</h3><p>C'est l'équivalent de <code>loop()</code>. La différence : ici, le rythme suit l'écran, et c'est à vous de demander le tour suivant.</p></div>` },
    { type: "exercice", id: "9-trace", langage: "canvas", voir: ["x"], titre: "La bille laisse une trace",
      consigne: `<p>Lancez ce programme : la bille avance, mais les anciennes images restent. Corrigez-le en repeignant tout le sol en <code>"seagreen"</code> <strong>à chaque image</strong>, avant la bille.</p>`,
      depart: `const canvas = document.getElementById("jeu");\nconst ctx = canvas.getContext("2d");\nlet x = 20;\n\nfunction boucle() {\n  x = x + 2;\n\n  ctx.fillStyle = "silver";\n  ctx.beginPath();\n  ctx.arc(x, 150, 20, 0, 2 * Math.PI);\n  ctx.fill();\n  requestAnimationFrame(boucle);\n}\nrequestAnimationFrame(boucle);`,
      indices: ["Vous avez déjà peint le sol au chapitre 7 : une couleur et un fillRect.", "Ces deux lignes doivent être dans la fonction boucle, juste après x = x + 2;"],
      solution: `const canvas = document.getElementById("jeu");\nconst ctx = canvas.getContext("2d");\nlet x = 20;\n\nfunction boucle() {\n  x = x + 2;\n\n  ctx.fillStyle = "seagreen";\n  ctx.fillRect(0, 0, canvas.width, canvas.height);\n\n  ctx.fillStyle = "silver";\n  ctx.beginPath();\n  ctx.arc(x, 150, 20, 0, 2 * Math.PI);\n  ctx.fill();\n  requestAnimationFrame(boucle);\n}\nrequestAnimationFrame(boucle);`,
      verifier: ({ images, cercles, couleurEn }) => {
        const i = images[20];
        if (!cercles(i).length) return "La bille a disparu, ou l'animation s'est arrêtée.";
        if (cercles(images[21])[0]?.x <= cercles(i)[0].x) return "La bille n'avance plus.";
        if (couleurEn(i, 5, 5) !== "seagreen" || couleurEn(i, 395, 295) !== "seagreen") return "Le sol n'est pas repeint à chaque image : mettez ces lignes dans la fonction boucle.";
        return couleurEn(i, cercles(i)[0].x, 150) === "silver" ? null : "Le sol recouvre la bille : peignez-le avant elle.";
      } },
    { type: "exercice", id: "9-retour", langage: "canvas", voir: ["x"], titre: "Le tour du plateau", simulation: { images: 400 },
      consigne: `<p>La bille sort à droite et on ne la revoit jamais. Quand elle dépasse le bord droit, remettez-la à gauche, en <code>x = 0</code>.</p>`,
      depart: `const canvas = document.getElementById("jeu");\nconst ctx = canvas.getContext("2d");\nlet x = 200;\n\nfunction boucle() {\n  x = x + 3;\n\n  ctx.fillStyle = "seagreen";\n  ctx.fillRect(0, 0, canvas.width, canvas.height);\n  ctx.fillStyle = "silver";\n  ctx.beginPath();\n  ctx.arc(x, 150, 20, 0, 2 * Math.PI);\n  ctx.fill();\n  requestAnimationFrame(boucle);\n}\nrequestAnimationFrame(boucle);`,
      indices: ["Une condition, juste après le déplacement.", "if (x > canvas.width) x = 0;"],
      solution: `const canvas = document.getElementById("jeu");\nconst ctx = canvas.getContext("2d");\nlet x = 200;\n\nfunction boucle() {\n  x = x + 3;\n  if (x > canvas.width) x = 0;\n\n  ctx.fillStyle = "seagreen";\n  ctx.fillRect(0, 0, canvas.width, canvas.height);\n  ctx.fillStyle = "silver";\n  ctx.beginPath();\n  ctx.arc(x, 150, 20, 0, 2 * Math.PI);\n  ctx.fill();\n  requestAnimationFrame(boucle);\n}\nrequestAnimationFrame(boucle);`,
      verifier: ({ images }) => {
        const xs = images.map(i => i.valeurs.x);
        if (Math.max(...xs) > 450) return "La bille part toujours très loin à droite.";
        if (Math.max(...xs) < 370) return "La bille n'atteint plus le bord droit.";
        if (Math.min(...xs) > 25) return "Elle doit repartir du bord gauche, en x = 0.";
        return xs[399] === xs[398] ? "La bille s'est arrêtée." : null;
      } },
    { type: "texte", html: `
      <h2>Le même jeu sur tous les écrans</h2>
      <p>« 2 pixels par image » pose un problème. Certains écrans affichent 60 images par seconde, d'autres 144 : la bille y roulerait plus de deux fois plus vite !</p>
      <p>La solution : mesurer le temps écoulé depuis l'image précédente, qu'on appelle <code>dt</code>, et avancer de <code>vitesse * dt</code>. La vitesse est alors en <strong>pixels par seconde</strong>.</p>
      <p><code>requestAnimationFrame</code> donne justement l'heure à votre fonction, en millisecondes :</p>
      <pre class="exemple">let precedent = 0;
function boucle(t) {
  const dt = Math.min((t - precedent) / 1000, 0.05);   // en secondes
  precedent = t;
  // …
}</pre>
      <p>Le <code>Math.min</code> est une sécurité : après une pause, <code>dt</code> serait énorme et la bille ferait un bond.</p>` },
    { type: "exercice", id: "9-dt", langage: "canvas", voir: ["x"], titre: "100 pixels par seconde", simulation: { images: 60 },
      consigne: `<p>Modifiez le déplacement pour que la bille avance de <code>vitesse</code> pixels <strong>par seconde</strong>. Je testerai votre programme sur un écran à 60 images par seconde et sur un autre à 120.</p>`,
      depart: `const canvas = document.getElementById("jeu");\nconst ctx = canvas.getContext("2d");\nconst vitesse = 100;\nlet x = 50;\nlet precedent = 0;\n\nfunction boucle(t) {\n  const dt = Math.min((t - precedent) / 1000, 0.05);\n  precedent = t;\n  x = x + 2;   // à corriger\n\n  ctx.fillStyle = "seagreen";\n  ctx.fillRect(0, 0, canvas.width, canvas.height);\n  ctx.fillStyle = "silver";\n  ctx.beginPath();\n  ctx.arc(x, 150, 20, 0, 2 * Math.PI);\n  ctx.fill();\n  requestAnimationFrame(boucle);\n}\nrequestAnimationFrame(boucle);`,
      indices: ["Distance = vitesse × temps.", "x = x + vitesse * dt;"],
      solution: `const canvas = document.getElementById("jeu");\nconst ctx = canvas.getContext("2d");\nconst vitesse = 100;\nlet x = 50;\nlet precedent = 0;\n\nfunction boucle(t) {\n  const dt = Math.min((t - precedent) / 1000, 0.05);\n  precedent = t;\n  x = x + vitesse * dt;\n\n  ctx.fillStyle = "seagreen";\n  ctx.fillRect(0, 0, canvas.width, canvas.height);\n  ctx.fillStyle = "silver";\n  ctx.beginPath();\n  ctx.arc(x, 150, 20, 0, 2 * Math.PI);\n  ctx.fill();\n  requestAnimationFrame(boucle);\n}\nrequestAnimationFrame(boucle);`,
      verifier: async ({ code, relancer }) => {
        for (const cadence of [60, 120]) {
          const { valeurs, erreur } = await relancer(code, { cadence, images: cadence }); if (erreur) return erreur.message;
          const d = valeurs.x - 50;
          if (!(Math.abs(d - 100) < 10)) return `À ${cadence} images par seconde, la bille parcourt ${Math.round(d)} pixels en une seconde, au lieu de 100.`;
        }
        return null;
      } },
    { type: "jeu", html: `<p>Le cœur battant de Marble Maze tient en quatre lignes. Vous reconnaîtrez tout :</p>`,
      extraits: [{ fichier: "jeu.js", langage: "js", code: `function boucle(t) {\n  etape(t);\n  requestAnimationFrame(boucle);\n}\n\nconst dt = precedent === null ? 0 : Math.min((t - precedent) / 1000, 1 / 20);` }],
      suite: `<p>La dernière ligne contient une écriture nouvelle : <code>question ? a : b</code> est un <code>if / else</code> en miniature. « Si precedent est vide, 0, sinon le temps écoulé, limité à 1/20 de seconde. »</p>` },
    { type: "quiz", questions: [
      { question: "Pourquoi repeindre le sol à chaque image ?", choix: ["Pour changer sa couleur", "Pour effacer l'image précédente", "Pour ralentir le jeu"], bonne: 1, explication: "Sinon, toutes les anciennes billes restent visibles." },
      { question: "À quoi sert dt ?", choix: ["À avoir la même vitesse sur tous les écrans", "À compter les points", "À dessiner plus vite"], bonne: 0, explication: "On avance selon le temps écoulé, pas selon le nombre d'images." },
      { question: "Que se passe-t-il si on oublie requestAnimationFrame à la fin de la fonction ?", choix: ["Le jeu accélère", "Une erreur s'affiche", "L'animation s'arrête après une image"], bonne: 2, explication: "Personne ne rappelle la fonction : elle ne tourne qu'une fois." },
    ] },
  ],
};
