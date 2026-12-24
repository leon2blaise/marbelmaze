CHAPITRES[5] = {
  objectif: "Donner un nom à un morceau de programme pour s'en resservir : c'est l'outil principal de tout développeur.",
  etapes: [
    { type: "texte", html: `
      <h2>Une petite machine</h2>
      <p>Une <strong>fonction</strong> est une machine : on lui donne quelque chose, elle travaille, elle rend un résultat. Vous la construisez une fois et vous l'utilisez autant que vous voulez.</p>
      <pre class="exemple">function doubler(nombre) {
  return nombre * 2;
}

console.log(doubler(5));    // 10
console.log(doubler(21));   // 42</pre>
      <ul><li><code>doubler</code> est son nom ;</li>
      <li><code>nombre</code> est un <strong>paramètre</strong> : une variable qui reçoit ce qu'on donne à la machine ;</li>
      <li><code>return</code> rend le résultat et arrête la fonction.</li></ul>
      <p>Écrire la fonction ne l'exécute pas. Il faut l'<strong>appeler</strong>, avec son nom et des parenthèses.</p>
      <div class="arduino"><h3>Vous connaissez Arduino ?</h3><p>Là-bas, on écrit <code>int doubler(int nombre)</code>. Ici, le mot <code>function</code> remplace les types. Et <code>setup()</code> et <code>loop()</code> sont des fonctions, appelées par la carte.</p></div>` },
    { type: "essai", id: "5-essai", langage: "js", code:
`function saluer(prenom) {
  return \`Bonjour \${prenom} !\`;
}

console.log(saluer("Iz"));
console.log(saluer("la bille"));`, suite: `<p>Supprimez le mot <code>return</code> et relancez : la machine travaille, mais ne rend plus rien. JavaScript affiche alors <code>undefined</code>, « non défini ».</p>` },
    { type: "exercice", id: "5-points", langage: "js", titre: "Compter les points, version fonction",
      consigne: `<p>Reprenez le calcul du chapitre 2 : 1000 points par bille, moins 100 par chute. Mais le score ne doit <strong>jamais être négatif</strong> : dans ce cas, la fonction renvoie 0.</p>`,
      depart: `function calculerPoints(billes, chutes) {\n  \n}\n\nconsole.log(calculerPoints(3, 4));`,
      indices: ["Calculez d'abord le total dans une constante, à l'intérieur de la fonction.", "Si total est inférieur à 0, return 0. Sinon, return total."],
      solution: `function calculerPoints(billes, chutes) {\n  const total = billes * 1000 - chutes * 100;\n  if (total < 0) return 0;\n  return total;\n}\n\nconsole.log(calculerPoints(3, 4));`,
      attendus: { "calculerPoints(3, 4)": 2600, "calculerPoints(1, 0)": 1000, "calculerPoints(1, 15)": 0 } },
    { type: "texte", html: `
      <h2>Les machines déjà fournies</h2>
      <p>JavaScript contient des centaines de fonctions prêtes à l'emploi. En voici quatre utiles pour un jeu :</p>
      <ul><li><code>Math.floor(3.8)</code> donne 3 : l'arrondi en dessous ;</li>
      <li><code>Math.max(2, 7)</code> donne 7 et <code>Math.min(2, 7)</code> donne 2 ;</li>
      <li><code>Math.hypot(3, 4)</code> donne 5 : la longueur du grand côté d'un triangle rectangle, selon Pythagore ;</li>
      <li><code>String(5).padStart(2, "0")</code> donne <code>"05"</code> : le texte est complété à gauche.</li></ul>
      <p>Enfin, <code>%</code> donne le <strong>reste</strong> d'une division : <code>65 % 60</code> vaut 5.</p>` },
    { type: "exercice", id: "5-formater", langage: "js", titre: "Afficher un chrono",
      consigne: `<p>Écrivez <code>formater(secondes)</code>, qui transforme <code>65</code> en <code>"1:05"</code> : les minutes, deux points, puis les secondes sur deux chiffres.</p>`,
      depart: `function formater(secondes) {\n  \n}\n\nconsole.log(formater(65));`,
      indices: ["Les minutes : Math.floor(secondes / 60). Les secondes qui restent : secondes % 60.", "Pour les deux chiffres : String(reste).padStart(2, \"0\")", "return `${minutes}:${String(reste).padStart(2, \"0\")}`;"],
      solution: "function formater(secondes) {\n  const minutes = Math.floor(secondes / 60);\n  const reste = secondes % 60;\n  return `${minutes}:${String(reste).padStart(2, \"0\")}`;\n}\n\nconsole.log(formater(65));",
      attendus: { "formater(65)": "1:05", "formater(9)": "0:09", "formater(130)": "2:10", "formater(60)": "1:00" } },
    { type: "texte", html: `
      <h2>Mesurer une distance</h2>
      <p>La bille est en (x, y), le trou en (trouX, trouY). L'écart horizontal et l'écart vertical forment les deux petits côtés d'un triangle rectangle. La distance est le grand côté :</p>
      <pre class="exemple">Math.hypot(x - trouX, y - trouY)</pre>
      <p>Cette petite formule sert partout dans Marble Maze : trous, poissons, araignées, étoiles.</p>` },
    { type: "exercice", id: "5-trou", langage: "js", titre: "Dans le trou ?",
      consigne: `<p>Écrivez <code>dansLeTrou(x, y, trouX, trouY, rayon)</code>. Elle renvoie <code>true</code> si la bille est à une distance du trou plus petite que <code>rayon</code>, sinon <code>false</code>.</p>`,
      depart: `function dansLeTrou(x, y, trouX, trouY, rayon) {\n  \n}\n\nconsole.log(dansLeTrou(2, 2, 2.1, 2, 0.3));   // true\nconsole.log(dansLeTrou(2, 2, 5, 6, 0.3));     // false`,
      indices: ["Une comparaison donne déjà true ou false : on peut la renvoyer directement.", "return Math.hypot(x - trouX, y - trouY) < rayon;"],
      solution: `function dansLeTrou(x, y, trouX, trouY, rayon) {\n  return Math.hypot(x - trouX, y - trouY) < rayon;\n}\n\nconsole.log(dansLeTrou(2, 2, 2.1, 2, 0.3));\nconsole.log(dansLeTrou(2, 2, 5, 6, 0.3));`,
      attendus: { "dansLeTrou(2, 2, 2.1, 2, 0.3)": true, "dansLeTrou(2, 2, 5, 6, 0.3)": false, "dansLeTrou(0, 0, 3, 4, 5.1)": true, "dansLeTrou(0, 0, 3, 4, 4.9)": false, "dansLeTrou(5, 1, 1, 1, 1)": false } },
    { type: "jeu", html: `<p>Iz, vous venez d'écrire presque mot pour mot deux fonctions du vrai jeu. Comparez :</p>`,
      extraits: [{ fichier: "physique.js", langage: "js", code: `function dansLeTrou(bille, trou, rayonTrou) {\n  return Math.hypot(bille.x - trou.x, bille.y - trou.y) < rayonTrou - bille.rayon * 0.3;\n}` },
        { fichier: "jeu.js", langage: "js", code: "function formater(s) {\n  const m = Math.floor(s / 60), r = s - 60 * m;\n  return `${String(m).padStart(2, \"0\")}:${r.toFixed(1).padStart(4, \"0\")}`;\n}" }],
      suite: `<p>Il existe aussi une écriture courte, la <strong>fonction fléchée</strong>. <code>const doubler = n =&gt; n * 2;</code> fait la même chose que <code>function doubler(n) { return n * 2; }</code>. Le jeu utilise les deux.</p>` },
    { type: "quiz", questions: [
      { question: "À quoi sert return ?", choix: ["À recommencer la fonction", "À afficher à l'écran", "À rendre le résultat à celui qui a appelé"], bonne: 2, explication: "console.log montre à l'humain, return donne au programme." },
      { question: "function f(a) { return a + 1; } : que vaut f(f(3)) ?", choix: ["5", "4", "Une erreur"], bonne: 0, explication: "f(3) donne 4, puis f(4) donne 5. Le résultat d'une machine peut entrer dans une autre." },
      { question: "Combien vaut 130 % 60 ?", choix: ["2", "10", "78"], bonne: 1, explication: "130, c'est 2 fois 60 et il reste 10." },
    ] },
  ],
};
