// Exécute le code d'Iz à l'abri, dans un « worker », et corrige les exercices.
// Trois façons de lancer un programme :
//   executer : JavaScript simple, on récupère ce qu'il affiche ;
//   simuler  : programme avec canvas, en accéléré et sans écran, pour le corriger image par image ;
//   jouer    : le même programme, en direct dans la page.
const Moteur = (() => {
  const DELAI = 2000;          // ms : au-delà, on considère que le programme tourne en rond
  const LARGEUR = 400, HAUTEUR = 300;

  // Installé dans le worker avant le code d'Iz. Attention : il est recopié sur UNE seule ligne
  // (pour que les numéros de ligne restent justes) : pas de commentaire « // » dedans.
  function outillage(o) {
    const envoyer = self.postMessage.bind(self);
    let affichees = 0;
    const enTexte = v => typeof v === "string" ? v : typeof v === "object" && v !== null ? JSON.stringify(v) : String(v);
    for (const m of ["log", "info", "warn", "error"]) console[m] = (...a) => {
      if (++affichees > 300) throw new Error("TROP_DE_LIGNES");
      envoyer({ ligne: a.map(enTexte).join(" ") });
    };
    const copier = v => { try { return typeof v === "function" ? "fonction" : structuredClone(v); } catch { return undefined; } };
    self.__lire = lectures => Object.fromEntries(Object.entries(lectures).map(([k, f]) => { try { return [k, copier(f())]; } catch { return [k, undefined]; } }));
    self.__fin = valeurs => envoyer({ fin: valeurs });
    if (o.mode === "js") return;

    const ecouteurs = { keydown: [], keyup: [] };
    const ecouter = (type, f) => { if (ecouteurs[type]) ecouteurs[type].push(f); };
    const appuyer = (type, key) => { for (const f of ecouteurs[type]) f({ type, key, code: key, repeat: false, preventDefault() {}, stopPropagation() {} }); };
    let attente = [];
    const suivantes = t => { const liste = attente; attente = []; for (const f of liste) f(t); return liste.length; };
    const vraie = self.requestAnimationFrame ? self.requestAnimationFrame.bind(self) : f => setTimeout(() => f(performance.now()), 16);
    self.requestAnimationFrame = f => attente.push(f);
    self.addEventListener = ecouter;
    self.window = self;
    let canvas;
    self.document = { getElementById: () => canvas, querySelector: () => canvas, addEventListener: ecouter };

    if (o.mode === "jouer") {
      canvas = new OffscreenCanvas(o.largeur, o.hauteur);
      canvas.addEventListener = ecouter;
      self.onmessage = ({ data }) => appuyer(data.type, data.key);
      const montrer = () => createImageBitmap(canvas).then(image => envoyer({ image }, [image]));
      const tic = t => { if (suivantes(t)) montrer(); vraie(tic); };
      self.__fin = () => { montrer(); vraie(tic); };
      setInterval(() => envoyer({ vivant: true }), 400);
      return;
    }

    let horloge = 1000, appels = [];
    Object.defineProperty(performance, "now", { value: () => horloge });
    canvas = { width: o.largeur, height: o.hauteur, addEventListener: ecouter, getContext: () => ctx };
    const ctx = new Proxy({ fillStyle: "#000000", strokeStyle: "#000000", lineWidth: 1, canvas }, {
      get: (c, p) => p in c ? c[p] : (...args) => {
        if (appels.length > 5000) throw new Error("TROP_DE_LIGNES");
        appels.push({ nom: p, args: args.map(a => typeof a === "object" ? null : a), couleur: typeof c.fillStyle === "string" ? c.fillStyle : "dégradé" });
        if (String(p).endsWith("Gradient")) return { addColorStop() {} };
        if (p === "measureText") return { width: 0 };
      },
      set: (c, p, v) => { c[p] = v; return true; },
    });
    self.__simuler = lectures => {
      const images = [{ appels, valeurs: self.__lire(lectures) }];
      for (let i = 1; i <= o.images; i++) {
        for (const t of o.touches) if (t.image === i) appuyer(t.type, t.key);
        appels = []; horloge += 1000 / o.cadence;
        suivantes(horloge);
        images.push({ appels, valeurs: self.__lire(lectures) });
      }
      envoyer({ fin: images[images.length - 1].valeurs, images });
    };
  }

  function creerOuvrier(options, code, fin) {
    const avant = `"use strict";(${outillage.toString().replace(/\n\s*/g, " ")})(${JSON.stringify(options)});\n`;
    const adresse = URL.createObjectURL(new Blob([avant + code + fin], { type: "text/javascript" }));
    return { ouvrier: new Worker(adresse), liberer: () => URL.revokeObjectURL(adresse) };
  }
  // voir : noms de variables ou petites expressions, relus à la fin (et à chaque image d'une simulation).
  const lectures = voir => `{${voir.map(v => `${JSON.stringify(v)}:()=>(${v})`).join(",")}}`;

  function decrire(e, code) {
    const { message, ligne } = e.message ? { message: e.message, ligne: e.lineno - 1 } : fauteDeSyntaxe(code);
    return { message: expliquer(message), ligne: ligne ? Math.max(1, Math.min(code.split("\n").length, ligne)) : null };
  }

  function lancer(options, code, fin) {
    return new Promise(resolve => {
      const sortie = [], { ouvrier, liberer } = creerOuvrier(options, code, fin);
      const finir = (erreur, valeurs = {}, images = []) => { clearTimeout(minuteur); ouvrier.terminate(); liberer(); resolve({ sortie, erreur, valeurs, images }); };
      const minuteur = setTimeout(() => finir({ message: "Votre programme ne s'arrête jamais : je l'ai coupé au bout de 2 secondes.", ligne: null }), DELAI);
      ouvrier.onmessage = ({ data }) => { if ("ligne" in data) sortie.push(data.ligne); else finir(null, data.fin, data.images); };
      ouvrier.onerror = e => { e.preventDefault(); finir(decrire(e, code)); };
    });
  }

  // Renvoie { sortie: [textes affichés], erreur: { message, ligne } ou null, valeurs: { expression: valeur } }.
  const executer = (code, voir = []) => lancer({ mode: "js" }, code, `\n;__fin(__lire(${lectures(voir)}))`);

  // Comme executer, avec en plus images[i] = { appels au canvas, valeurs } ; images[0] : avant la première image animée.
  // touches : [{ image, type: "keydown" | "keyup", key }].
  function simuler(code, { voir = [], images = 60, cadence = 60, touches = [] } = {}) {
    return lancer({ mode: "simuler", largeur: LARGEUR, hauteur: HAUTEUR, images, cadence, touches }, code, `\n;__simuler(${lectures(voir)})`);
  }

  // En direct : dessine dans « canvas » jusqu'à arreter().
  function jouer(code, canvas, { surLigne, surErreur }) {
    canvas.width = LARGEUR; canvas.height = HAUTEUR;
    const ctx = canvas.getContext("2d");
    let ouvrier, liberer, dernier = performance.now();
    const arreter = () => { clearInterval(garde); ouvrier?.terminate(); liberer?.(); };
    const garde = setInterval(() => {
      if (document.hidden) { dernier = performance.now(); return; }
      if (performance.now() - dernier > 3000) { arreter(); surErreur({ message: "Votre programme tourne en rond : je l'ai arrêté.", ligne: null }); }
    }, 500);
    ({ ouvrier, liberer } = creerOuvrier({ mode: "jouer", largeur: LARGEUR, hauteur: HAUTEUR }, code, "\n;__fin()"));
    ouvrier.onmessage = ({ data }) => {
      dernier = performance.now();
      if (data.image) { ctx.clearRect(0, 0, LARGEUR, HAUTEUR); ctx.drawImage(data.image, 0, 0); data.image.close(); }
      else if ("ligne" in data) surLigne(data.ligne);
    };
    ouvrier.onerror = e => { e.preventDefault(); arreter(); surErreur(decrire(e, code)); };
    return { arreter, touche: (type, key) => ouvrier.postMessage({ type, key }) };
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
    [/TROP_DE_LIGNES/, () => "Votre programme affiche ou dessine sans fin : je l'ai arrêté."],
    [/ReferenceError: (?:Cannot access '(.+?)' before|can't access lexical declaration '(.+?)' before)/, m => `« ${m[1] || m[2]} » est utilisé avant d'être créé. Mettez la ligne qui le crée plus haut.`],
    [/ReferenceError: (?:assignment to undeclared variable )?([\p{L}\w$]+)/u, m => `« ${m[1]} » est inconnu. Une faute de frappe, une variable pas encore créée, ou un texte sans guillemets ?`],
    [/Assignment to constant|invalid assignment to const/, () => "Vous essayez de changer une constante. Si la valeur doit changer, créez-la avec « let » au lieu de « const »."],
    [/already been declared|redeclaration of/, () => "Cette variable existe déjà. « let » et « const » servent une seule fois, à la création."],
    [/Maximum call stack|too much recursion/, () => "Une fonction s'appelle elle-même sans jamais s'arrêter."],
    [/(?:of|access property .*) ?(?:undefined|null)|is (?:undefined|null)$/, () => "Vous cherchez une information dans quelque chose qui n'existe pas (undefined). Vérifiez le nom, ou le numéro de case du tableau."],
    [/missing \) after argument/, () => "Il manque quelque chose : une parenthèse « ) », un guillemet, ou un signe entre deux morceaux."],
    [/Invalid or unexpected token|string literal|unterminated/i, () => "Un texte est mal fermé, ou il y a un caractère en trop. Chaque guillemet ouvert doit être refermé."],
    [/Unexpected end of input|expected expression, got end|missing \} /, () => "Le programme s'arrête trop tôt : une parenthèse ou une accolade n'est pas refermée."],
    [/is not a function/, () => "Vous appelez quelque chose qui n'est pas une fonction. Vérifiez l'orthographe, majuscules comprises."],
    [/Missing initializer|missing = in const/, () => "Une constante doit recevoir sa valeur dès sa création : const nom = valeur;"],
    [/SyntaxError/, () => "L'ordinateur ne comprend pas cette ligne. Regardez les guillemets, les parenthèses et les signes, ici et juste au-dessus."],
  ];
  function expliquer(message) {
    for (const [motif, texte] of ERREURS) { const m = message.match(motif); if (m) return texte(m); }
    return message || "Erreur inconnue.";
  }

  // ---------- Outils des corrections ----------
  // Remplace la valeur de variables créées dans le code : changer(code, { vies: 2 }). null si l'une a disparu.
  function changer(code, valeurs) {
    for (const [nom, v] of Object.entries(valeurs)) {
      const motif = new RegExp(`\\b(let|const)\\s+${nom}\\s*=[^;]*;`);
      if (!motif.test(code)) return null;
      code = code.replace(motif, (_, mot) => `${mot} ${nom} = ${JSON.stringify(v)};`);
    }
    return code;
  }
  const proche = (a, b) => typeof a === "number" && typeof b === "number" ? Math.abs(a - b) < 1e-6
    : a && b && typeof a === "object" && typeof b === "object" ? Object.keys(a).length === Object.keys(b).length && Object.keys(b).every(k => proche(a[k], b[k])) : a === b;

  // cas : [[{ variable: autre valeur }, "texte attendu"], …] ; {} : le programme tel quel.
  async function essayerCas(code, cas) {
    for (const [valeurs, attendu] of cas) {
      const noms = Object.keys(valeurs), autre = changer(code, valeurs);
      if (autre === null) return `Gardez les lignes du départ qui créent ${noms.join(" et ")}, avec leur point-virgule.`;
      const quand = noms.length ? `Quand ${noms.map(n => `${n} vaut ${JSON.stringify(valeurs[n])}`).join(" et ")}, ` : "";
      const { sortie, erreur } = await executer(autre), lu = sortie.map(s => s.trim()).join("\n");
      if (erreur) return `${quand}le programme s'arrête : ${erreur.message}`;
      if (lu !== attendu) return `${quand}j'attendais « ${attendu.replace(/\n/g, " / ")} » et ${lu ? `je lis « ${lu.replace(/\n/g, " / ").slice(0, 160)} »` : "rien ne s'affiche"}.`;
    }
    return null;
  }
  // attendus : { "formater(65)": "1:05" }
  function comparer(valeurs, attendus) {
    for (const [expression, attendu] of Object.entries(attendus)) {
      const v = valeurs[expression];
      if (proche(v, attendu)) continue;
      return v === undefined ? `${expression} ne donne rien. La fonction existe-t-elle, avec le bon nom ? Contient-elle un « return » ?`
        : `${expression} devrait donner ${JSON.stringify(attendu)}, et j'obtiens ${JSON.stringify(v)}.`;
    }
    return null;
  }
  // Rectangles et cercles pleins dessinés pendant une image, dans l'ordre.
  function formes({ appels }) {
    const liste = []; let chemin = [];
    for (const { nom, args, couleur } of appels) {
      if (nom === "fillRect") liste.push({ type: "rect", x: args[0], y: args[1], l: args[2], h: args[3], couleur });
      else if (nom === "clearRect") liste.push({ type: "rect", x: args[0], y: args[1], l: args[2], h: args[3], couleur: "effacé" });
      else if (nom === "beginPath") chemin = [];
      else if (nom === "arc") chemin.push({ type: "cercle", x: args[0], y: args[1], r: args[2] });
      else if (nom === "fill") liste.push(...chemin.map(c => ({ ...c, couleur })));
    }
    return liste;
  }
  const cercles = image => formes(image).filter(f => f.type === "cercle");
  const textes = image => image.appels.filter(a => a.nom === "fillText").map(a => String(a.args[0]));
  // Couleur visible en un point (rien : null).
  function couleurEn(image, x, y) {
    const f = formes(image).filter(f => f.type === "rect" ? x >= f.x && x < f.x + f.l && y >= f.y && y < f.y + f.h : Math.hypot(x - f.x, y - f.y) < f.r).pop();
    return f ? f.couleur : null;
  }
  // Touche tenue de l'image « de » à l'image « a ».
  const tenir = (key, de, a) => [{ image: de, type: "keydown", key }, { image: a, type: "keyup", key }];
  const outils = { changer, formes, cercles, textes, couleurEn, tenir };

  // Corrige un exercice. Renvoie { reussi, message, resultat }.
  // Un exercice donne « cas », « attendus » et/ou « verifier », qui renvoie null quand tout est bon, sinon un conseil.
  async function corriger(exercice, code) {
    if (exercice.langage === "html") {
      const conseil = await exercice.verifier({ code, page: new DOMParser().parseFromString(code, "text/html") });
      return { reussi: !conseil, message: conseil, resultat: null };
    }
    const voir = [...(exercice.voir || []), ...Object.keys(exercice.attendus || {})];
    const relancer = (autre, options) => exercice.langage === "canvas" ? simuler(autre, { voir, ...exercice.simulation, ...options }) : executer(autre, voir);
    const resultat = await relancer(code);
    if (resultat.erreur) return { reussi: false, message: null, resultat };
    const conseil = comparer(resultat.valeurs, exercice.attendus || {}) || await essayerCas(code, exercice.cas || [])
      || (exercice.verifier ? await exercice.verifier({ code, ...resultat, relancer, ...outils }) : null);
    return { reussi: !conseil, message: conseil, resultat };
  }

  return { executer, simuler, jouer, corriger, expliquer, LARGEUR, HAUTEUR };
})();
