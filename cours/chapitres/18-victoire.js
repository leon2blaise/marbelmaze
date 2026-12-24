(() => {
const M = MINI_JEU, R = M.regles;
const CHRONO = `  if (etat === "pret" && (touches.ArrowRight || touches.ArrowLeft || touches.ArrowDown || touches.ArrowUp)) etat = "enCours";
  if (etat === "enCours") {
    temps += dt;
    avancer(dt);
    verifierTrous();
  }`;
const TEXTE = `  ctx.fillStyle = "black";
  ctx.font = "bold 16px sans-serif";
  ctx.fillText(\`Temps : \${temps.toFixed(1)} s   Chutes : \${chutes}\`, 10, 296);
`;
const jeu = ({ boucle = CHRONO, fin = TEXTE, apres = "" }) => M.entete + M.plan + M.reglages + M.touches + M.lirePlan + M.bille + M.collision + M.avancer()
  + R.regles(R.GAGNER, `let etat = "pret";\nlet temps = 0;\n`) + apres + M.cercle + M.dessiner(R.RONDS, fin) + M.boucle(boucle);
const POINTS = `
function calculerPoints() {
  return Math.round(Math.max(0, 1000 + Math.max(0, 30 - temps) * 20 - chutes * 100));
}
`;
const REJOUER = `
function recommencer() {
  temps = 0;
  chutes = 0;
  etat = "pret";
  retourDepart();
}
addEventListener("keydown", e => {
  if (e.key === "r") recommencer();
});
`;
const ECRAN = `  if (etat === "gagne") {
    ctx.fillStyle = "rgba(0, 0, 0, 0.7)";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = "gold";
    ctx.font = "bold 40px sans-serif";
    ctx.fillText("Gagné !", 125, 140);
    ctx.font = "bold 20px sans-serif";
    ctx.fillText(\`\${calculerPoints()} points\`, 145, 180);
  }
`;
const VOIR = ["bille.x", "chutes", "etat", "temps"];

CHAPITRES[18] = {
  objectif: "Un chrono, un écran de victoire, un score, et la touche R pour rejouer : votre mini-jeu sera complet.",
  etapes: [
    { type: "texte", html: `
      <h2>Écrire dans le canvas</h2>
      <pre class="exemple">ctx.fillStyle = "white";
ctx.font = "bold 16px sans-serif";
ctx.fillText("Bonjour Iz", 10, 296);   // texte, x, y de la ligne d'écriture</pre>
      <h2>Mesurer le temps</h2>
      <p>À chaque image, on connaît <code>dt</code>, le temps écoulé. Il suffit de tout additionner : <code>temps += dt</code>.</p>
      <p>Pour être juste, le chrono ne démarre qu'au premier mouvement. On ajoute donc un état <code>"pret"</code>, avant <code>"enCours"</code>.</p>` },
    { type: "exercice", id: "18-chrono", langage: "canvas", titre: "Le chrono", voir: VOIR,
      consigne: `<ol><li>Dans <code>boucle</code>, si <code>etat</code> vaut <code>"pret"</code> et qu'une flèche est enfoncée, passez à <code>"enCours"</code> ;</li>
        <li>pendant <code>"enCours"</code>, ajoutez <code>dt</code> à <code>temps</code> ;</li>
        <li>à la fin de <code>dessiner</code>, affichez avec <code>fillText</code> un texte comme <code>Temps : 3.2 s</code>, en bas de l'écran. Utilisez <code>temps.toFixed(1)</code>.</li></ol>`,
      depart: jeu({ fin: "  // Le texte du chrono ici\n", boucle: `  // Passer de "pret" à "enCours" ici\n  if (etat === "enCours") {\n    avancer(dt);\n    verifierTrous();\n  }` }),
      indices: ["Pour « une des flèches est enfoncée », reliez les quatre avec || et mettez des parenthèses autour.", "if (etat === \"pret\" && (touches.ArrowRight || touches.ArrowLeft || touches.ArrowDown || touches.ArrowUp)) etat = \"enCours\";", "ctx.fillText(`Temps : ${temps.toFixed(1)} s`, 10, 296); après avoir choisi une couleur."],
      solution: jeu({}),
      verifier: async ({ code, relancer, changer, tenir, textes }) => {
        const autre = changer(code, { plan: M.couloir("A") }); if (!autre) return "Gardez le plan du départ.";
        for (const key of ["ArrowLeft", "ArrowUp", "ArrowDown"]) if ((await relancer(code, { images: 10, touches: tenir(key, 2, 9) })).valeurs.etat !== "enCours") return "Les quatre flèches doivent pouvoir démarrer la partie.";
        const { images, erreur } = await relancer(autre, { images: 260, touches: tenir("ArrowRight", 61, 259) }); if (erreur) return erreur.message;
        const v = images.map(i => i.valeurs), fin = v.findIndex(p => p.etat === "gagne");
        if (v[55].etat !== "pret" || v[55].temps !== 0) return "Avant le premier mouvement, etat doit rester \"pret\" et temps à 0.";
        if (fin < 0) return "La partie ne se termine plus quand on atteint l'arrivée.";
        if (Math.abs(v[fin].temps - (fin - 60) / 60) > 0.06) return `Entre le départ et l'arrivée, il s'est écoulé ${((fin - 60) / 60).toFixed(1)} s, mais temps vaut ${v[fin].temps.toFixed(1)}.`;
        if (v[259].temps !== v[fin].temps) return "Le chrono continue après la victoire.";
        return textes(images[fin + 2]).some(t => t.includes(`Temps : ${v[fin].temps.toFixed(1)}`)) ? null : "Je ne vois pas le texte « Temps : … » avec un chiffre après la virgule.";
      } },
    { type: "exercice", id: "18-fin", langage: "canvas", titre: "Gagné ! On rejoue ?", voir: VOIR,
      consigne: `<ol><li>À la fin de <code>dessiner</code>, si la partie est gagnée, affichez un texte qui contient <code>Gagné</code> et un autre avec le score, donné par <code>calculerPoints()</code> ;</li>
        <li>écrivez <code>recommencer()</code> : temps et chutes à 0, bille au départ, état <code>"pret"</code> ;</li><li>appelez-la quand on appuie sur la touche <code>r</code>.</li></ol><p>La décoration est libre : couleurs, taille, voile sombre…</p>`,
      depart: jeu({ apres: POINTS + "\nfunction recommencer() {\n  \n}\n", fin: TEXTE + "  // L'écran de victoire ici\n" }),
      indices: ["La fonction retourDepart() existe déjà : servez-vous-en dans recommencer.", "Pour la touche : addEventListener(\"keydown\", e => { if (e.key === \"r\") recommencer(); });", "Pour l'écran : if (etat === \"gagne\") { ctx.fillText(\"Gagné !\", 125, 140); … }"],
      solution: jeu({ apres: POINTS + REJOUER, fin: TEXTE + ECRAN }),
      verifier: async ({ code, relancer, changer, tenir, textes }) => {
        const autre = changer(code, { plan: M.couloir("A") }); if (!autre) return "Gardez le plan du départ.";
        const { images, erreur } = await relancer(autre, { images: 260, touches: [...tenir("ArrowRight", 2, 180), ...tenir("r", 200, 203)] }); if (erreur) return erreur.message;
        const v = images.map(i => i.valeurs), avant = textes(images[30]).join(" "), apres = textes(images[190]);
        if (v[190].etat !== "gagne") return "La partie ne se termine plus quand on atteint l'arrivée.";
        if (/gagné/i.test(avant)) return "« Gagné » s'affiche déjà pendant la partie.";
        if (!apres.some(t => /gagné/i.test(t))) return "Après la victoire, je ne vois pas de texte « Gagné ».";
        const points = Math.round(1000 + (30 - v[190].temps) * 20);
        if (!apres.some(t => t.includes(String(points)))) return `Le score (${points} dans mon essai) n'apparaît pas à l'écran.`;
        const f = v[259];
        if (f.etat !== "pret") return "Après la touche r, etat doit redevenir \"pret\".";
        if (f.temps !== 0 || f.chutes !== 0) return "Après la touche r, temps et chutes doivent revenir à 0.";
        return Math.abs(f["bille.x"] - 60) < 0.01 ? null : "Après la touche r, la bille doit être au départ.";
      } },
    { type: "texte", html: `
      <h2>Vous avez créé un jeu, Iz !</h2>
      <p>Un vrai, complet : physique, collisions, pièges, victoire, score. Tout ce code, vous l'avez compris morceau par morceau.</p>
      <div class="mission"><h3>Mission : votre jeu, dans votre fichier</h3>
      <ol><li>Créez un fichier <code>mon-jeu.html</code> dans votre éditeur ;</li><li>écrivez-y <code>&lt;canvas id="jeu" width="400" height="300"&gt;&lt;/canvas&gt;</code>, puis <code>&lt;script&gt;</code> ;</li><li>collez tout le code du dernier exercice, puis fermez avec <code>&lt;/script&gt;</code> ;</li><li>ouvrez le fichier dans le navigateur : il marche sans ce cours !</li></ol>
      <p>Ensuite, changez ce que vous voulez : le plan, les couleurs, le rebond, un deuxième niveau…</p></div>` },
    { type: "jeu", html: `<p>Le vrai barème, et le calcul du bonus de temps :</p>`,
      extraits: [{ fichier: "jeu.js", langage: "js", code: `const POINTS = { parBille: 1000, parSeconde: 20, parChute: 100 };\npoints: Math.round(Math.max(0, objectif - temps) * POINTS.parSeconde) },` }],
      suite: `<p>Vous l'avez déjà programmé, avec un objectif fixe de 30 secondes. Dans le vrai jeu, l'objectif est calculé à partir de la longueur du labyrinthe : 1,5 seconde par case du plus court chemin.</p>` },
    { type: "quiz", questions: [
      { question: "Pourquoi un état « pret » avant « enCours » ?", choix: ["Pour laisser le temps de charger", "Pour ne lancer le chrono qu'au premier mouvement", "Pour cacher la bille"], bonne: 1, explication: "Le joueur commence quand il veut." },
      { question: "temps += dt est exécuté…", choix: ["une fois par seconde", "une fois par partie", "à chaque image pendant la partie"], bonne: 2, explication: "Soixante petits morceaux de temps par seconde font bien une seconde." },
      { question: "Que doit faire recommencer() ?", choix: ["Remettre toutes les variables de la partie à leur valeur de départ", "Recharger la page", "Effacer le code"], bonne: 0, explication: "Si on en oublie une, un bug apparaît à la deuxième partie. C'est un grand classique !" },
    ] },
  ],
};
})();
