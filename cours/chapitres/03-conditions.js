CHAPITRES[3] = {
  objectif: "Iz, votre programme va maintenant prendre des décisions : tomber ou rouler, gagner ou continuer.",
  etapes: [
    { type: "texte", html: `
      <h2>Si… alors… sinon…</h2>
      <p>Un jeu passe son temps à se poser des questions. La bille est-elle au-dessus d'un trou ? Reste-t-il des vies ? Est-ce un nouveau record ? En JavaScript, on pose une question avec <code>if</code> (« si » en anglais) :</p>
      <pre class="exemple">if (vies === 0) {
  console.log("Game over");
} else {
  console.log("On continue");
}</pre>
      <p>La question est entre les parenthèses. Si la réponse est oui, l'ordinateur exécute le premier bloc entre accolades. Sinon, il exécute celui qui suit <code>else</code>.</p>
      <h2>Comparer</h2>
      <ul>
        <li><code>a === b</code> : égaux ? Avec <strong>trois</strong> signes égal, car un seul sert à ranger une valeur.</li>
        <li><code>a !== b</code> : différents ?</li>
        <li><code>a &lt; b</code>, <code>a &gt; b</code> : plus petit, plus grand ?</li>
        <li><code>a &lt;= b</code>, <code>a &gt;= b</code> : pareil, égalité comprise.</li>
      </ul>
      <p>Une comparaison donne toujours <code>true</code> (vrai) ou <code>false</code> (faux). On appelle cela un <strong>booléen</strong>.</p>
      <div class="arduino"><h3>Vous connaissez Arduino ?</h3>
      <p><code>if</code> et <code>else</code> s'écrivent exactement pareil. La différence est dans l'égalité : <code>==</code> là-bas, <code>===</code> ici.</p></div>` },
    { type: "essai", id: "3-essai", langage: "js", code:
`const vitesse = 9;
console.log(vitesse > 5);
console.log(vitesse === 12);

if (vitesse > 5) {
  console.log("Attention, ça va vite !");
}`, suite: `<p>Mettez la vitesse à 3 et relancez. Le <code>else</code> n'est pas obligatoire : sans lui, il ne se passe rien quand la réponse est non.</p>` },
    { type: "exercice", id: "3-vies", langage: "js", titre: "Encore une chance ?",
      consigne: `<p>Affichez <code>Game over</code> s'il ne reste aucune vie, sinon <code>Encore une chance</code>.</p><p>Je vais essayer votre programme avec plusieurs nombres de vies.</p>`,
      depart: `let vies = 0;\n\n`,
      indices: ["La question à poser : vies === 0", "Il faut un bloc if { … } suivi d'un bloc else { … }."],
      solution: `let vies = 0;\n\nif (vies === 0) {\n  console.log("Game over");\n} else {\n  console.log("Encore une chance");\n}`,
      cas: [[{}, "Game over"], [{ vies: 2 }, "Encore une chance"], [{ vies: 1 }, "Encore une chance"]] },
    { type: "texte", html: `
      <h2>Plusieurs possibilités</h2>
      <p>On peut enchaîner les questions avec <code>else if</code>. L'ordinateur s'arrête à la <strong>première</strong> qui est vraie, donc l'ordre compte :</p>
      <pre class="exemple">if (points > 3000) {
  console.log("Champion");
} else if (points > 1000) {
  console.log("Pas mal");
} else {
  console.log("À retenter");
}</pre>` },
    { type: "exercice", id: "3-medailles", langage: "js", titre: "Les médailles",
      consigne: `<p>Selon le temps, en secondes, affichez :</p><ul><li><code>Or</code> en dessous de 20 ;</li><li><code>Argent</code> à partir de 20 et en dessous de 40 ;</li><li><code>Bronze</code> à partir de 40.</li></ul>`,
      depart: `const temps = 25;\n\n`,
      indices: ["Commencez par la question la plus exigeante : temps < 20.", "La deuxième question peut être simplement temps < 40 : si on y arrive, c'est que le temps n'est pas sous 20."],
      solution: `const temps = 25;\n\nif (temps < 20) {\n  console.log("Or");\n} else if (temps < 40) {\n  console.log("Argent");\n} else {\n  console.log("Bronze");\n}`,
      cas: [[{}, "Argent"], [{ temps: 12 }, "Or"], [{ temps: 20 }, "Argent"], [{ temps: 40 }, "Bronze"], [{ temps: 90 }, "Bronze"]] },
    { type: "texte", html: `
      <h2>Combiner deux questions</h2>
      <ul><li><code>&amp;&amp;</code> veut dire <strong>et</strong> : les deux doivent être vraies.</li>
      <li><code>||</code> veut dire <strong>ou</strong> : une seule suffit.</li>
      <li><code>!</code> veut dire <strong>non</strong> : <code>!bouchons</code> est vrai quand il n'y a pas de bouchons.</li></ul>
      <p>Le signe <code>|</code> s'obtient avec <kbd>Alt Gr</kbd> + <kbd>6</kbd>, et <code>&amp;</code> avec la touche <kbd>1</kbd>.</p>` },
    { type: "exercice", id: "3-trou", langage: "js", titre: "Tombera, tombera pas ?",
      consigne: `<p>La bille tombe si elle est assez près du centre du trou (<code>distance</code> plus petite que <code>rayonTrou</code>) <strong>et</strong> si les bouchons ne sont pas actifs.</p><p>Affichez <code>Tombée</code> ou <code>Elle roule</code>.</p>`,
      depart: `const distance = 0.1;\nconst rayonTrou = 0.3;\nlet bouchons = false;\n\n`,
      indices: ["Il y a deux questions à relier avec &&.", "« Pas de bouchons » s'écrit !bouchons.", "if (distance < rayonTrou && !bouchons) { … }"],
      solution: `const distance = 0.1;\nconst rayonTrou = 0.3;\nlet bouchons = false;\n\nif (distance < rayonTrou && !bouchons) {\n  console.log("Tombée");\n} else {\n  console.log("Elle roule");\n}`,
      cas: [[{}, "Tombée"], [{ bouchons: true }, "Elle roule"], [{ distance: 0.8 }, "Elle roule"], [{ distance: 0.8, bouchons: true }, "Elle roule"]] },
    { type: "jeu", html: `<p>Trois décisions prises par Marble Maze :</p>`,
      extraits: [{ fichier: "jeu.js", langage: "js", code: `if (ancien === null || t < ancien) ecrireRecord(n, t);` },
        { fichier: "physique.js", langage: "js", code: `if (d >= b.rayon) return 0;\nif (vn >= 0) return 0;` }],
      suite: `<ul><li>La première enregistre le record s'il n'y en avait pas encore (<code>null</code> veut dire « rien ») <strong>ou</strong> si le nouveau temps est meilleur.</li>
        <li>Les deux autres servent aux collisions : si la bille est trop loin du mur, ou si elle s'en éloigne déjà, il n'y a rien à faire. Vous les écrirez vous-même au chapitre 14.</li>
        <li>Quand le bloc ne contient qu'une instruction, on peut se passer des accolades.</li></ul>` },
    { type: "quiz", questions: [
      { question: "Quelle ligne vérifie que vies vaut 3 ?", choix: ["if (vies = 3)", "if (vies === 3)", "if vies 3"], bonne: 1, explication: "Un seul = rangerait 3 dans la variable. Pour comparer, il en faut trois." },
      { question: "Avec a = 5 : que vaut a > 2 && a < 4 ?", choix: ["false", "true", "5"], bonne: 0, explication: "5 est bien plus grand que 2, mais pas plus petit que 4. Avec « et », il faut les deux." },
      { question: "Dans une suite de if / else if, combien de blocs sont exécutés au maximum ?", choix: ["Tous ceux qui sont vrais", "Deux", "Un seul"], bonne: 2, explication: "L'ordinateur s'arrête au premier qui est vrai." },
    ] },
  ],
};
