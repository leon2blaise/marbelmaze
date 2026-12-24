CHAPITRES[21] = {
  objectif: "Du capteur jusqu'à la bille : comment la tablette sent-elle qu'on la penche ?",
  etapes: [
    { type: "texte", html: `
      <h2>L'accéléromètre</h2>
      <p>La tablette contient une puce minuscule, l'<strong>accéléromètre</strong>. Il mesure la gravité dans trois directions : x, y et z.</p>
      <ul><li>Tablette à plat : toute la gravité est sur z, soit 9,81 m/s². x et y valent 0.</li><li>Tablette penchée à droite : une partie de la gravité passe sur x. La bille roule !</li></ul>
      <div class="arduino"><h3>Vous connaissez Arduino ?</h3><p>C'est le même genre de composant que le module MPU-6050. Vous pourriez fabriquer votre propre manette à inclinaison.</p></div>
      <h2>Quelle part de la gravité ?</h2>
      <p>Si on penche d'un angle, la part qui fait rouler la bille est <code>9.81 * sinus(angle)</code>. À 0°, elle vaut 0. À 90°, elle vaut 9,81 : c'est la chute libre.</p>
      <p><code>Math.sin</code> attend des radians. Pour convertir des degrés : <code>degres * Math.PI / 180</code>.</p>` },
    { type: "exercice", id: "21-gravite", langage: "js", titre: "La force de la pente",
      consigne: `<p>Écrivez <code>pente(degres)</code>, qui renvoie la part de gravité qui fait rouler la bille, <strong>arrondie à deux chiffres</strong> après la virgule.</p><p>Pour arrondir : <code>Math.round(valeur * 100) / 100</code>.</p>`,
      depart: `function pente(degres) {\n  \n}\n\nconsole.log(pente(0));    // 0\nconsole.log(pente(45));   // 6.94\nconsole.log(pente(90));   // 9.81`,
      indices: ["D'abord la conversion : const radians = degres * Math.PI / 180;", "Puis 9.81 * Math.sin(radians), et enfin l'arrondi."],
      solution: `function pente(degres) {\n  const radians = degres * Math.PI / 180;\n  return Math.round(9.81 * Math.sin(radians) * 100) / 100;\n}\n\nconsole.log(pente(0));\nconsole.log(pente(45));\nconsole.log(pente(90));`,
      attendus: { "pente(0)": 0, "pente(45)": 6.94, "pente(90)": 9.81, "pente(10)": 1.7, "pente(-45)": -6.94 } },
    { type: "texte", html: `
      <h2>Un capteur n'est jamais parfait</h2>
      <p>Même posée sur une table, la tablette donne des valeurs comme 0,03 ou -0,05. On appelle cela du <strong>bruit</strong>. Sans précaution, la bille bougerait toute seule.</p>
      <p>La solution est une <strong>zone morte</strong> : en dessous d'un seuil, on fait comme si la tablette était à plat.</p>` },
    { type: "exercice", id: "21-zone", langage: "js", titre: "La zone morte",
      consigne: `<p>Écrivez <code>nettoyer(gx, gy)</code>. Si la force totale (Pythagore !) est plus petite que <code>ZONE_MORTE</code>, elle renvoie <code>{ x: 0, y: 0 }</code>. Sinon, elle renvoie <code>{ x: gx, y: gy }</code>.</p>`,
      depart: `const ZONE_MORTE = 0.12;\n\nfunction nettoyer(gx, gy) {\n  \n}\n\nconsole.log(nettoyer(0.03, -0.05));\nconsole.log(nettoyer(1.5, 0.2));`,
      indices: ["La force totale est Math.hypot(gx, gy).", "Ne testez pas gx et gy séparément : une petite pente dans les deux directions peut dépasser le seuil."],
      solution: `const ZONE_MORTE = 0.12;\n\nfunction nettoyer(gx, gy) {\n  if (Math.hypot(gx, gy) < ZONE_MORTE) return { x: 0, y: 0 };\n  return { x: gx, y: gy };\n}\n\nconsole.log(nettoyer(0.03, -0.05));\nconsole.log(nettoyer(1.5, 0.2));`,
      attendus: { "nettoyer(0.03, -0.05)": { x: 0, y: 0 }, "nettoyer(1.5, 0.2)": { x: 1.5, y: 0.2 }, "nettoyer(0.1, 0.1)": { x: 0.1, y: 0.1 }, "nettoyer(-2, 0.01)": { x: -2, y: 0.01 } } },
    { type: "texte", html: `
      <h2>Deux programmes qui se parlent</h2>
      <p>Le navigateur de la tablette ne donne pas accès au capteur. Marble Maze utilise donc une <strong>passerelle</strong> : un programme Python lit l'accéléromètre et répond au jeu.</p>
      <p>Pour se comprendre, ils s'envoient du texte au format <strong>JSON</strong>. Cela ressemble à un objet JavaScript, avec des guillemets autour des noms :</p>
      <pre class="exemple">{"ok": true, "gx": 1.5, "gy": -0.3}</pre>
      <p><code>JSON.parse(texte)</code> transforme ce texte en objet, et <code>JSON.stringify(objet)</code> fait l'inverse. Presque tous les sites et applications du monde se parlent ainsi.</p>` },
    { type: "exercice", id: "21-json", langage: "js", titre: "Lire un message",
      consigne: `<p>Lisez le <code>message</code>. Si <code>ok</code> est vrai, affichez <code>x = 1.5, y = -0.3</code>. Sinon, affichez <code>Erreur : </code> suivi de la propriété <code>error</code>.</p>`,
      depart: `const message = '{"ok":true,"gx":1.5,"gy":-0.3}';\n\n`,
      indices: ["const r = JSON.parse(message);", "if (r.ok) … else … : utilisez r.gx, r.gy et r.error."],
      solution: "const message = '{\"ok\":true,\"gx\":1.5,\"gy\":-0.3}';\n\nconst r = JSON.parse(message);\nif (r.ok) {\n  console.log(`x = ${r.gx}, y = ${r.gy}`);\n} else {\n  console.log(`Erreur : ${r.error}`);\n}",
      cas: [[{}, "x = 1.5, y = -0.3"], [{ message: '{"ok":true,"gx":0,"gy":2}' }, "x = 0, y = 2"], [{ message: '{"ok":false,"error":"capteur absent"}' }, "Erreur : capteur absent"]] },
    { type: "jeu", html: `<p>Dans <code>inclinaison.js</code>, le jeu pose la question 60 fois par seconde. Dans <code>physique.js</code>, on retrouve la zone morte :</p>`,
      extraits: [{ fichier: "inclinaison.js", langage: "js", code: `canal.postMessage(JSON.stringify({ op: "lire" })).then(texte => {\nconst r = JSON.parse(texte);\nif (r.ok) { etat.source = "capteur"; etat.gx = r.gx; etat.gy = r.gy;\nif (canal) setInterval(interroger, 1000 / 60);` }, { fichier: "physique.js", langage: "js", code: `if (Math.hypot(gx, gy) < REGLAGES.zoneMorte) { gx = 0; gy = 0; }` }],
      suite: `<ul><li><code>.then(…)</code> veut dire « quand la réponse arrivera, fais ceci ». Le jeu n'attend pas, il continue.</li><li>Une anecdote : sur cette tablette, le système inversait la gauche et la droite. Il a fallu la poser sur chaque bord et noter les mesures pour corriger. Vous trouverez cette correction dans <code>passerelle/marblemaze_passerelle.py</code>, sous le nom <code>MATRICES_CALIBREES</code>.</li></ul>` },
    { type: "quiz", questions: [
      { question: "Tablette à plat : que valent x et y ?", choix: ["9,81", "Environ 0", "1"], bonne: 1, explication: "Toute la gravité est dirigée vers la table, sur z." },
      { question: "À quoi sert la zone morte ?", choix: ["À ignorer le bruit du capteur", "À arrêter le jeu", "À économiser la batterie"], bonne: 0, explication: "Sans elle, la bille glisserait toute seule." },
      { question: "Que fait JSON.parse ?", choix: ["Elle envoie un message", "Elle vérifie l'orthographe", "Elle transforme un texte en objet"], bonne: 2, explication: "On peut ensuite écrire r.gx." },
    ] },
  ],
};
