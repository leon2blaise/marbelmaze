(() => {
const M = MINI_JEU;
const statique = corps => M.entete + M.plan + M.lirePlan + `
const niveau = lirePlan(plan);

ctx.fillStyle = "seagreen";
ctx.fillRect(0, 0, canvas.width, canvas.height);

${corps}`;
const jeu = murs => M.entete + M.plan + M.reglages + M.touches + M.lirePlan + M.bille + M.collision + M.avancer(murs) + M.cercle + M.dessiner() + M.boucle();
const VOIR = ["bille.x", "bille.y"];

CHAPITRES[16] = {
  objectif: "Tout se rejoint : le plan devient un vrai labyrinthe, où la bille roule entre les murs.",
  etapes: [
    { type: "texte", html: `
      <h2>Le programme grandit</h2>
      <p>À partir d'ici, les programmes sont plus longs, car ils réunissent vos chapitres précédents. Pas de panique : chaque fonction a un seul travail, et vous les connaissez toutes.</p>
      <ul><li><code>lirePlan</code> transforme le texte en murs et en trous (chapitre 15) ;</li><li><code>collision</code> repousse et fait rebondir (chapitre 14) ;</li><li><code>avancer</code> calcule le mouvement (chapitres 11 et 12) ;</li><li><code>dessiner</code> peint tout (chapitres 7 et 8).</li></ul>
      <p>C'est ainsi que l'on construit un gros programme : en petits morceaux qui marchent, assemblés un par un.</p>` },
    { type: "exercice", id: "16-murs", langage: "canvas", titre: "Les murs du plan",
      consigne: `<p>Dessinez tous les murs de <code>niveau.murs</code> en <code>"royalblue"</code>. Chaque mur est un objet <code>{ x, y, l, h }</code>, déjà en pixels.</p>`,
      depart: statique("// Les murs ici\n"),
      indices: ["Une boucle for…of sur niveau.murs.", "for (const mur of niveau.murs) ctx.fillRect(mur.x, mur.y, mur.l, mur.h);"],
      solution: statique(`ctx.fillStyle = "royalblue";\nfor (const mur of niveau.murs) ctx.fillRect(mur.x, mur.y, mur.l, mur.h);`),
      verifier: async ({ code, relancer, changer, couleurEn }) => {
        for (const plan of [null, ["##########", "#S.......#", "########.#", "#........#", "#.########", "#.......A#", "##########"]]) {
          const autre = plan ? changer(code, { plan }) : code; if (!autre) return "Gardez le plan du départ.";
          const { images: [i], erreur } = await relancer(autre); if (erreur) return erreur.message;
          const p = plan || ["##########", "#S..#...O#", "#.#.#.##.#", "#.#...#..#", "#.###.#.##", "#..O#...A#", "##########"];
          for (let l = 0; l < 7; l++) for (let c = 0; c < 10; c++) {
            const mur = couleurEn(i, c * 40 + 4, l * 40 + 4) === "royalblue" && couleurEn(i, c * 40 + 36, l * 40 + 36) === "royalblue";
            if (mur !== (p[l][c] === "#") && plan) return "Avec un autre plan, les murs ne suivent pas : utilisez niveau.murs.";
            if (mur !== (p[l][c] === "#")) return p[l][c] === "#" ? `Il manque le mur de la colonne ${c}, ligne ${l}.` : `La case colonne ${c}, ligne ${l} devrait être vide.`;
          }
        }
        return null;
      } },
    { type: "exercice", id: "16-rouler", langage: "canvas", voir: VOIR, titre: "La bille dans le labyrinthe",
      consigne: `<p>Lancez le programme : la bille traverse les murs ! Dans <code>avancer</code>, après le déplacement, appelez <code>collision</code> pour <strong>chaque</strong> mur du niveau.</p>`,
      depart: jeu("  // Les collisions ici\n"),
      indices: ["La fonction collision reçoit la bille et un seul mur. Il faut donc une boucle.", "for (const mur of niveau.murs) collision(bille, mur);"],
      solution: jeu(),
      verifier: async ({ code, relancer, tenir }) => {
        const essais = [tenir("ArrowRight", 2, 150), tenir("ArrowDown", 2, 150), tenir("ArrowUp", 2, 150), [...tenir("ArrowRight", 2, 60), ...tenir("ArrowDown", 40, 200)]];
        const p = ["##########", "#S..#...O#", "#.#.#.##.#", "#.#...#..#", "#.###.#.##", "#..O#...A#", "##########"];
        for (const touches of essais) {
          const { images, erreur } = await relancer(code, { images: 200, touches }); if (erreur) return erreur.message;
          for (const { valeurs: b } of images) if (p[Math.floor(b["bille.y"] / 40)]?.[Math.floor(b["bille.x"] / 40)] !== "#") continue; else return "La bille passe encore à travers un mur.";
          const fin = images[200].valeurs; if (touches[0].key === "ArrowRight" && fin["bille.x"] < 70) return "La bille ne roule plus.";
        }
        return null;
      } },
    { type: "texte", html: `<h2>Votre premier labyrinthe</h2><p>Changez le plan dans l'exercice ci-dessus et relancez : le jeu s'adapte tout seul. Gardez 10 colonnes et 7 lignes pour rester dans l'écran, et des murs tout autour.</p>` },
    { type: "jeu", html: `<p>Dans <code>physique.js</code>, votre boucle de collisions est à la fin de la fonction <code>avancer</code> :</p>`,
      extraits: [{ fichier: "physique.js", langage: "js", code: `for (const m of murs) choc = Math.max(choc, collision(bille, m));` }],
      suite: `<p>Le vrai jeu garde en plus la force du plus gros choc. Et il ne redessine pas les murs 60 fois par seconde : il les peint une seule fois, dans une image appelée <code>plateau</code>, puis il recopie cette image. C'est bien plus rapide sur une tablette.</p>` },
    { type: "quiz", questions: [
      { question: "Pourquoi appeler collision pour chaque mur ?", choix: ["Pour dessiner les murs", "Parce que la bille peut toucher n'importe lequel, même deux à la fois", "Pour aller plus vite"], bonne: 1, explication: "Dans un coin, elle en touche deux." },
      { question: "À quoi sert de découper le programme en fonctions ?", choix: ["Chaque morceau est simple à comprendre et à tester", "C'est obligatoire", "Le fichier est plus court"], bonne: 0, explication: "C'est le secret des gros programmes." },
      { question: "Pour créer un autre labyrinthe, que faut-il modifier ?", choix: ["La fonction collision", "La boucle", "Seulement le plan"], bonne: 2, explication: "Les données changent, le code reste." },
    ] },
  ],
};
})();
