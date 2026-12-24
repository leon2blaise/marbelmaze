CHAPITRES[2] = {
  objectif: "À la fin de ce chapitre, Iz, vous saurez retenir une information, la modifier et calculer un score comme dans Marble Maze.",
  etapes: [
    { type: "texte", html: `
      <h2>Une boîte avec une étiquette</h2>
      <p>Pendant une partie, le jeu doit retenir des choses : combien de fois vous êtes tombé, où est la bille, à quelle vitesse elle roule. Il les range dans des <strong>variables</strong>.</p>
      <p>Une variable est une boîte avec une étiquette. On la crée avec <code>let</code>, on lui donne un nom, puis une valeur :</p>
      <pre class="exemple">let chutes = 0;</pre>
      <p>Ensuite, écrire <code>chutes</code> dans le programme revient à dire « ce qu'il y a dans la boîte chutes ». Pas de guillemets : c'est un nom, pas un texte.</p>` },
    { type: "essai", id: "2-essai-boite", langage: "js", code:
`let chutes = 0;
console.log(chutes);

chutes = 5;   // plus besoin de « let »
console.log(chutes);
console.log("chutes");`,
      suite: `<p>En JavaScript, <code>=</code> ne veut pas dire « est égal à » comme en maths. Il veut dire « <strong>range</strong> cette valeur dans la boîte ».</p>
        <div class="arduino"><h3>Vous connaissez Arduino ?</h3>
        <p>Là-bas, vous écrivez <code>int chutes = 0;</code> : vous annoncez le type de la valeur. En JavaScript, <code>let</code> suffit pour tout, nombres entiers, nombres à virgule ou textes. L'ordinateur reconnaît le type tout seul.</p></div>` },
    { type: "exercice", id: "2-vies", langage: "js", voir: ["vies"], titre: "Trois vies",
      consigne: `<p>Créez une variable <code>vies</code> qui vaut <code>3</code>, puis affichez-la avec <code>console.log</code>.</p>`,
      depart: `// Écrivez votre code ici\n`,
      indices: ["Prenez modèle sur : let chutes = 0;", "Pour l'afficher, mettez son nom entre les parenthèses, sans guillemets."],
      solution: `let vies = 3;\nconsole.log(vies);`,
      verifier: ({ valeurs, sortie }) => {
        if (valeurs.vies === undefined) return "Je ne trouve pas de variable nommée « vies ».";
        if (valeurs.vies === "3") return "Votre variable contient le texte \"3\". Pour un nombre, enlevez les guillemets.";
        if (valeurs.vies !== 3) return `« vies » vaut ${valeurs.vies}, elle devrait valoir 3.`;
        if (sortie.includes("vies")) return "Vous affichez le mot « vies ». Enlevez les guillemets pour afficher ce qu'il y a dans la boîte.";
        if (!sortie.includes("3")) return "La variable est bien créée. Il reste à l'afficher.";
        return null;
      } },
    { type: "texte", html: `
      <h2>Ce qui change, ce qui ne change pas</h2>
      <p>Certaines valeurs ne bougent jamais pendant la partie, comme la taille d'un trou. On les crée avec <code>const</code>, pour « constante » :</p>
      <pre class="exemple">const vitesseMax = 12;   // ne changera jamais
let vitesse = 0;         // changera tout le temps</pre>
      <p>Si vous essayez de modifier une constante, l'ordinateur refuse. C'est une protection : il vous évite de casser un réglage par accident. Choisissez <code>const</code> d'abord, et <code>let</code> seulement si la valeur doit changer.</p>
      <h2>Calculer</h2>
      <p>Les signes sont <code>+</code>, <code>-</code>, <code>*</code> pour multiplier et <code>/</code> pour diviser. Les multiplications passent avant les additions, comme en maths.</p>
      <p>Et voici la ligne la plus importante de tout jeu vidéo :</p>
      <pre class="exemple">x = x + 1;</pre>
      <p>En maths, ce serait impossible. Ici, l'ordinateur calcule d'abord la partie droite, avec l'ancienne valeur de <code>x</code>, puis range le résultat dans <code>x</code>. La boîte contient donc 1 de plus. C'est ainsi qu'une bille avance.</p>` },
    { type: "exercice", id: "2-avance", langage: "js", voir: ["x"], titre: "Faites avancer la bille",
      consigne: `<p>La bille est à la position <code>x</code>. À chaque image du jeu, elle avance de <code>vitesse</code>.</p>
        <p>Faites-la avancer <strong>deux fois</strong>, en affichant sa position après chaque déplacement. Vous devez voir <code>2</code>, <code>5</code>, puis <code>8</code>. Servez-vous de la variable <code>vitesse</code> : votre code doit marcher même si on change sa valeur.</p>`,
      depart: `let x = 2;\nconst vitesse = 3;\nconsole.log(x);\n\n// À vous : avancez, affichez, avancez, affichez\n`,
      indices: ["Avancer, c'est ranger dans x l'ancien x plus la vitesse.", "x = x + vitesse; puis console.log(x); et encore une fois les deux."],
      solution: `let x = 2;\nconst vitesse = 3;\nconsole.log(x);\n\nx = x + vitesse;\nconsole.log(x);\nx = x + vitesse;\nconsole.log(x);`,
      verifier: async ({ code, sortie, relancer }) => {
        if (sortie.length < 3) return `Je vois ${sortie.length} position${sortie.length > 1 ? "s" : ""} affichée${sortie.length > 1 ? "s" : ""}, il en faut 3.`;
        if (sortie.join() !== "2,5,8") return `J'attendais 2, 5, 8 et je lis ${sortie.join(", ")}.`;
        const autre = code.replace(/const\s+vitesse\s*=\s*3\b/, "const vitesse = 10");
        if (autre === code) return "Gardez la ligne « const vitesse = 3; » du départ.";
        if ((await relancer(autre)).sortie.join() !== "2,12,22") return "Le résultat est juste, mais quand je change la vitesse, il ne suit pas. Utilisez la variable « vitesse » dans votre calcul.";
        return null;
      } },
    { type: "texte", html: `
      <h2>Glisser une variable dans un texte</h2>
      <p>Pour afficher « Chutes : 4 », on mélange du texte et une variable. On entoure le texte avec des <strong>accents graves</strong> <code>\`</code> (touche <kbd>Alt Gr</kbd> + <kbd>7</kbd>, puis <kbd>Espace</kbd>) et on met la variable dans <code>\${ }</code> :</p>
      <pre class="exemple">let chutes = 4;
console.log(\`Chutes : \${chutes}\`);</pre>` },
    { type: "essai", id: "2-essai-texte", langage: "js", code:
`const joueur = "Zoé";
let chutes = 4;
console.log(\`\${joueur} est tombée \${chutes} fois\`);
console.log(\`Encore une, et ça fera \${chutes + 1}\`);`,
      suite: `<p>Vous pouvez même faire un calcul entre les accolades. Changez le nom et le nombre, puis relancez.</p>` },
    { type: "exercice", id: "2-score", langage: "js", voir: ["points"], titre: "Le vrai calcul des points",
      consigne: `<p>Dans Marble Maze, chaque bille arrivée rapporte <strong>1000 points</strong> et chaque chute en coûte <strong>100</strong>.</p>
        <ol><li>Créez une variable <code>points</code> qui calcule le score avec <code>billes</code> et <code>chutes</code> ;</li>
        <li>affichez exactement <code>Score : 2600 points</code>, en glissant la variable dans le texte.</li></ol>`,
      depart: `const billes = 3;\nconst chutes = 4;\n\n`,
      indices: ["Les billes rapportent billes * 1000. Il reste à enlever ce que coûtent les chutes.", "const points = billes * 1000 - chutes * 100;", "Pour l'affichage, utilisez des accents graves : `Score : ${points} points`"],
      solution: "const billes = 3;\nconst chutes = 4;\n\nconst points = billes * 1000 - chutes * 100;\nconsole.log(`Score : ${points} points`);",
      verifier: async ({ code, valeurs, sortie, relancer }) => {
        if (valeurs.points === undefined) return "Je ne trouve pas de variable nommée « points ».";
        if (valeurs.points !== 2600) return `« points » vaut ${valeurs.points}, je devrais trouver 2600.`;
        if (!sortie.length) return "Le calcul est bon ! Il reste à afficher le score.";
        if (!sortie.some(s => s.trim() === "Score : 2600 points")) return `Le calcul est bon. Le texte affiché doit être « Score : 2600 points », je lis « ${sortie[sortie.length - 1]} ».`;
        const autre = code.replace(/const\s+billes\s*=\s*3\b/, "const billes = 2").replace(/const\s+chutes\s*=\s*4\b/, "const chutes = 1");
        if (autre === code) return "Gardez les deux lignes du départ.";
        if (!(await relancer(autre)).sortie.some(s => s.trim() === "Score : 1900 points")) return "Ça marche pour cette partie. Mais avec 2 billes et 1 chute, le score affiché est faux : utilisez les variables, dans le calcul et dans le texte.";
        return null;
      } },
    { type: "jeu", html: `<p>Ces lignes viennent toutes de <code>jeu.js</code>, à des endroits différents :</p>`,
      extraits: [{ fichier: "jeu.js", langage: "js", code:
`const RAYON_TROU = 0.3;
const DUREE_BOUCHONS = 10;
chutes++;
morceaux.push(\`Chutes : \${chutes}\`);` }],
      suite: `<ul>
        <li>Les réglages du jeu sont des constantes. Leur nom est en majuscules pour qu'on les repère vite.</li>
        <li><code>chutes++</code> est un raccourci pour <code>chutes = chutes + 1</code>. Le jeu le fait chaque fois que vous tombez.</li>
        <li>La dernière ligne prépare le texte « Chutes : 4 » affiché en haut de l'écran.</li></ul>
        <div class="mission"><h3>Mission : modifiez le vrai jeu</h3>
        <ol><li>Ouvrez <code>jeu.js</code> dans votre éditeur et cherchez <code>const DUREE_BOUCHONS = 10</code> (<kbd>Ctrl</kbd> + <kbd>F</kbd>).</li>
        <li>Remplacez 10 par 30 et enregistrez.</li>
        <li><a href="../index.html#tutoriel" target="_blank">Lancez le tutoriel du jeu</a>, dirigez la bille avec les flèches et gagnez les bouchons dans le trou rose. Activez-les, puis regardez le compte à rebours en haut de l'écran.</li>
        <li>Le message dit toujours « pendant 10 s ». Savez-vous pourquoi ?</li></ol>
        <details><summary>Voir la réponse</summary><p>Dans ce message, le 10 est écrit à la main au lieu d'utiliser la constante. C'est exactement pour éviter ça qu'on se sert des variables !</p></details>
        <p>Quand vous avez fini, remettez 10 : le jeu a des tests automatiques qui vérifient cette durée.</p></div>` },
    { type: "quiz", questions: [
      { question: "Le nombre de chutes augmente pendant la partie. Comment créer la variable ?", choix: ["const chutes = 0;", "let chutes = 0;", `"chutes" = 0;`], bonne: 1,
        explication: "Sa valeur va changer, donc let. Avec const, la première chute provoquerait une erreur." },
      { question: "let x = 4; puis x = x + 2; Que contient x ?", choix: ["4", "Une erreur : c'est impossible", "6"], bonne: 2,
        explication: "L'ordinateur calcule 4 + 2, puis range 6 dans x." },
      { question: "Pourquoi écrire vitesse plutôt que 3 dans les calculs ?", choix: ["Pour changer la valeur à un seul endroit", "Parce que l'ordinateur calcule plus vite", "Parce que les nombres sont interdits"], bonne: 0,
        explication: "Un seul réglage à modifier, et tout le programme suit. En plus, le nom explique à quoi sert le nombre." },
    ] },
  ],
};
