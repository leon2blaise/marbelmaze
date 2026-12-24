CHAPITRES[23] = {
  objectif: "Dernier chapitre, Iz : vérifier son code comme un professionnel, puis corriger un vrai bug du jeu.",
  etapes: [
    { type: "texte", html: `
      <h2>Et si je casse quelque chose ?</h2>
      <p>Vous ajoutez un niveau, et sans le vouloir vous abîmez le téléporteur. Comment le savoir ? Rejouer à tout, à chaque fois, prendrait des heures.</p>
      <p>On écrit donc des <strong>tests automatiques</strong> : de petits programmes qui utilisent le jeu et comparent le résultat avec ce qui était prévu. Depuis le début de ce cours, c'est ainsi que vos exercices sont corrigés !</p>` },
    { type: "exercice", id: "23-verifier", langage: "js", titre: "Un outil de test",
      consigne: `<p>Écrivez <code>verifier(ok, texte)</code>. Si <code>ok</code> est vrai, elle affiche <code>✓</code>, un espace, puis le texte. Sinon, <code>✗</code>, un espace, puis le texte.</p><p>Vous pouvez copier les signes d'ici.</p>`,
      depart: `function verifier(ok, texte) {\n  \n}\n\nverifier(2 + 2 === 4, "l'addition marche");\nverifier(2 + 2 === 5, "ce test doit échouer");`,
      indices: ["Un if / else avec deux console.log.", "console.log(`✓ ${texte}`);"],
      solution: "function verifier(ok, texte) {\n  if (ok) console.log(`✓ ${texte}`);\n  else console.log(`✗ ${texte}`);\n}\n\nverifier(2 + 2 === 4, \"l'addition marche\");\nverifier(2 + 2 === 5, \"ce test doit échouer\");",
      verifier: async ({ code, relancer }) => {
        const { sortie } = await relancer(code + `\nverifier(true, "essai A");\nverifier(false, "essai B");`);
        if (!sortie.includes("✓ essai A")) return "verifier(true, \"essai A\") devrait afficher « ✓ essai A ».";
        return sortie.includes("✗ essai B") ? null : "verifier(false, \"essai B\") devrait afficher « ✗ essai B ».";
      } },
    { type: "texte", html: `
      <h2>Choisir les bons tests</h2>
      <p>Un bon testeur cherche les cas pièges : zéro, une valeur négative, juste à la limite, une liste vide. C'est là que se cachent les bugs.</p>` },
    { type: "exercice", id: "23-reparer", langage: "js", titre: "Les tests ont parlé",
      consigne: `<p>Cette fonction donne la médaille selon le score. Deux tests échouent. Corrigez la fonction, <strong>sans toucher aux tests</strong>.</p>`,
      depart: "function medaille(points) {\n  if (points > 1000) return \"bronze\";\n  if (points > 2000) return \"argent\";\n  if (points > 3000) return \"or\";\n  return \"aucune\";\n}\n\nfunction verifier(ok, texte) {\n  console.log(`${ok ? \"✓\" : \"✗\"} ${texte}`);\n}\n\nverifier(medaille(500) === \"aucune\", \"500 points : aucune\");\nverifier(medaille(1500) === \"bronze\", \"1500 points : bronze\");\nverifier(medaille(3500) === \"or\", \"3500 points : or\");\nverifier(medaille(1000) === \"bronze\", \"1000 points tout juste : bronze\");",
      indices: ["Avec 3500 points, quelle est la première condition vraie ? Souvenez-vous du chapitre 3.", "Il faut commencer par la médaille la plus difficile.", "« Tout juste » : la limite est comprise, donc >= au lieu de >."],
      solution: "function medaille(points) {\n  if (points >= 3000) return \"or\";\n  if (points >= 2000) return \"argent\";\n  if (points >= 1000) return \"bronze\";\n  return \"aucune\";\n}\n\nfunction verifier(ok, texte) {\n  console.log(`${ok ? \"✓\" : \"✗\"} ${texte}`);\n}\n\nverifier(medaille(500) === \"aucune\", \"500 points : aucune\");\nverifier(medaille(1500) === \"bronze\", \"1500 points : bronze\");\nverifier(medaille(3500) === \"or\", \"3500 points : or\");\nverifier(medaille(1000) === \"bronze\", \"1000 points tout juste : bronze\");",
      attendus: { "medaille(500)": "aucune", "medaille(1500)": "bronze", "medaille(3500)": "or", "medaille(1000)": "bronze", "medaille(2500)": "argent", "medaille(2000)": "argent", "medaille(3000)": "or", "medaille(0)": "aucune" } },
    { type: "jeu", html: `<p>Dans <code>tests/parcours.html</code>, la fonction <code>verifier</code> est presque la vôtre. Et <code>tests/test.js</code> contrôle chaque niveau :</p>`,
      extraits: [{ fichier: "tests/parcours.html", langage: "js", code: "const verifier = (ok, texte) => { lignes.push((ok ? \"✓ \" : \"✗ \") + texte); if (!ok) echecs.push(texte); };" }, { fichier: "tests/test.js", langage: "js", code: "assert(zone.has(caseDe(n.arrivee)), `${n.nom} : l'arrivée est inaccessible`);\nassert.strictEqual(traversees, 0, `${traversees} traversées de mur`);" }],
      suite: `<p>Pour tout lancer, ouvrez un terminal dans le dossier du jeu et tapez <code>./tests/lancer.sh</code>.</p>
      <div class="mission"><h3>Mission finale : corrigez un vrai bug</h3>
      <p>Il y a un petit bug dans Marble Maze. Quand un niveau de la deuxième partie est verrouillé, sa carte dit « Termine d'abord le niveau 6 ». Or ce niveau s'appelle « Partie 2 · Niveau 1 » !</p>
      <ol><li>Il faut un deuxième niveau dans la partie 2 pour le voir : c'est celui de votre mission du chapitre 20 ;</li>
      <li>dans <code>jeu.js</code>, cherchez <code>Termine d'abord</code> ;</li>
      <li>le code affiche <code>n - 1</code>, le numéro dans la grande liste. Une fonction du même fichier donne le vrai nom d'un niveau : <code>nomNumero</code> ;</li>
      <li>corrigez, rechargez la page et regardez la carte ;</li><li>lancez les tests pour vérifier que rien d'autre n'a changé.</li></ol>
      <details><summary>Voir la correction</summary><p>Remplacez <code>\`🔒 Termine d'abord le niveau \${n - 1}\`</code> par <code>\`🔒 Termine d'abord : \${nomNumero(n - 1)}\`</code>. Une seule ligne, mais il fallait comprendre tout le reste pour la trouver.</p></details></div>` },
    { type: "quiz", questions: [
      { question: "À quoi servent les tests automatiques ?", choix: ["À rendre le jeu plus rapide", "À savoir tout de suite si un changement a cassé quelque chose", "À trouver des idées de niveaux"], bonne: 1, explication: "On les lance après chaque modification." },
      { question: "Quel cas est le plus utile à tester, pour une limite de 1000 points ?", choix: ["1000 tout juste", "500000", "1234"], bonne: 0, explication: "Les bugs aiment les limites : > ou >= ?" },
      { question: "Un test échoue après votre modification. Que faire en premier ?", choix: ["Supprimer le test", "Tout réécrire", "Lire son message pour comprendre ce qui a changé"], bonne: 2, explication: "Le test vous dit exactement quoi regarder." },
    ] },
    { type: "texte", html: `
      <h2>Félicitations, Iz !</h2>
      <p>Vous êtes parti de <code>console.log("La bille est prête")</code>, et vous savez maintenant lire, modifier et tester un vrai jeu. Quelques idées pour continuer :</p>
      <ul><li>un nouveau niveau avec un thème et des poissons ;</li><li>un son quand la bille touche un mur : <code>Physique.avancer</code> renvoie déjà la force du choc, et personne ne s'en sert encore ;</li><li>une bille d'une autre couleur, ou un bonus de votre invention.</li></ul>
      <p>Et si vous êtes bloqué : cherchez, essayez, lisez l'erreur, recommencez. C'est exactement ce que font les professionnels.</p>` },
  ],
};
