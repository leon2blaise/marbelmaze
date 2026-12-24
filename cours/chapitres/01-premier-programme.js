CHAPITRES[1] = {
  objectif: "Bienvenue Iz ! À la fin de ce chapitre, vous saurez écrire une petite page web, donner des ordres à l'ordinateur et réparer un programme cassé.",
  etapes: [
    { type: "texte", html: `
      <h2>Un jeu, c'est une page web</h2>
      <p>Marble Maze s'ouvre dans un navigateur, comme n'importe quel site. Il est écrit avec trois langages, et chacun a son métier :</p>
      <dl class="metiers">
        <div><dt>HTML</dt><dd>pose les éléments : un titre, un bouton, la zone de jeu.</dd></div>
        <div><dt>CSS</dt><dd>les habille : couleurs, tailles, positions.</dd></div>
        <div><dt>JavaScript</dt><dd>les fait vivre : la bille roule, le chrono tourne.</dd></div>
      </dl>
      <p>Voici une page minuscule qui utilise les trois. Lancez-la, puis cliquez sur le bouton dans le résultat.</p>` },
    { type: "essai", id: "1-essai-page", langage: "html", code:
`<h1 id="titre">Mon jeu</h1>
<button id="bouton">Jouer</button>

<style>
  h1 { color: royalblue; }
</style>

<script>
  bouton.onclick = () => {
    titre.textContent = "C'est parti !";
  };
</script>`,
      suite: `<p>Changez <code>royalblue</code> en <code>crimson</code>, puis relancez. Vous ne pouvez rien casser : « Recommencer » remet le code de départ.</p>` },
    { type: "texte", html: `
      <h2>Les balises HTML</h2>
      <p>En HTML, on entoure chaque élément avec des <strong>balises</strong> : une qui ouvre, une qui ferme. Celle qui ferme a une barre <code>/</code>.</p>
      <pre class="exemple" data-langage="html">&lt;h1&gt;Un grand titre&lt;/h1&gt;
&lt;p&gt;Un paragraphe de texte.&lt;/p&gt;
&lt;button&gt;Un bouton&lt;/button&gt;</pre>` },
    { type: "exercice", id: "1-page", langage: "html", titre: "L'écran d'accueil",
      consigne: `<p>Iz, fabriquez l'accueil d'un jeu :</p>
        <ol><li>remplacez le titre par le nom de votre jeu ;</li>
        <li>ajoutez en dessous un paragraphe <code>&lt;p&gt;</code> qui explique le but ;</li>
        <li>ajoutez un bouton avec le texte <code>Jouer</code>.</li></ol>`,
      depart: `<h1>Titre à changer</h1>\n`,
      indices: ["Le paragraphe s'écrit comme le titre, avec p à la place de h1.", "Pour le bouton : <button>Jouer</button>"],
      solution: `<h1>La bille folle</h1>\n<p>Amène la bille jusqu'au trou jaune.</p>\n<button>Jouer</button>`,
      verifier: ({ page }) => {
        const lire = b => page.querySelector(b)?.textContent.trim();
        if (!lire("h1")) return "Je ne trouve plus de titre <h1> avec du texte.";
        if (lire("h1") === "Titre à changer") return "Choisissez un nom pour votre jeu à la place de « Titre à changer ».";
        if (!lire("p")) return "Il manque un paragraphe <p> avec du texte dedans.";
        if (!lire("button")) return "Il manque le bouton.";
        if (lire("button").toLowerCase() !== "jouer") return "Le bouton est là, mais son texte doit être « Jouer ».";
        return null;
      } },
    { type: "texte", html: `
      <h2>Donner un ordre en JavaScript</h2>
      <p>Un programme est une liste d'ordres, qu'on appelle des <strong>instructions</strong>. L'ordinateur les suit de haut en bas, une par une.</p>
      <p>Votre première instruction sera <code>console.log</code>. Elle affiche ce que vous mettez entre les parenthèses :</p>
      <pre class="exemple">console.log("La bille est prête");</pre>
      <ul>
        <li>Les <strong>guillemets</strong> entourent un texte. Un nombre s'écrit sans guillemets.</li>
        <li>Le <strong>point-virgule</strong> termine l'instruction, comme le point d'une phrase.</li>
        <li>Après <code>//</code>, c'est un <strong>commentaire</strong> : une note pour les humains, que l'ordinateur ignore.</li>
      </ul>
      <div class="arduino"><h3>Vous connaissez Arduino ?</h3>
      <p><code>console.log("Bonjour");</code> fait le même travail que <code>Serial.println("Bonjour");</code>. Les points-virgules et les commentaires <code>//</code> s'écrivent pareil. En revanche, pas besoin de <code>setup()</code> ni de <code>loop()</code> : le programme est lu une fois, de haut en bas.</p></div>` },
    { type: "essai", id: "1-essai-log", langage: "js", code:
`// Lancez ce programme, puis ajoutez une ligne à vous.
console.log("La bille est prête");
console.log(5 + 3);
console.log("5 + 3");`,
      suite: `<p>Regardez les deux dernières lignes. Sans guillemets, l'ordinateur calcule. Avec, il recopie le texte tel quel.</p>` },
    { type: "exercice", id: "1-compte", langage: "js", titre: "Le compte à rebours",
      consigne: `<p>Affichez le départ de la course, une ligne à la fois : <code>3</code>, <code>2</code>, <code>1</code>, puis <code>Partez !</code></p>`,
      depart: `console.log(3);\n`,
      indices: ["Il faut quatre console.log, dans l'ordre d'affichage.", "« Partez ! » est un texte : il lui faut des guillemets."],
      solution: `console.log(3);\nconsole.log(2);\nconsole.log(1);\nconsole.log("Partez !");`,
      verifier: ({ sortie }) => {
        const lu = sortie.map(s => s.trim());
        if (lu.length !== 4) return `Il faut 4 lignes affichées, j'en vois ${lu.length}.`;
        if (lu.slice(0, 3).join() !== "3,2,1") return "Les trois premières lignes doivent être 3, 2 puis 1.";
        if (!/^partez\s*!?$/i.test(lu[3])) return "La dernière ligne doit être « Partez ! ».";
        return null;
      } },
    { type: "texte", html: `
      <h2>Les erreurs sont normales</h2>
      <p>Tous les développeurs font des erreurs, tous les jours. Une erreur, on l'appelle un <strong>bug</strong>, et le navigateur vous aide à la trouver : il donne un <strong>numéro de ligne</strong>.</p>
      <p>Si cette ligne a l'air correcte, regardez aussi celle du dessus. Souvent, la faute est juste avant.</p>` },
    { type: "exercice", id: "1-bugs", langage: "js", titre: "Chasse aux bugs",
      consigne: `<p>Ce programme contient <strong>trois fautes</strong>. Lancez-le, lisez le message, corrigez, puis recommencez jusqu'à ce qu'il affiche ses trois lignes.</p>`,
      depart: `console.log("La bille roule);\nconsole.log("Elle évite un trou";\nconsol.log("Gagné !");`,
      indices: ["Ligne 1 : comptez les guillemets.", "Ligne 2 : une parenthèse ouverte doit être refermée, avant le point-virgule.", "Ligne 3 : comparez le premier mot avec celui des autres lignes."],
      solution: `console.log("La bille roule");\nconsole.log("Elle évite un trou");\nconsole.log("Gagné !");`,
      verifier: ({ sortie }) => sortie.join("|") === "La bille roule|Elle évite un trou|Gagné !" ? null
        : "Plus d'erreur, mais il faut garder les trois phrases d'origine, dans l'ordre." },
    { type: "jeu", html: `<p>Voici des lignes du fichier <code>index.html</code> de Marble Maze. Vous en connaissez déjà presque tout :</p>`,
      extraits: [{ fichier: "index.html", langage: "html", code:
`<title>Marble Maze</title>
<canvas id="jeu"></canvas>
<h2>Gagné !</h2>
<script src="physique.js"></script>
<script src="jeu.js"></script>
<script>Jeu.demarrer();</script>` }],
      suite: `<ul>
        <li><code>&lt;title&gt;</code> est le nom affiché dans l'onglet du navigateur.</li>
        <li><code>&lt;canvas&gt;</code> est la feuille blanche où le jeu dessine le labyrinthe et la bille.</li>
        <li><code>&lt;script src="…"&gt;</code> va chercher du JavaScript rangé dans un autre fichier.</li>
        <li><code>Jeu.demarrer();</code> est une instruction : c'est elle qui lance tout.</li></ul>` },
    { type: "quiz", questions: [
      { question: "Quel langage fait bouger la bille ?", choix: ["HTML", "CSS", "JavaScript"], bonne: 2,
        explication: "HTML pose les éléments, CSS les habille, JavaScript les fait vivre." },
      { question: `Qu'affiche console.log("2 + 2"); ?`, choix: ["2 + 2", "4", "Une erreur"], bonne: 0,
        explication: "Entre guillemets, c'est un texte : il est recopié sans être calculé." },
      { question: "Le navigateur signale une erreur ligne 8, mais elle vous semble correcte. Que faites-vous ?", choix: ["Je supprime la ligne 8", "Je regarde aussi la ligne 7", "Je réécris tout le programme"], bonne: 1,
        explication: "Un guillemet ou une parenthèse oubliés se remarquent souvent une ligne trop tard." },
    ] },
  ],
};
