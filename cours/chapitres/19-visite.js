CHAPITRES[19] = {
  objectif: "Iz, vous êtes prêt pour le vrai code. Voici le plan de la maison.",
  etapes: [
    { type: "texte", html: `
      <h2>Qui fait quoi ?</h2>
      <dl class="metiers">
        <div><dt>index.html</dt><dd>la page : le canvas, les boutons, le menu, et les couleurs en CSS.</dd></div>
        <div><dt>niveaux.js</dt><dd>les plans des labyrinthes, et <code>lireNiveau</code> qui les transforme.</dd></div>
        <div><dt>physique.js</dt><dd>la bille : mouvement, collisions, chute. Aucun dessin.</dd></div>
        <div><dt>fonderie.js</dt><dd>les règles du boss de la deuxième partie : la lave et le bras mécanique. Aucun dessin non plus.</dd></div>
        <div><dt>inclinaison.js</dt><dd>d'où vient la pente : capteur, doigt ou clavier.</dd></div>
        <div><dt>jeu.js</dt><dd>le chef d'orchestre : règles, bonus, ennemis, points, dessin.</dd></div>
        <div><dt>passerelle/</dt><dd>un programme Python qui lit le capteur de la tablette.</dd></div>
        <div><dt>tests/</dt><dd>des programmes qui vérifient que le jeu marche.</dd></div>
      </dl>
      <p>Chaque fichier a un seul métier. Pour changer le rebond, on sait tout de suite qu'il faut ouvrir <code>physique.js</code>.</p>
      <h2>Le trajet d'une image</h2>
      <p>Soixante fois par seconde, dans <code>jeu.js</code> :</p>
      <ol><li><code>boucle</code> appelle <code>etape</code> ;</li><li><code>etape</code> lit l'inclinaison, puis appelle <code>Physique.avancer</code> ;</li><li><code>verifierTrous</code> regarde si la bille tombe, gagne ou entre dans une salle bonus ;</li><li><code>dessiner</code> repeint tout.</li></ol>
      <p>C'est exactement l'organisation de votre mini-jeu.</p>` },
    { type: "exercice", id: "19-tresor", langage: "js", voir: ["rayonBille", "tailleHof", "dureeInvincible", "margeCadre"], titre: "La chasse au trésor",
      consigne: `<p>Ouvrez les fichiers du jeu dans votre éditeur et trouvez ces quatre valeurs. Un développeur passe beaucoup de temps à <strong>chercher</strong> : <kbd>Ctrl</kbd> + <kbd>F</kbd> est votre ami.</p>
        <ol><li>le <code>rayon</code> de la bille, dans <code>physique.js</code> ;</li><li>la taille du hall of fame, dans <code>jeu.js</code> ;</li><li>la durée de l'invincibilité, dans <code>jeu.js</code> ;</li><li>la <code>MARGE</code> autour du labyrinthe, en cases, dans <code>jeu.js</code>.</li></ol>`,
      depart: `const rayonBille = 0;\nconst tailleHof = 0;\nconst dureeInvincible = 0;\nconst margeCadre = 0;\n`,
      indices: ["Les réglages de la bille sont tout en haut de physique.js, dans REGLAGES.", "Dans jeu.js, cherchez TAILLE_HOF, puis DUREE_INVINCIBLE.", "Cherchez « const MARGE »."],
      solution: `const rayonBille = 0.17;\nconst tailleHof = 10;\nconst dureeInvincible = 12;\nconst margeCadre = 0.35;\n`,
      verifier: ({ valeurs: v }) => {
        for (const [nom, bon, quoi] of [["rayonBille", 0.17, "le rayon de la bille"], ["tailleHof", 10, "la taille du hall of fame"], ["dureeInvincible", 12, "la durée de l'invincibilité"], ["margeCadre", 0.35, "la marge"]])
          if (v[nom] !== bon) return `Il reste à trouver ${quoi} (${nom}).`;
        return null;
      } },
    { type: "texte", html: `
      <h2>Une boîte fermée : le module</h2>
      <p>Tous les fichiers du jeu ont une forme étrange :</p>
      <pre class="exemple">const Physique = (() => {
  const REGLAGES = { … };          // caché à l'intérieur
  function avancer(…) { … }
  function collision(…) { … }
  return { avancer };              // la seule chose visible de dehors
})();</pre>
      <p>C'est une fonction fléchée, appelée <strong>tout de suite</strong> par les <code>()</code> de la fin. Ce qu'elle contient reste privé. Elle ne donne que ce qui suit <code>return</code>.</p>
      <p>Pourquoi ? Pour que <code>physique.js</code> et <code>jeu.js</code> puissent avoir chacun une variable <code>n</code> ou <code>x</code> sans se gêner. Comme une télécommande : vous voyez les boutons, pas les fils.</p>` },
    { type: "exercice", id: "19-module", langage: "js", titre: "Votre premier module",
      consigne: `<p>Complétez le module <code>Compteur</code> : <code>ajouter()</code> augmente <code>chutes</code> de 1, et <code>lire()</code> renvoie sa valeur. La variable <code>chutes</code> reste privée.</p>`,
      depart: `const Compteur = (() => {\n  let chutes = 0;\n\n  return {  };\n})();\n\nCompteur.ajouter();\nCompteur.ajouter();\nconsole.log(Compteur.lire());   // 2`,
      indices: ["Écrivez deux fonctions avant le return, à l'intérieur du module.", "Puis : return { ajouter, lire };"],
      solution: `const Compteur = (() => {\n  let chutes = 0;\n  function ajouter() { chutes++; }\n  function lire() { return chutes; }\n\n  return { ajouter, lire };\n})();\n\nCompteur.ajouter();\nCompteur.ajouter();\nconsole.log(Compteur.lire());`,
      voir: ["[Compteur.lire(), Compteur.ajouter(), Compteur.lire()].filter(n => typeof n === 'number').slice(-1)[0] - Compteur.lire()", "'chutes' in Compteur"],
      verifier: async ({ code, relancer, valeurs, sortie }) => {
        if (sortie[0] !== "2") return `J'attendais 2, et je lis « ${sortie[0] ?? "rien"} ».`;
        if (valeurs["'chutes' in Compteur"]) return "La variable chutes est visible de l'extérieur : ne la mettez pas dans le return.";
        const plus = await relancer(code + "\nfor (let i = 0; i < 5; i++) Compteur.ajouter();\nconsole.log(Compteur.lire());");
        return plus.sortie.at(-1) === "7" ? null : "Après 5 ajouts de plus, lire() devrait donner 7.";
      } },
    { type: "jeu", html: `<p>La porte de sortie de deux modules, et la toute première ligne exécutée :</p>`,
      extraits: [{ fichier: "physique.js", langage: "js", code: `return { REGLAGES, creerBille, avancer, dansLeTrou, entreBilles };` }, { fichier: "jeu.js", langage: "js", code: `const TAILLE_HOF = 10;\nconst MARGE = 0.35;\nreturn { demarrer, pourTests };` }, { fichier: "index.html", langage: "html", code: `<script>Jeu.demarrer();</script>` }],
      suite: `<p>Remarquez <code>pourTests</code> : une petite porte réservée aux tests automatiques, qui peuvent ainsi poser la bille où ils veulent. On en parle au chapitre 23.</p>` },
    { type: "quiz", questions: [
      { question: "La bille rebondit trop. Quel fichier ouvrir ?", choix: ["niveaux.js", "physique.js", "index.html"], bonne: 1, explication: "Le réglage « rebond » est dans REGLAGES." },
      { question: "Que voit-on d'un module depuis l'extérieur ?", choix: ["Seulement ce qu'il renvoie", "Toutes ses variables", "Rien du tout"], bonne: 0, explication: "Le reste est privé." },
      { question: "Que fait lireNiveau ?", choix: ["Elle dessine le niveau", "Elle enregistre le record", "Elle transforme le plan en murs, trous, départ et arrivée"], bonne: 2, explication: "Comme votre fonction lirePlan." },
    ] },
  ],
};
