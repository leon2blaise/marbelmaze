(() => {
const M = MINI_JEU;
const RONDS = `  for (const trou of niveau.trous) cercle(trou.x, trou.y, 12, "crimson");
  cercle(niveau.arrivee.x, niveau.arrivee.y, 12, "gold");
`;
const TOMBER = `  for (const trou of niveau.trous) {
    if (dansLeTrou(trou)) {
      chutes++;
      retourDepart();
    }
  }
`;
const regles = (corps, etat = "") => `
let chutes = 0;
${etat}
function dansLeTrou(trou) {
  return Math.hypot(bille.x - trou.x, bille.y - trou.y) < 8;
}

function retourDepart() {
  bille.x = niveau.depart.x;
  bille.y = niveau.depart.y;
  bille.vx = 0;
  bille.vy = 0;
}

function verifierTrous() {
${corps}}
`;
const jeu = ({ ronds = RONDS, corps = TOMBER, etat = "", boucle = "  avancer(dt);\n  verifierTrous();" }) =>
  M.entete + M.plan + M.reglages + M.touches + M.lirePlan + M.bille + M.collision + M.avancer() + regles(corps, etat) + M.cercle + M.dessiner(ronds) + M.boucle(boucle);
const ETAT = `let etat = "enCours";\n`;
const GAGNER = TOMBER + `  if (dansLeTrou(niveau.arrivee)) etat = "gagne";\n`;
const VOIR = ["bille.x", "bille.y", "chutes", "etat"];

CHAPITRES[17] = {
  objectif: "Un labyrinthe sans danger ni but, ce n'est pas un jeu. Ajoutons les deux.",
  etapes: [
    { type: "texte", html: `
      <h2>Les règles du jeu</h2>
      <p>Deux règles manquent :</p><ul><li>si la bille tombe dans un trou, elle revient au départ et on compte une chute ;</li><li>si elle atteint l'arrivée, la partie est gagnée.</li></ul>
      <p>La bille tombe quand son <strong>centre</strong> arrive au-dessus du trou. Dans nos cases de 40 pixels, une distance de 8 convient : en longeant le mur, on peut passer à côté. C'est ce qui rend le jeu intéressant !</p>` },
    { type: "exercice", id: "17-dessin", langage: "canvas", titre: "Voir les trous", voir: VOIR,
      consigne: `<p>Dans <code>dessiner</code>, entre les murs et la bille, dessinez tous les trous en <code>"crimson"</code> et l'arrivée en <code>"gold"</code>, avec un rayon de 12. La fonction <code>cercle(x, y, rayon, couleur)</code> est prête.</p>`,
      depart: jeu({ ronds: "  // Les trous et l'arrivée ici\n", corps: "", boucle: "  avancer(dt);" }),
      indices: ["for (const trou of niveau.trous) cercle(trou.x, trou.y, 12, \"crimson\");", "Il n'y a qu'une arrivée, donc pas de boucle : niveau.arrivee.x et niveau.arrivee.y."],
      solution: jeu({ corps: "", boucle: "  avancer(dt);" }),
      verifier: ({ images, cercles }) => {
        const c = cercles(images[5]), a = (x, y, couleur) => c.findIndex(k => k.x === x && k.y === y && k.couleur === couleur), bille = c.findIndex(k => k.couleur === "silver");
        if (a(340, 60, "crimson") < 0 || a(140, 220, "crimson") < 0) return "Il manque un trou « crimson ». Le plan en contient deux.";
        if (a(340, 220, "gold") < 0) return "Il manque l'arrivée « gold ».";
        return bille === c.length - 1 ? null : "La bille doit être dessinée en dernier, pour passer au-dessus des trous.";
      } },
    { type: "exercice", id: "17-tomber", langage: "canvas", titre: "Tomber", voir: VOIR,
      consigne: `<p>Complétez <code>verifierTrous</code> : si la bille est dans un des trous, ajoutez 1 à <code>chutes</code> et renvoyez-la au départ. Les fonctions <code>dansLeTrou</code> et <code>retourDepart</code> sont prêtes : lisez-les.</p>`,
      depart: jeu({ corps: "  \n" }),
      indices: ["Une boucle sur niveau.trous, avec une condition à l'intérieur.", "if (dansLeTrou(trou)) { chutes++; retourDepart(); }"],
      solution: jeu({}),
      verifier: async ({ code, relancer, changer, tenir }) => {
        const autre = changer(code, { plan: M.couloir("O").map((l, i) => i === 1 ? "#S..O...A#" : l) }); if (!autre) return "Gardez le plan du départ.";
        const { images, erreur } = await relancer(autre, { images: 240, touches: tenir("ArrowRight", 2, 239) }); if (erreur) return erreur.message;
        const v = images.map(i => i.valeurs), chute = v.findIndex(p => p.chutes > 0);
        if (Math.max(...v.map(p => p["bille.x"])) > 215) return "La bille passe au-dessus du trou sans tomber.";
        if (chute < 0) return "La bille tombe, mais « chutes » n'augmente pas.";
        if (v[chute].chutes !== 1) return "Une seule chute doit compter 1.";
        return Math.abs(v[chute]["bille.x"] - 60) < 5 ? null : "Après la chute, la bille ne revient pas au départ.";
      } },
    { type: "texte", html: `
      <h2>L'état de la partie</h2>
      <p>Une fois la partie gagnée, la bille ne doit plus bouger. Le jeu doit donc savoir où il en est. On le note dans une variable <code>etat</code>, qui contient <code>"enCours"</code> ou <code>"gagne"</code>. Presque tous les jeux fonctionnent ainsi : menu, partie, pause, fin…</p>` },
    { type: "exercice", id: "17-gagner", langage: "canvas", titre: "Gagner", voir: VOIR,
      consigne: `<ol><li>Dans <code>verifierTrous</code>, si la bille est dans <code>niveau.arrivee</code>, <code>etat</code> devient <code>"gagne"</code> ;</li><li>dans <code>boucle</code>, n'appelez <code>avancer</code> et <code>verifierTrous</code> que si <code>etat</code> vaut <code>"enCours"</code>.</li></ol>`,
      depart: jeu({ etat: ETAT }),
      indices: ["dansLeTrou marche aussi avec l'arrivée : dansLeTrou(niveau.arrivee)", "if (etat === \"enCours\") { avancer(dt); verifierTrous(); }"],
      solution: jeu({ etat: ETAT, corps: GAGNER, boucle: `  if (etat === "enCours") {\n    avancer(dt);\n    verifierTrous();\n  }` }),
      verifier: async ({ code, relancer, changer, tenir }) => {
        const autre = changer(code, { plan: M.couloir("A") }); if (!autre) return "Gardez le plan du départ.";
        const { images, erreur } = await relancer(autre, { images: 200, touches: tenir("ArrowRight", 2, 199) }); if (erreur) return erreur.message;
        const v = images.map(i => i.valeurs), fin = v.findIndex(p => p.etat === "gagne");
        if (v[1].etat !== "enCours") return "Au départ, etat doit valoir \"enCours\".";
        if (fin < 0) return "La bille passe sur l'arrivée, mais etat ne devient pas \"gagne\".";
        if (Math.abs(v[fin]["bille.x"] - 180) > 9) return "La partie est gagnée trop tôt ou trop tard.";
        if (Math.abs(v[199]["bille.x"] - v[fin]["bille.x"]) > 0.01) return "La partie est gagnée, mais la bille continue de rouler.";
        const chute = changer(code, { plan: M.couloir("O").map((l, i) => i === 1 ? "#S..O...A#" : l) });
        return (await relancer(chute, { images: 100, touches: tenir("ArrowRight", 2, 99) })).valeurs.chutes > 0 ? null : "Les trous ne font plus tomber la bille.";
      } },
    { type: "jeu", html: `<p>Dans <code>jeu.js</code>, un commentaire résume les états possibles, et la fonction <code>dansLeTrou</code> cherche le trou fautif :</p>`,
      extraits: [{ fichier: "jeu.js", langage: "js", code: `let etat;           // menu | pret → enCours → gagne\nconst piege = ouverts.find(p => p !== b.ignorer && dedans(p, RAYON_PIEGE));\nif (!piege) return;\nchutes++;` }],
      suite: `<p><code>find</code> est une boucle toute faite : elle parcourt un tableau et renvoie le premier élément pour lequel la question est vraie, ou <code>undefined</code>. <code>b.ignorer</code> est le trou d'où sort un téléporteur, pour ne pas y retomber aussitôt.</p>` },
    { type: "quiz", questions: [
      { question: "À quoi sert la variable etat ?", choix: ["À savoir où en est la partie", "À compter les chutes", "À choisir la couleur des murs"], bonne: 0, explication: "Le jeu ne réagit pas pareil pendant la partie et après la victoire." },
      { question: "Après une chute, pourquoi remettre vx et vy à 0 ?", choix: ["Pour effacer la bille", "Sinon une erreur s'affiche", "Sinon la bille repartirait du départ à pleine vitesse"], bonne: 2, explication: "La position et la vitesse sont deux choses séparées." },
      { question: "Si on agrandit la distance 8 à 30, le jeu devient…", choix: ["plus facile", "impossible : on ne peut plus éviter les trous", "plus rapide"], bonne: 1, explication: "Un trou prendrait toute la largeur du couloir." },
    ] },
  ],
};
MINI_JEU.regles = { RONDS, GAGNER, TOMBER, regles };
})();
