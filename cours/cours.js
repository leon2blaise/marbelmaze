// Affiche le sommaire et les chapitres, et retient la progression sur cet ordinateur.
const Cours = (() => {
  const page = document.getElementById("page"), navigation = document.getElementById("navigation");
  const PREFIXE = "marblemaze.cours.";
  const lire = (cle, defaut) => { try { return JSON.parse(localStorage.getItem(PREFIXE + cle)) ?? defaut; } catch { return defaut; } };
  const ecrire = (cle, valeur) => { try { localStorage.setItem(PREFIXE + cle, JSON.stringify(valeur)); } catch { /* sans mémoire */ } };

  // element("p", { className: "x" }, "texte", autreElement)
  function element(balise, proprietes = {}, ...enfants) {
    const e = Object.assign(document.createElement(balise), proprietes);
    e.append(...enfants);
    return e;
  }

  // ---------- Progression ----------
  const titres = PROGRAMME.flatMap(p => p.chapitres);
  const aFaire = n => CHAPITRES[n].etapes.flatMap(e => e.type === "exercice" ? [e.id] : e.type === "quiz" ? [`quiz-${n}`] : []);
  const faits = () => new Set(lire("faits", []));
  function marquerFait(id, n) {
    ecrire("faits", [...faits().add(id)]);
    afficherNavigation(n);
    afficherAvancement(n);
  }
  function avancement(n) { const f = faits(), liste = aFaire(n); return { fait: liste.filter(id => f.has(id)).length, total: liste.length }; }
  const termine = n => { const a = avancement(n); return a.fait === a.total; };
  const numeros = () => Object.keys(CHAPITRES).map(Number);

  // ---------- Couleurs du code ----------
  const proteger = s => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  const MOTIFS = {
    js: /(?<com>\/\/.*)|(?<txt>"[^"\n]*"?|'[^'\n]*'?|`[^`]*`?)|(?<mot>\b(?:let|const|if|else|for|while|of|function|return|true|false|new)\b)|(?<nb>\b\d+(?:\.\d+)?\b)/g,
    html: /(?<com><!--[\s\S]*?-->)|(?<txt>"[^"\n]*")|(?<mot><\/?[a-zA-Z][\w-]*|>)/g,
  };
  function colorer(code, langage) {
    let html = "", fin = 0;
    for (const m of code.matchAll(MOTIFS[langage] || MOTIFS.js)) {
      const classe = Object.keys(m.groups).find(k => m.groups[k] !== undefined);
      html += proteger(code.slice(fin, m.index)) + `<span class="c-${classe}">${proteger(m[0])}</span>`;
      fin = m.index + m[0].length;
    }
    return html + proteger(code.slice(fin));
  }

  // ---------- Éditeur ----------
  // Un <textarea> transparent, posé sur le même texte en couleurs.
  function editeur({ id, langage, depart, titre }) {
    const couleurs = element("pre", { ariaHidden: "true" }), lignes = element("div", { className: "lignes", ariaHidden: "true" });
    const zone = element("textarea", { spellcheck: false, wrap: "off", value: lire(`code.${id}`, depart), ariaLabel: `Code : ${titre}` });
    zone.setAttribute("autocapitalize", "off");
    function rafraichir(ligneErreur = null) {
      const n = zone.value.split("\n").length;
      zone.rows = Math.max(n, 3);
      couleurs.innerHTML = colorer(zone.value, langage) + "\n";
      lignes.replaceChildren(...Array.from({ length: n }, (_, i) => element("span", { className: i + 1 === ligneErreur ? "fautive" : "" }, String(i + 1))));
    }
    zone.addEventListener("input", () => { ecrire(`code.${id}`, zone.value); rafraichir(); });
    zone.addEventListener("scroll", () => { couleurs.scrollLeft = zone.scrollLeft; });
    zone.addEventListener("keydown", e => {
      if (e.key !== "Tab" || e.shiftKey) return;       // Maj + Tab : quitter l'éditeur au clavier
      e.preventDefault();
      zone.setRangeText("  ", zone.selectionStart, zone.selectionEnd, "end");
      zone.dispatchEvent(new Event("input"));
    });
    rafraichir();
    return { boite: element("div", { className: "editeur" }, lignes, element("div", { className: "saisie" }, couleurs, zone)),
             zone, rafraichir,
             remettre: () => { zone.value = depart; ecrire(`code.${id}`, depart); rafraichir(); } };
  }

  const FELICITATIONS = ["Bravo Iz !", "Réussi !", "Exactement, Iz !", "Parfait, continuez comme ça.", "C'est juste, bien joué Iz !"];
  let nbReussites = 0;
  const felicitation = () => FELICITATIONS[nbReussites++ % FELICITATIONS.length];

  // Programme avec canvas : un seul tourne à la fois dans la page.
  let partie = null;
  function arreterPartie() { partie?.arreter(); partie = null; }
  function lancerCanvas(code, resultat, surErreur) {
    arreterPartie();
    const canvas = element("canvas", { tabIndex: 0, ariaLabel: "Résultat dessiné par votre programme" }), sortie = element("div");
    const clavier = /key(down|up)/.test(code);
    resultat.replaceChildren(canvas, element("p", { className: "vide" }, clavier ? "Cliquez sur le dessin, puis utilisez le clavier." : ""), sortie);
    const actuelle = partie = Moteur.jouer(code, canvas, {
      surLigne: s => sortie.append(element("div", { className: "ligne-console" }, s)),
      surErreur: e => { sortie.append(boiteErreur(e)); surErreur(e); },
    });
    for (const type of ["keydown", "keyup"]) canvas.addEventListener(type, e => {
      if (e.key === "Tab" || e.ctrlKey || e.metaKey) return;
      if (e.key.startsWith("Arrow") || e.key === " ") e.preventDefault();
      if (!e.repeat) actuelle.touche(type, e.key);
    });
    // On quitte le dessin : les touches encore enfoncées sont relâchées.
    canvas.addEventListener("blur", () => { for (const k of ["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown"]) actuelle.touche("keyup", k); });
    if (clavier) canvas.focus({ preventScroll: true });
  }

  // Aperçu d'un niveau écrit au format du vrai jeu, lu par le vrai lireNiveau().
  function apercuNiveau(niveau) {
    const n = lireNiveau(niveau), e = Math.min(60, 560 / n.colonnes), m = 8;
    const canvas = element("canvas", { width: n.colonnes * e + 2 * m, height: n.lignes * e + 2 * m, ariaLabel: "Aperçu du niveau" }), k = canvas.getContext("2d");
    k.fillStyle = "#50c878"; k.fillRect(0, 0, canvas.width, canvas.height); k.translate(m, m);
    const rond = (p, r, couleur) => { k.fillStyle = couleur; k.beginPath(); k.arc(p.x * e, p.y * e, r * e, 0, 2 * Math.PI); k.fill(); };
    for (const p of n.pieges) rond(p, 0.22, "#b3261e");
    if (n.arrivee) rond(n.arrivee, 0.3, "#ffd23f");
    rond(n.depart, 0.17, "#f4f6f8");
    k.fillStyle = "#1f5fd1"; for (const w of n.murs) k.fillRect(w.x * e, w.y * e, w.l * e, w.h * e);
    return canvas;
  }

  // Éditeur + résultat, pour les essais libres comme pour les exercices.
  function atelier(etape, apres) {
    const { langage } = etape, exercice = etape.type === "exercice";
    const ed = editeur({ id: etape.id, langage, depart: exercice ? etape.depart : etape.code, titre: etape.titre || "essai libre" });
    const resultat = element("div", { className: "resultat" }, element("p", { className: "vide" }, "Le résultat s'affichera ici."));
    resultat.setAttribute("aria-live", "polite");
    const bouton = element("button", { className: "principal" }, exercice ? "Lancer et vérifier" : "Lancer");
    bouton.title = "Ctrl + Entrée";
    let enCours = false;
    async function lancer() {
      if (enCours) return;
      enCours = true;
      const code = ed.zone.value;
      const c = exercice ? await Moteur.corriger(etape, code) : { resultat: langage === "js" ? await Moteur.executer(code) : null };
      if (langage === "canvas") lancerCanvas(code, resultat, e => ed.rafraichir(e.ligne));
      else arreterPartie();
      if (langage === "html") {
        // Page de l'élève : isolée du cours (« sandbox »).
        const cadre = element("iframe", { title: "Votre page", srcdoc: `<!DOCTYPE html><meta charset="utf-8"><style>body{font-family:system-ui;margin:16px}</style>${code}` });
        cadre.setAttribute("sandbox", "allow-scripts");
        resultat.replaceChildren(cadre);
      } else if (langage !== "canvas") {
        afficherConsole(resultat, c.resultat);
        if (etape.apercu) try { resultat.replaceChildren(apercuNiveau(c.resultat.valeurs.niveau)); } catch { /* plan pas encore lisible : le conseil l'explique */ }
      }
      ed.rafraichir(c.resultat?.erreur?.ligne);
      apres?.(c);
      enCours = false;
    }
    bouton.addEventListener("click", lancer);
    ed.zone.addEventListener("keydown", e => { if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) { e.preventDefault(); lancer(); } });
    const reprendre = element("button", { className: "discret" }, "Recommencer");
    reprendre.addEventListener("click", () => { if (confirm("Remettre le code de départ ? Votre code sera effacé.")) ed.remettre(); });
    const boutons = element("div", { className: "boutons" }, bouton, reprendre), droite = element("div", { className: "droite" }, resultat);
    return { boite: element("div", { className: `atelier ${langage}` }, element("div", { className: "gauche" }, ed.boite, boutons), droite), boutons, droite };
  }

  const boiteErreur = e => element("div", { className: "erreur" }, element("strong", {}, e.ligne ? `Erreur ligne ${e.ligne}` : "Arrêté"), element("p", {}, e.message));
  function afficherConsole(boite, { sortie, erreur }) {
    boite.replaceChildren(...sortie.map(s => element("div", { className: "ligne-console" }, s)));
    if (erreur) boite.append(boiteErreur(erreur));
    else if (!sortie.length) boite.append(element("p", { className: "vide" }, "Le programme a tourné, mais il n'a rien affiché."));
  }

  // ---------- Étapes d'un chapitre ----------
  const blocHtml = (html, classe = "texte") => element("div", { className: classe, innerHTML: html.replace(/« /g, "«&nbsp;").replace(/ »/g, "&nbsp;»") });
  const ETAPES = {
    texte: e => blocHtml(e.html),

    essai(e) {
      const bloc = element("section", { className: "essai" }, atelier(e).boite);
      if (e.suite) bloc.append(blocHtml(e.suite));
      return bloc;
    },

    exercice(e, n, rang) {
      const bloc = element("section", { className: "exercice" });
      const verdict = element("p", { className: "verdict", hidden: true });
      verdict.setAttribute("role", "status");
      const at = atelier(e, c => {
        verdict.hidden = false;
        verdict.className = `verdict ${c.reussi ? "bon" : "rate"}`;
        verdict.textContent = c.reussi ? felicitation() : c.message || "Il y a une erreur dans le code. Lisez le message, corrigez, puis relancez.";
        if (c.reussi) { bloc.classList.add("reussi"); marquerFait(e.id, n); }
      });
      // Les indices arrivent un par un ; la solution seulement après le dernier.
      const aides = element("div", { className: "aides" }), bouton = element("button", { className: "discret" }, "Un indice");
      let vus = 0;
      bouton.addEventListener("click", () => {
        if (vus < e.indices.length) aides.append(element("p", { className: "indice" }, element("strong", {}, `Indice ${vus + 1} : `), e.indices[vus]));
        else { aides.append(element("pre", { className: "exemple", innerHTML: colorer(e.solution, e.langage) })); bouton.remove(); }
        if (++vus === e.indices.length) bouton.textContent = "Voir la solution";
      });
      at.boutons.append(bouton);
      at.droite.append(verdict);      // à côté du code : visible même quand le programme est long
      bloc.classList.toggle("reussi", faits().has(e.id));
      bloc.append(element("h3", {}, `Exercice ${rang} : ${e.titre}`), blocHtml(e.consigne), at.boite, aides);
      return bloc;
    },

    jeu(e) {
      const bloc = element("section", { className: "vrai-jeu" }, element("h2", {}, "Dans le vrai jeu"), blocHtml(e.html));
      for (const x of e.extraits) bloc.append(element("pre", { className: "exemple", innerHTML: colorer(x.code, x.langage) }));
      bloc.append(blocHtml(e.suite));
      return bloc;
    },

    quiz(e, n) {
      const bloc = element("section", { className: "quiz" }, element("h2", {}, "Vérifiez que vous avez compris"));
      const justes = new Set();
      e.questions.forEach((q, i) => {
        const retour = element("p", { className: "retour", hidden: true });
        retour.setAttribute("role", "status");
        const choix = q.choix.map((texte, k) => {
          const b = element("button", { className: "choix" }, texte);
          b.addEventListener("click", () => {
            const bon = k === q.bonne;
            b.classList.add(bon ? "bon" : "rate");
            retour.hidden = false;
            retour.textContent = bon ? `Oui ! ${q.explication}` : "Pas tout à fait. Essayez une autre réponse.";
            if (!bon) { b.disabled = true; return; }
            for (const c of choix) c.disabled = true;
            justes.add(i);
            if (justes.size === e.questions.length) marquerFait(`quiz-${n}`, n);
          });
          return b;
        });
        bloc.append(element("div", { className: "question" }, element("p", {}, element("strong", {}, q.question)), ...choix, retour));
      });
      return bloc;
    },
  };

  // ---------- Pages ----------
  function afficherNavigation(n) {
    if (!CHAPITRES[n]) { navigation.replaceChildren(); return; }
    const lien = (k, texte) => element("a", { href: `#${k}`, title: titres[k - 1] }, texte);
    navigation.replaceChildren(...(CHAPITRES[n - 1] ? [lien(n - 1, "← Précédent")] : []),
      element("span", {}, `Chapitre ${n} sur ${titres.length}${termine(n) ? " ✓" : ""}`), ...(CHAPITRES[n + 1] ? [lien(n + 1, "Suivant →")] : []));
  }

  function afficherSommaire() {
    document.title = "Coder Marble Maze";
    const prochain = numeros().find(n => !termine(n));
    const commence = faits().size > 0;
    page.className = "sommaire";
    page.replaceChildren(element("h1", {}, "Iz, comprenez le code de votre jeu"),
      element("p", { className: "chapeau" }, "Vous partez de zéro et vous construisez, chapitre après chapitre, votre propre petit Marble Maze. À la fin, vous saurez lire le vrai code et y ajouter un niveau."));
    if (prochain) page.append(element("a", { className: "principal", href: `#${prochain}` }, commence ? `Continuer : chapitre ${prochain}` : "Commencer le chapitre 1"));
    else page.append(element("p", { className: "bravo" }, "Félicitations Iz, vous avez terminé tout le cours !"));
    let n = 0;
    for (const partie of PROGRAMME) {
      const liste = element("ol", { start: n + 1 });
      for (const titre of partie.chapitres) {
        n++;
        if (!CHAPITRES[n]) { liste.append(element("li", { className: "bientot" }, element("span", {}, titre), element("small", {}, "bientôt"))); continue; }
        const a = avancement(n);
        liste.append(element("li", { className: termine(n) ? "fini" : "" }, element("a", { href: `#${n}` }, titre), element("small", {}, termine(n) ? "terminé ✓" : `${a.fait}/${a.total}`)));
      }
      page.append(element("section", { className: "partie" }, element("div", {}, element("h2", {}, partie.nom), element("p", {}, partie.but)), liste));
    }
  }

  function afficherAvancement(n) {
    const zone = document.getElementById("avancement");
    if (!zone) return;
    const a = avancement(n), reste = a.total - a.fait;
    zone.replaceChildren(element("p", {}, reste ? `Il vous reste ${reste} étape${reste > 1 ? "s" : ""} à valider dans ce chapitre (exercices et quiz).` : "Chapitre terminé, bravo Iz !"));
    if (CHAPITRES[n + 1]) zone.append(element("a", { className: reste ? "discret" : "principal", href: `#${n + 1}` }, `Chapitre suivant : ${titres[n]}`));
    else zone.append(element("a", { className: "discret", href: "#" }, "Retour au sommaire"));
  }

  function afficherChapitre(n) {
    const c = CHAPITRES[n];
    document.title = `${titres[n - 1]} · Coder Marble Maze`;
    page.className = "chapitre";
    let rang = 0;
    page.replaceChildren(element("p", { className: "numero" }, `Chapitre ${n}`), element("h1", {}, titres[n - 1]), element("p", { className: "chapeau" }, c.objectif),
      ...c.etapes.map(e => ETAPES[e.type](e, n, e.type === "exercice" ? ++rang : 0)), element("footer", { id: "avancement" }));
    for (const pre of page.querySelectorAll(".texte pre.exemple")) pre.innerHTML = colorer(pre.textContent, pre.dataset.langage || "js");
    afficherAvancement(n);
  }

  function afficher() {
    arreterPartie();
    const n = Number(location.hash.slice(1));
    afficherNavigation(n);
    if (CHAPITRES[n]) afficherChapitre(n); else afficherSommaire();
    scrollTo(0, 0);
  }

  function demarrer() { addEventListener("hashchange", afficher); afficher(); }
  return { demarrer };
})();
