// Exécute le code de l'élève à l'abri, et corrige les exercices.
const Moteur = (() => {
  const DELAI = 2000;          // ms : au-delà, on considère que le programme tourne en rond
  const LIGNES_MAX = 300;      // au-delà, on arrête un programme qui affiche sans fin

  // Placé devant le code de l'élève, sur UNE seule ligne : les numéros de ligne restent justes (à 1 près).
  const AVANT = `"use strict";(()=>{const envoyer=self.postMessage.bind(self);let n=0;`
    + `const t=v=>typeof v==="string"?v:typeof v==="object"&&v!==null?JSON.stringify(v):String(v);`
    + `for(const m of ["log","info","warn","error"])console[m]=(...a)=>{if(++n>${LIGNES_MAX})throw new Error("TROP_DE_LIGNES");envoyer({ligne:a.map(t).join(" ")});};`
    + `self.__fin=v=>envoyer({fin:v});})();\n`;

  // Lance du JavaScript dans un « worker » : une boucle sans fin ne bloque pas la page.
  // voir : noms des variables dont on veut la valeur à la fin.
  // Renvoie { sortie: [textes affichés], erreur: { message, ligne } ou null, valeurs: { nom: valeur } }.
  function executer(code, voir = []) {
    return new Promise(resolve => {
      const sortie = [];
      const apres = `\n;__fin({${voir.map(v => `${v}:typeof ${v}==="undefined"?undefined:${v}`).join(",")}})`;
      const adresse = URL.createObjectURL(new Blob([AVANT + code + apres], { type: "text/javascript" }));
      const ouvrier = new Worker(adresse);
      const finir = (erreur, valeurs = {}) => {
        clearTimeout(minuteur); ouvrier.terminate(); URL.revokeObjectURL(adresse);
        resolve({ sortie, erreur, valeurs });
      };
      const minuteur = setTimeout(() => finir({ message: "Ton programme ne s'arrête jamais : je l'ai coupé au bout de 2 secondes.", ligne: null }), DELAI);
      ouvrier.onmessage = ({ data }) => { if ("ligne" in data) sortie.push(data.ligne); else finir(null, data.fin); };
      ouvrier.onerror = e => {
        e.preventDefault();
        const derniere = code.split("\n").length;
        const { message, ligne } = e.message ? { message: e.message, ligne: e.lineno - 1 } : fauteDeSyntaxe(code);
        finir({ message: expliquer(message), ligne: ligne ? Math.max(1, Math.min(derniere, ligne)) : null });
      };
    });
  }

  // Firefox ne dit rien des fautes de syntaxe d'un worker : on relit le code ici, sans l'exécuter.
  function fauteDeSyntaxe(code) {
    const relire = texte => { try { new Function(texte); return null; } catch (e) { return e; } };
    const faute = relire(`"use strict";${code}`);
    if (!faute) return { message: "", ligne: null };
    // Décalage des numéros de ligne, mesuré avec une faute placée exprès ligne 1.
    return { message: String(faute), ligne: faute.lineNumber ? faute.lineNumber - relire("let a; let a;").lineNumber + 1 : null };
  }

  // Messages d'erreur du navigateur (Chrome et Firefox), expliqués en français.
  const ERREURS = [
    [/TROP_DE_LIGNES/, () => "Ton programme affiche sans fin : je l'ai arrêté."],
    [/ReferenceError: (?:Cannot access '(.+?)' before|can't access lexical declaration '(.+?)' before)/, m => `« ${m[1] || m[2]} » est utilisé avant d'être créé. Mets la ligne qui le crée plus haut.`],
    [/ReferenceError: (?:assignment to undeclared variable )?([\p{L}\w$]+)/u, m => `« ${m[1]} » est inconnu. Une faute de frappe, une variable pas encore créée, ou un texte sans guillemets ?`],
    [/Assignment to constant|invalid assignment to const/, () => "Tu essaies de changer une constante. Si la valeur doit changer, crée-la avec « let » au lieu de « const »."],
    [/already been declared|redeclaration of/, () => "Cette variable existe déjà. « let » et « const » servent une seule fois, à la création."],
    [/missing \) after argument/, () => "Il manque quelque chose : une parenthèse « ) », un guillemet, ou un signe entre deux morceaux."],
    [/Invalid or unexpected token|string literal|unterminated/i, () => "Un texte est mal fermé, ou il y a un caractère en trop. Chaque guillemet ouvert doit être refermé."],
    [/Unexpected end of input|expected expression, got end|missing \} /, () => "Le programme s'arrête trop tôt : une parenthèse ou une accolade n'est pas refermée."],
    [/is not a function/, () => "Tu appelles quelque chose qui n'est pas une fonction. Vérifie l'orthographe, majuscules comprises."],
    [/Missing initializer|missing = in const/, () => "Une constante doit recevoir sa valeur dès sa création : const nom = valeur;"],
    [/SyntaxError/, () => "L'ordinateur ne comprend pas cette ligne. Regarde les guillemets, les parenthèses et les signes, ici et juste au-dessus."],
  ];
  function expliquer(message) {
    for (const [motif, texte] of ERREURS) { const m = message.match(motif); if (m) return texte(m); }
    return message || "Erreur inconnue.";
  }

  // Corrige un exercice. Renvoie { reussi, message, resultat }.
  // « verifier » renvoie null quand tout est bon, sinon un conseil pour l'élève.
  async function corriger(exercice, code) {
    if (exercice.langage === "html") {
      const conseil = await exercice.verifier({ code, page: new DOMParser().parseFromString(code, "text/html") });
      return { reussi: !conseil, message: conseil, resultat: null };
    }
    const resultat = await executer(code, exercice.voir);
    if (resultat.erreur) return { reussi: false, message: null, resultat };
    const conseil = await exercice.verifier({ code, ...resultat, relancer: autre => executer(autre, exercice.voir) });
    return { reussi: !conseil, message: conseil, resultat };
  }

  return { executer, corriger, expliquer };
})();
