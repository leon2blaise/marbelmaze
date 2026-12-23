// Marble Maze : dessin du plateau et déroulement d'une partie.
//
// Une partie se joue dans une « zone » : le niveau principal, ou l'une de ses salles bonus
// (on y entre par un trou rose, on y ramasse un bonus, on en sort par son trou de sortie).
const Jeu = (() => {
  const RAYON_TROU = 0.3;                        // arrivée, trou rose, sortie de salle (en cases)
  const RAYON_PIEGE = Physique.REGLAGES.rayonPiege;
  const DUREE_CHUTE = 0.35, DUREE_APPARITION = 0.3;   // secondes
  const DUREE_BOUCHONS = 10;                     // secondes
  const BONUS = {
    bouchons: { nom: "Bouchons", icone: "🟤", detail: "les trous rouges sont bouchés pendant 10 s",
                reserve: "Bouchons en réserve : touche le bouton quand tu veux boucher les trous 10 s" },
    teleporteur: { nom: "Téléporteur", icone: "🌀", detail: "le prochain trou rouge te fait ressortir par un autre",
                   reserve: "Téléporteur en réserve : touche le bouton pour l'activer avant un passage risqué" },
    multibille: { nom: "Multi-bille", detail: "deux billes de plus ! Chaque bille arrivée rapporte des points" },
  };

  // Décors : couleurs du cadre, du sol, des blocs de mur (face, haut, gauche, bas, droite)…
  const THEMES = {
    classique: {
      cadre: "#0c1a2e", quadrillage: "rgba(0,40,10,0.22)",
      bloc: ["#1f5fd1", "#7fb4ff", "#4a8af0", "#0f3787", "#16469f"], ombreMur: "rgba(0,20,5,0.35)",
      ombreBille: "0,25,8", arrivee: ["#ffd23f", "#0e3a1c"], depart: "rgba(220,255,220,0.35)",
    },
    volcan: {
      sol: ["#ffd84f", "#f2951a"], cadre: "#1c0d07", lave: true, murs: "roche",
      bloc: ["#3b3431", "#7d6c63", "#5a4d47", "#171312", "#29221f"], ombreMur: "rgba(110,25,0,0.5)",
      ombreBille: "100,30,0", arrivee: ["#3ff2ff", "#062a30"], depart: "rgba(255,255,255,0.55)", crateres: true,
    },
    secret: {
      sol: ["#24124a", "#0d0722"], cadre: "#07040f", etoiles: true,
      bloc: ["#7b3fe4", "#c8a6ff", "#9d6bff", "#4a1f99", "#5d2bbf"], ombreMur: "rgba(0,0,0,0.45)",
      ombreBille: "0,0,0", arrivee: ["#ffd23f", "#3a2a00"], depart: "rgba(220,200,255,0.5)",
    },
    ocean: {
      sol: ["#3cc4f0", "#1667b3"], cadre: "#04203a", eau: true, murs: "glace", trousEau: true, aspire: true,
      ombreBille: "0,30,70", arrivee: ["#ffd23f", "#3a2a00"], depart: "rgba(255,255,255,0.6)",
    },
    espace: {
      sol: ["#1a2050", "#080a1c"], cadre: "#03040c", nebuleuse: true, etoiles: true, trousNoirs: true, aspire: true,
      bloc: ["#56708f", "#b4cbe6", "#86a3c4", "#26364c", "#394e69"], ombreMur: "rgba(70,220,255,0.3)",
      ombreBille: "0,0,0", arrivee: ["#3ef28a", "#062a18"], depart: "rgba(200,225,255,0.6)",
      aspiration: { portee: 1.4, force: 20 },          // les trous noirs attirent de plus loin
      tourbillon: { piege: "rgba(255,165,80,0.5)", arrivee: "rgba(110,255,175,0.55)" },
    },
  };

  // Niveau aquatique : tous les trous aspirent l'eau (et la bille) autour d'eux.
  const ASPIRATION = {
    portee: 0.8,     // en cases : au-delà, plus d'aspiration
    force: 20,       // cases/s² au bord du trou (≈ 1,7 m/s², une petite pente suffit à résister)
  };
  function aspirationZone() { return (THEMES[zone.theme] || THEMES.classique).aspiration || ASPIRATION; }
  // Astéroïdes : ils font l'aller-retour dans un couloir droit, décalés vers leur droite pour qu'on
  // puisse les croiser en longeant le mur d'en face. En cases et cases/s.
  const ASTEROIDE = { rayon: 0.15, ecart: 0.2, vitesse: 1.3 };
  // Poissons : ils se promènent de case en case dans les couloirs, et mangent les billes.
  // Chaque espèce a son allure : vitesse (cases/s), taille, et distance à laquelle elle mange.
  const ESPECES = [
    { nom: "clown", vitesse: 1.1, bouche: 0.3, L: 0.27, H: 0.15, corps: ["#ffb347", "#ff7a00", "#d94e00"],
      queue: "#ff7a00", contour: "#5a2400", rayures: true },
    { nom: "piranha", vitesse: 1.45, bouche: 0.3, L: 0.28, H: 0.17, corps: ["#9aa6b8", "#6b7689", "#e0383b"],
      queue: "#5b6476", contour: "#252a33", dents: true, sourcils: true },
    { nom: "globe", vitesse: 0.75, bouche: 0.34, L: 0.22, H: 0.21, corps: ["#fff2a8", "#ffd23f", "#e0a800"],
      queue: "#e0a800", contour: "#6b4a00", piquants: true, taches: true },
    { nom: "chirurgien", vitesse: 1.25, bouche: 0.3, L: 0.29, H: 0.16, corps: ["#5d8bff", "#2f5fe8", "#1a3aa8"],
      queue: "#ffd23f", contour: "#0a1a4a", masque: true },
  ];

  // Trous mobiles : ils dorment (fermés) au début, se réveillent un par un, chacun à son rythme,
  // puis le volcan s'accélère. Tout est compté en secondes de partie (le chrono).
  const MOBILES = {
    premierReveil: 3, ecartReveils: 7,     // le 1er trou se réveille à 3 s, puis un toutes les 7 s
    debutAcceleration: 30, finAcceleration: 120,
    acceleration: 0.4,                     // cycles 40 % plus courts au plus fort de l'éruption
    alerte: 1.3,                           // durée des fissures avant un effondrement (toujours)
    refroidissement: 0.8,                  // la lave noircit : encore dangereux
  };
  function preparerMobiles(z) {
    const n = z.mobiles.length;
    z.mobiles.forEach(m => {
      // Ordre de réveil mélangé (7 est premier avec la plupart des tailles), rythme propre à chaque trou.
      const ordre = n ? (m.rang * 7) % n : 0;
      m.reveil = MOBILES.premierReveil + ordre * MOBILES.ecartReveils;
      m.periode = 6.5 + ((m.rang * 3) % 5) * 0.5;
      m.cycle = 0;                          // avancement dans le cycle (0 → 1)
    });
  }
  function difficulte(tPartie) {
    return Math.max(0, Math.min(1, (tPartie - MOBILES.debutAcceleration) / (MOBILES.finAcceleration - MOBILES.debutAcceleration)));
  }
  function avancerMobiles(z, tPartie, dt) {
    const d = difficulte(tPartie);
    for (const m of z.mobiles) if (tPartie >= m.reveil) m.cycle = (m.cycle + dt / (m.periode * (1 - MOBILES.acceleration * d))) % 1;
  }
  // Phase d'un trou : un cycle commence toujours fermé.
  //   effondrement : fermé → fissures (on peut encore passer) → ouvert (30 % du cycle, 45 % en pleine éruption)
  //   rebouche     : bouché (35 % → 20 %) → ouvert → la lave refroidit (encore dangereux)
  function etatMobile(m, tPartie) {
    if (tPartie < m.reveil) return { phase: "dort", mortel: false, p: 0 };
    const d = difficulte(tPartie), P = m.periode * (1 - MOBILES.acceleration * d), s = m.cycle * P;
    if (m.type === "effondrement") {
      const ouvert = P * (0.3 + 0.15 * d), fissure = MOBILES.alerte, ferme = P - ouvert - fissure;
      if (s < ferme) return { phase: "ferme", mortel: false, p: s / ferme };
      if (s < ferme + fissure) return { phase: "fissure", mortel: false, p: (s - ferme) / fissure };
      return { phase: "ouvert", mortel: true, p: (s - ferme - fissure) / ouvert };
    }
    const bouche = P * (0.35 - 0.15 * d), froid = MOBILES.refroidissement, ouvert = P - bouche - froid;
    if (s < bouche) return { phase: "ferme", mortel: false, p: s / bouche };
    if (s < bouche + ouvert) return { phase: "ouvert", mortel: true, p: (s - bouche) / ouvert };
    return { phase: "refroidit", mortel: true, p: (s - bouche - ouvert) / froid };
  }

  // Cratère de lave (x, y, r en pixels) : bord rocheux, lave rougeoyante (ou rose) au fond.
  const LAVE_ROUGE = ["255,236,120", "#ff6a00", "#8a1a00", "#2b0800"];
  const LAVE_ROSE = ["255,225,248", "#ff3fa4", "#7a0040", "#2b0016"];
  function cratere(k, x, y, r, eclat = 1, [coeur, milieu, bord, fondCratere] = LAVE_ROUGE) {
    k.fillStyle = "#4a3a31";
    k.beginPath();
    for (let i = 0; i <= 14; i++) {
      const a = (i / 14) * 2 * Math.PI, rr = r * (1.22 + 0.07 * Math.sin(i * 2.7 + x));
      i ? k.lineTo(x + rr * Math.cos(a), y + rr * Math.sin(a)) : k.moveTo(x + rr * Math.cos(a), y + rr * Math.sin(a));
    }
    k.closePath(); k.fill();
    k.strokeStyle = "#2a1f19"; k.lineWidth = Math.max(1, r * 0.08); k.stroke();
    const fond = k.createRadialGradient(x, y, r * 0.05, x, y, r);
    fond.addColorStop(0, `rgba(${coeur},${eclat})`); fond.addColorStop(0.45, milieu);
    fond.addColorStop(0.85, bord); fond.addColorStop(1, fondCratere);
    k.fillStyle = fond; k.beginPath(); k.arc(x, y, r, 0, 2 * Math.PI); k.fill();
  }

  // Trous de sortie de la salle secrète : aux couleurs du monde où ils mènent.
  const PORTAILS = {
    2: { nom: "Les pièges", anneau: "#3fd17a", fond: ["#50c878", "#0e3a1c"] },
    3: { nom: "Le volcan", anneau: "#ff8a1f", fond: ["#ffd84f", "#8a1a00"] },
    4: { nom: "L'océan", anneau: "#3cc4f0", fond: ["#3cc4f0", "#04203a"] },
  };

  // Trou d'eau (x, y, r en pixels) : un tourbillon sombre, bordé d'écume de la couleur donnée.
  const EAU_PIEGE = ["#021022", "#0b3a6e", "rgba(225,248,255,0.95)"];
  const EAU_ROSE = ["#2a0018", "#b0306f", "rgba(255,190,230,0.95)"];
  const EAU_ARRIVEE = ["#1a1200", "#8a6a00", "rgba(255,226,110,0.95)"];
  function trouEau(k, x, y, r, [fondTrou, bord, ecume] = EAU_PIEGE) {
    const halo = k.createRadialGradient(x, y, r, x, y, r * 1.7);    // eau plus sombre tout autour
    halo.addColorStop(0, "rgba(0,30,70,0.45)"); halo.addColorStop(1, "rgba(0,30,70,0)");
    k.fillStyle = halo; k.beginPath(); k.arc(x, y, r * 1.7, 0, 2 * Math.PI); k.fill();
    const fond = k.createRadialGradient(x, y, r * 0.05, x, y, r);
    fond.addColorStop(0, fondTrou); fond.addColorStop(0.55, fondTrou); fond.addColorStop(1, bord);
    k.fillStyle = fond; k.beginPath(); k.arc(x, y, r, 0, 2 * Math.PI); k.fill();
    k.strokeStyle = ecume; k.lineWidth = Math.max(2, r * 0.16);
    k.beginPath(); k.arc(x, y, r * 1.04, 0, 2 * Math.PI); k.stroke();
  }

  // Trou noir (x, y, r en pixels) : disque de matière brûlante autour d'un cœur tout noir.
  const NOIR_PIEGE = ["255,150,50", "#ffe0a0"], NOIR_ROSE = ["255,80,180", "#ffd0ec"], NOIR_ARRIVEE = ["50,240,140", "#d0ffe4"];
  function trouNoir(k, x, y, r, [halo, anneau] = NOIR_PIEGE) {
    const lueur = k.createRadialGradient(x, y, r * 0.8, x, y, r * 1.6);
    lueur.addColorStop(0, `rgba(${halo},0.95)`); lueur.addColorStop(0.4, `rgba(${halo},0.4)`); lueur.addColorStop(1, `rgba(${halo},0)`);
    k.fillStyle = lueur; k.beginPath(); k.arc(x, y, r * 1.6, 0, 2 * Math.PI); k.fill();
    k.fillStyle = "#000"; k.beginPath(); k.arc(x, y, r, 0, 2 * Math.PI); k.fill();
    k.strokeStyle = anneau; k.lineWidth = Math.max(1, r * 0.1); k.stroke();
  }

  const cv = document.getElementById("jeu"), ctx = cv.getContext("2d");
  const ui = {
    niveau: document.getElementById("niveau"),
    chrono: document.getElementById("chrono"),
    statut: document.getElementById("statut"),
    fin: document.getElementById("fin"),
    temps: document.getElementById("temps"),
    titreFin: document.querySelector("#fin h2") || document.createElement("h2"),
    record: document.getElementById("record"),
    rejouer: document.getElementById("rejouer"),
    suivant: document.getElementById("suivant"),
    annonce: document.getElementById("annonce"),
    menu: document.getElementById("menu"),
    cartes: document.getElementById("cartes"),
    boutonMenu: document.getElementById("boutonMenu"),
    menuFin: document.getElementById("menuFin"),
    points: document.getElementById("points"),
    inscription: document.getElementById("inscription"),
    nom: document.getElementById("nom"),
    enregistrer: document.getElementById("enregistrer"),
    inscrit: document.getElementById("inscrit"),
    reserve: document.getElementById("reserve"),
    clavier: document.getElementById("clavier"),
    hof: document.getElementById("hof"),
    tablesHof: document.getElementById("tablesHof"),
    boutonHof: document.getElementById("boutonHof"),
    fermerHof: document.getElementById("fermerHof"),
    mesures: document.getElementById("mesures"),
  };
  const debug = location.hash.includes("debug");

  let principal, zone, inclinaison;
  // Billes de la zone affichée. Chacune : position, vitesse, et mode « roule », « chute » ou « apparition ».
  let billes = [], billesEnAttente = [];   // en attente : billes du niveau pendant une salle bonus
  let etat;           // menu | pret → enCours → gagne
  let debut, finTemps, chutes, arrivees, perdues;
  let rosesUtilises, salleCourante, bonusPris, bouchonsJusqua, teleports;
  let reserve = { bouchons: 0, teleporteur: 0 };   // bonus gagnés, utilisables au moment voulu
  let poissons = [], mangees = 0, hasardPoissons = 1, asteroides = [];
  let echelle, ox, oy, plateau;      // pixels par case, origine du plateau, image du plateau
  let maintenant = 0, paliers = new Set(), derniereFin = null;

  // ---------- Progression, records, points, hall of fame ----------
  const POINTS = { parBille: 1000, parSeconde: 20, parChute: 100 };
  const TAILLE_HOF = 10;
  function lire(cle, defaut) { try { const v = localStorage.getItem(cle); return v === null ? defaut : JSON.parse(v); } catch { return defaut; } }
  function ecrire(cle, valeur) { try { localStorage.setItem(cle, JSON.stringify(valeur)); } catch { /* sans mémoire */ } }
  function lireRecord(n) { const v = lire(`marblemaze.record.${n}`, null); return typeof v === "number" ? v : null; }
  function ecrireRecord(n, t) { ecrire(`marblemaze.record.${n}`, t); }
  function lireMeilleur(n) { return lire(`marblemaze.score.${n}`, null); }
  function lireHof(n) { return lire(`marblemaze.hof.${n}`, []); }
  // Un niveau est jouable quand le précédent a été terminé au moins une fois.
  function debloque(n) { return n === 0 || lireRecord(n - 1) !== null; }

  function calculerPoints({ temps, chutes, billes }, objectif) {
    const lignes = [
      { libelle: `Bille${billes > 1 ? "s" : ""} arrivée${billes > 1 ? "s" : ""} : ${billes} × ${POINTS.parBille}`, points: billes * POINTS.parBille },
      { libelle: `Temps : ${formater(temps)} (objectif ${objectif} s)`, points: Math.round(Math.max(0, objectif - temps) * POINTS.parSeconde) },
      { libelle: `Chute${chutes > 1 ? "s" : ""} : ${chutes} × −${POINTS.parChute}`, points: -chutes * POINTS.parChute },
    ];
    return { lignes, total: Math.max(0, lignes.reduce((s, l) => s + l.points, 0)) };
  }

  // ---------- Menu des niveaux ----------
  function montrerMenu() {
    enregistrerSiBesoin();
    etat = "menu";
    ui.fin.hidden = true; ui.annonce.hidden = true; ui.hof.hidden = true;
    document.body.classList.add("au-menu");
    ui.cartes.replaceChildren(...NIVEAUX.map((brut, n) => carteNiveau(lireNiveau(brut), n)));
    ui.menu.hidden = false;
  }

  function carteNiveau(z, n) {
    const carte = document.createElement("button");
    carte.className = "carte-niveau";
    const dpr = window.devicePixelRatio || 1, L = 262, H = 164;
    const vignette = peindrePlateau(z, L, H, dpr, { fondEcran: null }).image;
    vignette.style.width = L + "px"; vignette.style.height = H + "px";
    const record = lireRecord(n), meilleur = lireMeilleur(n);
    const details = [];
    if (z.pieges.length) details.push(`${z.pieges.length} ${z.theme === "volcan" ? "cratères" : z.theme === "ocean" ? "trous d'eau" : z.theme === "espace" ? "trous noirs" : "pièges"}`);
    if (z.mobiles.length) details.push(`${z.mobiles.length} trous mouvants`);
    if (z.poissons.length) details.push(`${z.poissons.length} poissons`);
    if (z.asteroides.length) details.push(`${z.asteroides.length} astéroïdes`);
    if (z.salles.length) details.push(`${z.salles.length} salles bonus`);
    carte.append(vignette, texte("div", "numero", `Niveau ${n + 1}`), texte("div", "nom", z.nom),
      texte("div", "details", details.join(" · ") || `${z.colonnes}×${z.lignes} cases`),
      texte("div", "record-carte", record === null ? "Pas encore terminé"
        : `Record : ${formater(record)}${meilleur !== null ? ` · ${meilleur} pts` : ""}`));
    if (debloque(n)) carte.addEventListener("click", () => jouer(n));
    else {
      carte.classList.add("verrouille"); carte.disabled = true;
      carte.append(texte("div", "cadenas", `🔒 Termine d'abord le niveau ${n}`));
    }
    return carte;
  }

  function texte(balise, classe, contenu) {
    const e = document.createElement(balise);
    e.className = classe; e.textContent = contenu;
    return e;
  }

  function jouer(n) {
    ui.menu.hidden = true; ui.hof.hidden = true;
    document.body.classList.remove("au-menu");
    charger(n);
  }

  // ---------- Hall of fame ----------
  function montrerHof() {
    const blocs = NIVEAUX.map((brut, n) => {
      const bloc = document.createElement("section");
      bloc.append(texte("h3", "", `Niveau ${n + 1} · ${brut.nom}`));
      const liste = lireHof(n);
      if (!liste.length) { bloc.append(texte("p", "vide", "Personne encore… à toi de jouer !")); return bloc; }
      const table = document.createElement("table");
      const entete = document.createElement("tr");
      for (const t of ["", "Nom", "Points", "Temps", "Chutes", "Billes"]) entete.append(texte("th", "", t));
      table.append(entete);
      liste.forEach((e, i) => {
        const tr = document.createElement("tr");
        for (const [c, v] of [["rang", ["🥇", "🥈", "🥉"][i] || `${i + 1}`], ["", nettoyerNom(e.nom)], ["pts", e.score],
                              ["", formater(e.temps)], ["", e.chutes], ["", e.billes]]) tr.append(texte("td", c, String(v)));
        table.append(tr);
      });
      bloc.append(table);
      return bloc;
    });
    ui.tablesHof.replaceChildren(...blocs);
    ui.hof.hidden = false;
  }

  // Partie gagnée : inscription au hall of fame si le score y entre (nom au clavier tactile).
  let aInscrire = null;
  function proposerInscription(n, entree) {
    const liste = lireHof(n);
    const entre = liste.length < TAILLE_HOF || entree.score > liste[liste.length - 1].score;
    aInscrire = entre ? { n, entree } : null;
    ui.inscription.hidden = !entre;
    ui.inscription.parentElement.classList.toggle("avec-clavier", entre);
    ui.inscrit.textContent = "";
    if (entre) { ui.nom.value = nettoyerNom(lire("marblemaze.nom", "")); activerClavier(true); }
  }

  // Le nom : 5 lettres au plus, en majuscules.
  const LONGUEUR_NOM = 5;
  function nettoyerNom(nom) {
    return String(nom).toUpperCase().normalize("NFD").replace(/[^A-Z0-9]/g, "").slice(0, LONGUEUR_NOM);
  }

  // Clavier tactile dessiné dans la page (la tablette n'ouvre pas toujours le sien).
  function construireClavier() {
    const rangs = ["AZERTYUIOP", "QSDFGHJKLM", "WXCVBN"];
    ui.clavier.replaceChildren(...rangs.map((lettres, i) => {
      const rang = document.createElement("div");
      rang.className = "rang";
      for (const l of lettres) rang.append(touche(l, () => { ui.nom.value = nettoyerNom(ui.nom.value + l); }));
      if (i === 2) rang.append(touche("⌫", () => { ui.nom.value = ui.nom.value.slice(0, -1); }, "large"));
      return rang;
    }));
  }
  function touche(libelle, action, classe = "") {
    const b = texte("button", classe, libelle);
    b.addEventListener("click", action);
    return b;
  }
  function activerClavier(actif) {
    ui.nom.disabled = !actif; ui.enregistrer.disabled = !actif;
    for (const b of ui.clavier.querySelectorAll("button")) b.disabled = !actif;
  }
  function enregistrerSiBesoin(nomForce) {
    if (!aInscrire) return;
    const nom = nettoyerNom(nomForce ?? ui.nom.value);
    if (!nom) { aInscrire = null; return; }
    const { n, entree } = aInscrire;
    aInscrire = null;
    ecrire("marblemaze.nom", nom);
    const liste = lireHof(n).concat({ ...entree, nom });
    liste.sort((a, b) => b.score - a.score || a.temps - b.temps);
    ecrire(`marblemaze.hof.${n}`, liste.slice(0, TAILLE_HOF));
    const rang = liste.findIndex(e => e.nom === nom && e.date === entree.date) + 1;
    ui.inscrit.textContent = rang ? `Inscrit au hall of fame : ${rang}${rang === 1 ? "er" : "e"} !` : "";
    activerClavier(false);
  }

  // ---------- Partie ----------
  function charger(n) {
    enregistrerSiBesoin();
    principal = lireNiveau(NIVEAUX[n]);
    principal.numero = n;
    recommencer();
  }

  function recommencer() {
    enregistrerSiBesoin();
    chutes = 0; arrivees = 0; perdues = 0; debut = null; finTemps = null;
    rosesUtilises = new Set(); bouchonsJusqua = 0; teleports = 0;
    reserve = { bouchons: 0, teleporteur: 0 };
    mangees = 0; preparerPoissons(principal); preparerAsteroides(principal);
    preparerMobiles(principal); paliers = new Set();
    ui.fin.hidden = true;
    ui.chrono.textContent = formater(0);
    billes = [nouvelleBille(principal.depart, false)]; billesEnAttente = [];
    entrerZone(principal);
    etat = "pret";
  }

  function nouvelleBille(position, apparait = true) {
    const b = Physique.creerBille(position);
    b.mode = apparait ? "apparition" : "roule"; b.anim = 0; b.ignorer = null;
    return b;
  }
  function placerBille(b, position, apparait = true) {
    b.x = position.x; b.y = position.y; b.vx = 0; b.vy = 0;
    b.mode = apparait ? "apparition" : "roule"; b.anim = 0; b.ignorer = null;
  }
  function retirer(b) { billes = billes.filter(x => x !== b); }

  // Affiche une zone (niveau principal ou salle bonus) et repeint son plateau.
  function entrerZone(z) {
    zone = z;
    ui.niveau.textContent = zone === principal
      ? `Niveau ${principal.numero + 1} · ${principal.nom}`
      : zone === principal.secret ? `🤫 ${zone.nom}` : `Salle bonus · ${zone.nom}`;
    dimensionner();
  }

  function tomber(b, trou, suite) { b.mode = "chute"; b.anim = 0; b.vers = trou; b.suite = suite; }

  function annoncer(texte) {
    ui.annonce.textContent = texte;
    ui.annonce.hidden = false;
    clearTimeout(annoncer.minuteur);
    annoncer.minuteur = setTimeout(() => { ui.annonce.hidden = true; }, 2600);
  }

  // Secondes de partie : 0 tant que la bille n'a pas bougé, figé à l'arrivée.
  function tempsPartie() { return debut === null ? 0 : (finTemps ?? (maintenant - debut) / 1000); }

  function bouchonsActifs() { return zone === principal && maintenant < bouchonsJusqua; }

  function formater(s) {
    const m = Math.floor(s / 60), r = s - 60 * m;
    return `${String(m).padStart(2, "0")}:${r.toFixed(1).padStart(4, "0")}`;
  }

  function gagner() {
    etat = "gagne";
    finTemps = (maintenant - debut) / 1000;
    const n = principal.numero, t = finTemps;
    const ancien = lireRecord(n);
    if (ancien === null || t < ancien) ecrireRecord(n, t);
    const points = calculerPoints({ temps: t, chutes, billes: arrivees }, principal.objectif);
    const meilleur = lireMeilleur(n);
    if (meilleur === null || points.total > meilleur) ecrire(`marblemaze.score.${n}`, points.total);
    ui.temps.textContent = formater(t);
    ui.record.textContent = ancien === null ? "Premier passage !" : t < ancien ? "Nouveau record de temps !" : `Record : ${formater(ancien)}`;
    ui.points.replaceChildren(...points.lignes.map(l => {
      const ligne = texte("div", "ligne-points", "");
      ligne.append(texte("span", "", l.libelle), texte("span", l.points < 0 ? "moins" : "", `${l.points >= 0 ? "+" : ""}${l.points}`));
      return ligne;
    }), (() => {
      const total = texte("div", "ligne-points total", "");
      total.append(texte("span", "", meilleur !== null && points.total > meilleur ? "Total · nouveau meilleur score !" : "Total"),
                   texte("span", "", `${points.total} pts`));
      return total;
    })());
    derniereFin = { temps: t, chutes, billes: arrivees, score: points.total };
    proposerInscription(n, { score: points.total, temps: t, chutes, billes: arrivees, date: Date.now() });
    ui.suivant.textContent = n === NIVEAUX.length - 1 ? "Retour au niveau 1" : "Niveau suivant";
    ui.suivant.hidden = false; ui.titreFin.textContent = "Gagné !"; ui.fin.classList.remove("perdu");
    ui.fin.hidden = false;
  }

  // Utiliser un bonus de la réserve (bouton à l'écran, ou touche B / T).
  function utiliser(type) {
    if (!(etat === "pret" || etat === "enCours") || zone !== principal || !reserve[type]) return;
    reserve[type]--;
    if (type === "bouchons") bouchonsJusqua = Math.max(maintenant, bouchonsJusqua) + DUREE_BOUCHONS * 1000;
    if (type === "teleporteur") teleports++;
    annoncer(`${BONUS[type].nom} activé : ${BONUS[type].detail}`);
    afficherReserve();
  }

  // Boutons de la réserve, en bas à droite ; grisés pendant une salle bonus.
  function afficherReserve() {
    const enJeu = (etat === "pret" || etat === "enCours") && principal;
    const signature = enJeu ? `${reserve.bouchons}/${reserve.teleporteur}/${zone === principal}` : "";
    if (signature === afficherReserve.derniere) return;
    afficherReserve.derniere = signature;
    const boutons = enJeu ? Object.keys(reserve).filter(type => reserve[type] > 0).map(type => {
      const b = texte("button", "bonus-reserve", "");
      b.append(texte("span", "icone", BONUS[type].icone), texte("span", "", BONUS[type].nom),
               texte("span", "nombre", reserve[type] > 1 ? `×${reserve[type]}` : ""));
      b.dataset.type = type;
      b.disabled = zone !== principal;
      b.addEventListener("pointerdown", e => { e.preventDefault(); e.stopPropagation(); utiliser(type); });
      return b;
    }) : [];
    ui.reserve.replaceChildren(...boutons);
    ui.reserve.hidden = !boutons.length;
  }

  // Plus aucune bille : les poissons ont tout mangé.
  function perdre() {
    etat = "perdu";
    finTemps = (maintenant - debut) / 1000;
    aInscrire = null;
    ui.titreFin.textContent = "Game over";
    ui.fin.classList.add("perdu");
    ui.temps.textContent = formater(finTemps);
    ui.record.textContent = "Un poisson a mangé ta dernière bille…";
    ui.points.replaceChildren();
    ui.inscription.hidden = true; ui.inscription.parentElement.classList.remove("avec-clavier");
    ui.inscrit.textContent = "";
    ui.suivant.hidden = true;
    ui.fin.hidden = false;
  }

  function afficherStatut() {
    const morceaux = [];
    if (principal.pieges.length || principal.mobiles.length) morceaux.push(`Chutes : ${chutes}`);
    const enJeu = billes.length + billesEnAttente.length;
    if (enJeu > 1 || arrivees > 0 || perdues > 0) morceaux.push(`Billes : ${enJeu}${arrivees ? ` · ${arrivees} arrivée${arrivees > 1 ? "s" : ""}` : ""}`);
    if (bouchonsActifs()) morceaux.push(`Bouchons ${Math.min(DUREE_BOUCHONS, Math.ceil((bouchonsJusqua - maintenant) / 1000))} s`);
    if (teleports) morceaux.push(`Téléporteur actif${teleports > 1 ? " ×" + teleports : ""}`);
    if (zone === principal.secret) morceaux.push("Choisis ton trou : niveau 2, 3 ou 4");
    else if (zone !== principal) morceaux.push(bonusPris ? "Bonus pris : file à la sortie !" : "Va chercher l'étoile");
    ui.statut.hidden = morceaux.length === 0;
    ui.statut.textContent = morceaux.join(" · ");
  }

  // Annonces quand le volcan se réveille, puis s'agite.
  function surveillerVolcan(tp) {
    const palier = (cle, condition, texte) => {
      if (condition && !paliers.has(cle)) { paliers.add(cle); if (zone === principal) annoncer(texte); }
    };
    palier("reveil", tp >= MOBILES.premierReveil, "Le sol tremble… des trous commencent à s'ouvrir");
    palier("agite", difficulte(tp) >= 0.01, "Le volcan s'agite ! Les trous s'accélèrent");
    palier("eruption", difficulte(tp) >= 1, "Éruption ! Le volcan est à son maximum");
  }

  // ---------- Niveau aquatique : poissons et aspiration ----------
  function hasardP() { return (hasardPoissons = (hasardPoissons * 16807) % 2147483647) / 2147483647; }

  // Cases voisines où l'on peut passer (pas de mur entre les deux).
  function voisines(z, c, l) {
    const p = z.plan, v = [];
    if (c + 1 < z.colonnes && p[2 * l + 1][3 * (c + 1)] !== "|") v.push([c + 1, l]);
    if (c > 0 && p[2 * l + 1][3 * c] !== "|") v.push([c - 1, l]);
    if (l + 1 < z.lignes && p[2 * (l + 1)][3 * c + 1] !== "-") v.push([c, l + 1]);
    if (l > 0 && p[2 * l][3 * c + 1] !== "-") v.push([c, l - 1]);
    return v;
  }

  function preparerPoissons(z) {
    hasardPoissons = 12345;
    poissons = (z.poissons || []).map((p, i) => {
      const c = Math.floor(p.x), l = Math.floor(p.y);
      const espece = ESPECES[i % ESPECES.length];
      const f = { x: p.x, y: p.y, de: [c, l], vers: [c, l], avance: 1, angle: 0, mange: -1e9,
                  espece, vitesse: espece.vitesse, phase: i * 1.7 };
      choisirCase(z, f);
      return f;
    });
  }

  // Le poisson choisit sa prochaine case : jamais demi-tour (sauf cul-de-sac), jamais la case de départ.
  function choisirCase(z, f) {
    const sc = Math.floor(z.depart.x), sl = Math.floor(z.depart.y);
    const ici = f.vers;
    let choix = voisines(z, ici[0], ici[1]).filter(([c, l]) => !(c === sc && l === sl));
    const sansRetour = choix.filter(([c, l]) => !(c === f.de[0] && l === f.de[1]));
    if (sansRetour.length) choix = sansRetour;
    if (!choix.length) return;
    f.de = ici; f.vers = choix[Math.floor(hasardP() * choix.length)]; f.avance = 0;
  }

  function avancerPoissons(dt) {
    for (const f of poissons) {
      f.avance = Math.min(1, f.avance + f.vitesse * dt);
      const x = f.de[0] + 0.5 + (f.vers[0] - f.de[0]) * f.avance, y = f.de[1] + 0.5 + (f.vers[1] - f.de[1]) * f.avance;
      if (Math.hypot(x - f.x, y - f.y) > 1e-6) {          // il se tourne doucement dans le sens de la nage
        const cible = Math.atan2(y - f.y, x - f.x);
        let d = cible - f.angle;
        d = Math.atan2(Math.sin(d), Math.cos(d));
        f.angle += d * Math.min(1, dt * 10);
      }
      f.x = x; f.y = y;
      if (f.avance >= 1) choisirCase(principal, f);
    }
  }

  // Une bille touchée par un poisson est mangée : elle ne revient pas.
  function verifierPoissons() {
    for (const b of billes) {
      if (b.mode !== "roule") continue;
      const f = poissons.find(f => Math.hypot(f.x - b.x, f.y - b.y) < f.espece.bouche + b.rayon * 0.3);
      if (!f) continue;
      f.mange = maintenant;
      tomber(b, f, () => {
        retirer(b); mangees++;
        if (!billes.length && !billesEnAttente.length && arrivees === 0) perdre();
        else if (billes.length) annoncer("Miam ! Un poisson a mangé une bille");
      });
    }
  }

  // ---------- Niveau spatial : astéroïdes ----------
  function preparerAsteroides(z) {
    asteroides = z.asteroides.map((couloir, i) => {
      const a = { ...couloir, rayon: ASTEROIDE.rayon, vitesse: ASTEROIDE.vitesse * (1 + 0.12 * (i % 3)), sens: 1, vx: 0, vy: 0, forme: i };
      a.tour = 2 * (a.fin - a.debut + 2 * ASTEROIDE.ecart);
      a.trajet = a.tour * ((i * 0.37) % 1);              // chacun part d'un endroit différent de son trajet
      Object.assign(a, positionAsteroide(a));
      return a;
    });
  }

  // Le trajet est une boucle étroite : aller d'un côté du couloir, traversée au bout, retour de l'autre côté.
  function positionAsteroide(a) {
    const e = ASTEROIDE.ecart, L = a.fin - a.debut;
    let s = a.trajet, long, large;
    if (s < L) { long = s; large = e; }
    else if ((s -= L) < 2 * e) { long = L; large = e - s; }
    else if ((s -= 2 * e) < L) { long = L - s; large = -e; }
    else { long = 0; large = s - L - e; }
    long += a.debut + 0.5; large += a.rang + 0.5;
    return a.horizontal ? { x: long, y: large } : { x: large, y: long };
  }

  function avancerAsteroides(dt, roulent) {
    if (dt <= 0) return;
    for (const a of asteroides) {
      a.trajet = (a.trajet + a.sens * a.vitesse * dt + a.tour) % a.tour;
      const p = positionAsteroide(a);
      a.vx = (p.x - a.x) / dt; a.vy = (p.y - a.y) / dt; a.x = p.x; a.y = p.y;
      let coince = false;
      for (const b of roulent) if (Physique.contreObstacle(b, a, zone.murs)) coince = true;
      if (coince) a.sens = -a.sens;                      // jamais de bille écrasée contre un mur
    }
  }

  // Les trous qui aspirent, dans la zone affichée (pas les trous bouchés, ni la sortie d'un téléport).
  function trousAspirants(b) {
    const T = THEMES[zone.theme] || THEMES.classique;
    if (!T.aspire) return [];
    const liste = zone.arrivee ? [zone.arrivee] : [];
    if (zone === principal) zone.roses.forEach((r, i) => { if (!rosesUtilises.has(i)) liste.push(r); });
    if (!bouchonsActifs()) liste.push(...zone.pieges);
    return b ? liste.filter(p => p !== b.ignorer) : liste;
  }

  // Rien ne passe à travers un mur : on regarde quelques points entre la bille et le trou.
  function sansMur(a, p) {
    const n = Math.max(6, Math.ceil(Math.hypot(p.x - a.x, p.y - a.y) / 0.1));   // plus serré que l'épaisseur d'un mur
    for (let i = 1; i < n; i++) {
      const x = a.x + (p.x - a.x) * i / n, y = a.y + (p.y - a.y) * i / n;
      if (zone.murs.some(m => x > m.x && x < m.x + m.l && y > m.y && y < m.y + m.h)) return false;
    }
    return true;
  }

  // Gravité ajoutée par l'aspiration des trous (même unité que l'inclinaison : m/s²).
  const ACCELERATION = (5 / 7) * Physique.REGLAGES.casesParMetre * Physique.REGLAGES.sensibilite;
  function aspiration(b) {
    let ax = 0, ay = 0;
    const { portee, force } = aspirationZone();
    for (const p of trousAspirants(b)) {
      const dx = p.x - b.x, dy = p.y - b.y, d = Math.hypot(dx, dy);
      if (d >= portee || d < 1e-6 || !sansMur(b, p)) continue;
      const f = force * (1 - d / portee) / ACCELERATION;
      ax += (dx / d) * f; ay += (dy / d) * f;
    }
    return { x: ax, y: ay };
  }

  // ---------- Passage secret ----------
  // La bille a traversé le faux mur et sort du plateau : elle arrive dans la salle secrète.
  function verifierSecret(b) {
    if (zone !== principal || !principal.secret) return;
    const dehors = b.x < 0 || b.y < 0 || b.x > zone.colonnes || b.y > zone.lignes;
    if (!dehors) return;
    retirer(b);
    billesEnAttente = billes; billes = [b];
    placerBille(b, principal.secret.depart);
    entrerZone(principal.secret);
    annoncer("Passage secret ! Chaque trou mène à un autre monde : 2, 3 ou 4");
  }

  // ---------- Ce qui arrive à une bille ----------
  function verifierTrous(b) {
    const dedans = (trou, rayon) => Physique.dansLeTrou(b, trou, rayon);

    // Salle secrète : chaque trou mène directement à un niveau
    const portail = (zone.portails || []).find(p => dedans(p, RAYON_TROU * 1.15));
    if (portail) {
      tomber(b, portail, () => {
        charger(portail.niveau - 1);
        annoncer(`Passage secret : bienvenue au niveau ${portail.niveau} · ${principal.nom} !`);
      });
      return;
    }
    if (!zone.arrivee) return;

    // Arrivée du niveau : la bille est sauvée. Sortie de salle bonus : retour au niveau.
    if (dedans(zone.arrivee, RAYON_TROU)) {
      if (zone === principal) {
        tomber(b, zone.arrivee, () => { retirer(b); arrivees++; if (billes.length) annoncer("Une bille arrivée ! Amène les autres"); });
      } else {
        const salle = zone, gagne = bonusPris;
        tomber(b, zone.arrivee, () => {
          billes = billesEnAttente; billesEnAttente = [];
          const rose = principal.roses[salleCourante];
          placerBille(b, rose); billes.push(b);
          if (gagne) {
            if (salle.typeBonus in reserve) {     // bouchons, téléporteur : mis en réserve
              reserve[salle.typeBonus]++;
              annoncer(BONUS[salle.typeBonus].reserve);
            }
            if (salle.typeBonus === "multibille") {   // tout de suite : deux billes de plus, à côté du trou rose
              for (const d of [-0.12, 0.12]) billes.push(nouvelleBille({ x: rose.x + d, y: rose.y - d }));
              annoncer(`${BONUS.multibille.nom} : ${BONUS.multibille.detail}`);
            }
          }
          entrerZone(principal);
        });
      }
      return;
    }

    // Trous roses (niveau principal) : la bille part seule dans la salle bonus, les autres l'attendent.
    const versSalle = billes.some(x => x.mode === "chute" && principal.roses.includes(x.vers));
    if (zone === principal && !versSalle) {
      const i = principal.roses.findIndex((r, n) => !rosesUtilises.has(n) && dedans(r, RAYON_TROU));
      if (i >= 0) {
        rosesUtilises.add(i);
        tomber(b, principal.roses[i], () => {
          retirer(b);
          for (const autre of billes) { autre.vx = 0; autre.vy = 0; }
          billesEnAttente = billes; billes = [b];
          salleCourante = i; bonusPris = false;
          placerBille(b, principal.salles[i].depart);
          entrerZone(principal.salles[i]);
          annoncer(`Salle bonus : ramasse l'étoile, puis ressors par le trou rose`);
        });
        return;
      }
    }

    // Bonus à ramasser (salle bonus)
    if (zone.bonus && !bonusPris && Math.hypot(b.x - zone.bonus.x, b.y - zone.bonus.y) < b.rayon + 0.18) {
      bonusPris = true;
      annoncer(`Étoile ramassée : ${BONUS[zone.typeBonus].nom} ! Rejoins la sortie`);
    }

    // Trous piégés : les fixes, et les trous mobiles quand ils sont ouverts
    if (bouchonsActifs()) return;
    const loin = Math.max(RAYON_PIEGE + b.rayon, (THEMES[zone.theme] || THEMES.classique).aspire ? aspirationZone().portee + 0.3 : 0);
    if (b.ignorer && !dedans(b.ignorer, loin)) b.ignorer = null;   // sortie du téléporteur
    const ouverts = zone.pieges.concat(zone.mobiles.filter(m => etatMobile(m, tempsPartie()).mortel));
    const piege = ouverts.find(p => p !== b.ignorer && dedans(p, RAYON_PIEGE));
    if (!piege) return;
    chutes++;
    const autres = zone.pieges.filter(p => p !== piege);   // on ressort toujours par un trou fixe
    const autresBilles = billes.filter(x => x !== b && x.vers !== zone.arrivee).length;
    if (zone === principal && teleports > 0 && autres.length) {
      teleports--;
      const sortie = autres[Math.floor(Math.random() * autres.length)];
      tomber(b, piege, () => { placerBille(b, sortie); b.ignorer = sortie; annoncer("Téléportée !"); });
    } else if (zone === principal && (autresBilles > 0 || arrivees > 0)) {
      // Il reste d'autres billes (ou certaines sont déjà arrivées) : celle-ci est perdue.
      tomber(b, piege, () => { retirer(b); perdues++; annoncer("Une bille de perdue !"); });
    } else {
      tomber(b, piege, () => placerBille(b, zone.depart));
    }
  }

  // ---------- Boucle ----------
  let precedent = null;
  function boucle(t) {
    etape(t);
    requestAnimationFrame(boucle);
  }

  // Une image du jeu, à l'instant t (millisecondes).
  function etape(t) {
    if (etat === "menu") { precedent = t; return; }
    const dt = precedent === null ? 0 : Math.min((t - precedent) / 1000, 1 / 20);
    precedent = t; maintenant = t;
    const g = pourTests.forcerPente || inclinaison.lire();

    if (etat === "pret" || etat === "enCours") {
      // Roulement en 3 sous-pas, avec les chocs entre billes.
      const roulent = billes.filter(b => b.mode === "roule");
      for (let i = 0; i < 3; i++) {
        for (const b of roulent) {
          const a = aspiration(b);
          Physique.avancer(b, { x: g.x + a.x, y: g.y + a.y }, dt / 3, zone.murs);
        }
        for (let a = 0; a < roulent.length; a++)
          for (let c = a + 1; c < roulent.length; c++) Physique.entreBilles(roulent[a], roulent[c]);
        if (etat === "enCours" && zone === principal) avancerAsteroides(dt / 3, roulent);
      }
      if (etat === "pret" && billes.some(b => Math.hypot(b.x - zone.depart.x, b.y - zone.depart.y) > 0.05)) {
        etat = "enCours"; debut = t;
      }
      if (etat === "enCours") for (const b of roulent) if (b.mode === "roule") verifierTrous(b);
      if (etat === "enCours" && principal.secret) for (const b of roulent) if (b.mode === "roule") verifierSecret(b);
      if (etat === "enCours" && zone === principal && poissons.length) { avancerPoissons(dt); verifierPoissons(); }
      // Chutes et apparitions, bille par bille.
      for (const b of [...billes]) {
        if (b.mode === "chute") {
          b.anim = Math.min(1, b.anim + dt / DUREE_CHUTE);
          b.x += (b.vers.x - b.x) * Math.min(1, dt * 12);
          b.y += (b.vers.y - b.y) * Math.min(1, dt * 12);
          if (b.anim >= 1) { b.mode = "fini"; b.suite(); }
        } else if (b.mode === "apparition") {
          b.anim = Math.min(1, b.anim + dt / DUREE_APPARITION);
          if (b.anim >= 1) b.mode = "roule";
        }
      }
      // Plus aucune bille en jeu, et au moins une arrivée : le niveau est terminé.
      if (etat === "enCours" && zone === principal && !billes.length && !billesEnAttente.length && arrivees > 0) gagner();
    }
    // Les trous mobiles du niveau vivent pendant toute la partie, même pendant une salle bonus.
    if (debut !== null && finTemps === null && principal.mobiles.length) {
      avancerMobiles(principal, tempsPartie(), dt);
      surveillerVolcan(tempsPartie());
    }
    // Le chrono tourne pendant toute la partie (salles bonus comprises) et s'arrête à l'arrivée.
    if (debut !== null) ui.chrono.textContent = formater(finTemps ?? (t - debut) / 1000);
    afficherStatut();
    afficherReserve();

    if (debug) ui.mesures.textContent = `${inclinaison.source} gx ${g.x.toFixed(2)} gy ${g.y.toFixed(2)}`
      + (inclinaison.orientation ? ` écran ${inclinaison.orientation}` : "") + (inclinaison.erreur ? ` ⚠ ${inclinaison.erreur}` : "");
    dessiner(g, t);
  }

  // ---------- Dessin ----------
  const MARGE = 0.35;
  const BANDE_BAS = 62;               // pixels libres sous le plateau, pour les boutons de bonus                 // cadre autour du labyrinthe, en cases

  function dimensionner() {
    const dpr = window.devicePixelRatio || 1;
    cv.width = innerWidth * dpr; cv.height = innerHeight * dpr;
    cv.style.width = innerWidth + "px"; cv.style.height = innerHeight + "px";
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const dessin = peindrePlateau(zone, innerWidth, innerHeight, dpr, { salle: zone !== principal && zone !== principal.secret, fermes: rosesUtilises, bas: BANDE_BAS });
    ({ echelle, ox, oy } = dessin);
    plateau = dessin.image;
  }

  // Plateau d'une zone (sol, trous, murs) dans une image de largeur × hauteur pixels :
  // l'écran de jeu, ou une vignette du menu. Peint une fois à chaque entrée dans la zone.
  function peindrePlateau(z, largeur, hauteur, dpr, { salle = false, fermes = new Set(), fondEcran = "#111", bas = 0 } = {}) {
    // « bas » : bande laissée libre en bas de l'écran (boutons des bonus en réserve).
    const echelle = Math.min(largeur / (z.colonnes + 2 * MARGE), (hauteur - bas) / (z.lignes + 2 * MARGE));
    const ox = (largeur - z.colonnes * echelle) / 2, oy = (hauteur - bas - z.lignes * echelle) / 2;
    const marge = MARGE;
    const c = document.createElement("canvas");
    c.width = Math.round(largeur * dpr); c.height = Math.round(hauteur * dpr);
    const k = c.getContext("2d");
    k.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (fondEcran) { k.fillStyle = fondEcran; k.fillRect(0, 0, largeur, hauteur); }

    // Un trou : fond noir en dégradé, anneau de couleur.
    function trou(k, p, rayon, anneau, bord) {
      const x = ox + p.x * echelle, y = oy + p.y * echelle, r = rayon * echelle;
      const fond = k.createRadialGradient(x - r * 0.3, y - r * 0.3, r * 0.1, x, y, r);
      fond.addColorStop(0, "#000"); fond.addColorStop(0.8, "#0a0a0a"); fond.addColorStop(1, bord);
      k.fillStyle = fond; k.beginPath(); k.arc(x, y, r, 0, 2 * Math.PI); k.fill();
      k.strokeStyle = anneau; k.lineWidth = Math.max(1.5, r * 0.14);
      k.beginPath(); k.arc(x, y, r + k.lineWidth / 2, 0, 2 * Math.PI); k.stroke();
    }

    const T = THEMES[z.theme] || THEMES.classique;
    const L = z.colonnes * echelle, H = z.lignes * echelle, m = marge * echelle;
    // Cadre sombre (rose foncé dans une salle bonus)
    arrondi(k, ox - m, oy - m, L + 2 * m, H + 2 * m, m * 0.5);
    k.fillStyle = !salle ? T.cadre : "#3a0f2e"; k.fill();
    // Sol
    const sol = T.sol || z.sol;
    const fond = k.createLinearGradient(ox, oy, ox, oy + H);
    fond.addColorStop(0, sol[0]); fond.addColorStop(1, sol[1]);
    k.fillStyle = fond; k.fillRect(ox, oy, L, H);
    const pas = z.epaisseur * echelle;
    if (T.quadrillage) {                   // fin quadrillage à la taille des blocs
      k.strokeStyle = T.quadrillage; k.lineWidth = 1;
      k.beginPath();
      for (let x = ox - pas / 2; x <= ox + L; x += pas) { k.moveTo(x, oy); k.lineTo(x, oy + H); }
      for (let y = oy - pas / 2; y <= oy + H; y += pas) { k.moveTo(ox, y); k.lineTo(ox + L, y); }
      k.stroke();
    }
    if (T.lave) peindreLave(k, ox, oy, L, H, echelle);
    if (T.eau) peindreEau(k, ox, oy, L, H, echelle);
    if (T.nebuleuse) peindreNebuleuse(k, ox, oy, L, H, echelle);
    if (T.etoiles) {                       // ciel étoilé
      let graine = 9;
      const hasard = () => ((graine = (graine * 16807) % 2147483647) / 2147483647);
      for (let i = 0; i < z.colonnes * z.lignes * 6; i++) {
        k.fillStyle = `rgba(255,255,255,${0.2 + hasard() * 0.6})`;
        k.beginPath(); k.arc(ox + hasard() * L, oy + hasard() * H, 0.5 + hasard() * 1.6, 0, 2 * Math.PI); k.fill();
      }
    }
    const px = p => ox + p.x * echelle, py = p => oy + p.y * echelle;
    // Arrivée (jaune, ou turquoise sur la lave) ou sortie de salle (rose)
    for (const p of z.portails || []) {     // sorties de la salle secrète, numérotées
      const x = px(p), y = py(p), rr = RAYON_TROU * echelle * 1.15, P = PORTAILS[p.niveau];
      const fondP = k.createRadialGradient(x, y, rr * 0.1, x, y, rr);
      fondP.addColorStop(0, P.fond[0]); fondP.addColorStop(1, P.fond[1]);
      k.fillStyle = fondP; k.beginPath(); k.arc(x, y, rr, 0, 2 * Math.PI); k.fill();
      k.strokeStyle = P.anneau; k.lineWidth = Math.max(2, rr * 0.18); k.stroke();
      k.fillStyle = "#fff"; k.font = `700 ${Math.round(rr * 1.1)}px sans-serif`;
      k.textAlign = "center"; k.textBaseline = "middle";
      k.strokeStyle = "rgba(0,0,0,0.6)"; k.lineWidth = 3; k.strokeText(String(p.niveau), x, y + 1);
      k.fillText(String(p.niveau), x, y + 1);
    }
    if (!z.arrivee) { /* salle secrète : pas d'arrivée */ }
    else if (T.trousEau) trouEau(k, px(z.arrivee), py(z.arrivee), RAYON_TROU * echelle, salle ? EAU_ROSE : EAU_ARRIVEE);
    else if (T.trousNoirs) trouNoir(k, px(z.arrivee), py(z.arrivee), RAYON_TROU * echelle, salle ? NOIR_ROSE : NOIR_ARRIVEE);
    else if (!salle) trou(k, z.arrivee, RAYON_TROU, T.arrivee[0], T.arrivee[1]);
    else if (T.crateres) cratere(k, ox + z.arrivee.x * echelle, oy + z.arrivee.y * echelle, RAYON_TROU * echelle, 1, LAVE_ROSE);
    else trou(k, z.arrivee, RAYON_TROU, "#ff5fb4", "#4a1236");
    // Trous roses : ouverts, ou refermés une fois utilisés
    z.roses.forEach((r, i) => {
      if (!fermes.has(i)) {               // ouvert : trou rose, ou cratère de lave rose dans le volcan
        if (T.crateres) cratere(k, ox + r.x * echelle, oy + r.y * echelle, RAYON_TROU * echelle, 1, LAVE_ROSE);
        else if (T.trousEau) trouEau(k, px(r), py(r), RAYON_TROU * echelle, EAU_ROSE);
        else if (T.trousNoirs) trouNoir(k, px(r), py(r), RAYON_TROU * echelle, NOIR_ROSE);
        else trou(k, r, RAYON_TROU, "#ff5fb4", "#4a1236");
        return;
      }
      const x = ox + r.x * echelle, y = oy + r.y * echelle, rr = RAYON_TROU * echelle;
      k.fillStyle = "rgba(255,95,180,0.25)"; k.beginPath(); k.arc(x, y, rr, 0, 2 * Math.PI); k.fill();
      k.strokeStyle = "rgba(255,95,180,0.5)"; k.lineWidth = 2; k.setLineDash([5, 5]);
      k.beginPath(); k.arc(x, y, rr, 0, 2 * Math.PI); k.stroke(); k.setLineDash([]);
    });
    // Trous piégés : plus petits, cerclés de rouge ; cratères de lave dans le volcan
    for (const p of z.pieges) {
      if (T.crateres) cratere(k, ox + p.x * echelle, oy + p.y * echelle, RAYON_PIEGE * echelle);
      else if (T.trousEau) trouEau(k, px(p), py(p), RAYON_PIEGE * echelle);
      else if (T.trousNoirs) trouNoir(k, px(p), py(p), RAYON_PIEGE * echelle);
      else trou(k, p, RAYON_PIEGE, "#e5482f", "#3a0d0d");
    }
    // Départ : petit rond clair
    const sx = ox + z.depart.x * echelle, sy = oy + z.depart.y * echelle;
    k.strokeStyle = T.depart; k.lineWidth = 2;
    k.beginPath(); k.arc(sx, sy, RAYON_TROU * echelle * 0.9, 0, 2 * Math.PI); k.stroke();
    // Murs : arêtes de roche d'un seul tenant (volcan), ou blocs carrés en relief.
    if (T.murs === "roche") { peindreRoche(k, z, ox, oy, echelle); return { image: c, echelle, ox, oy }; }
    if (T.murs === "glace") { peindreGlace(k, z, ox, oy, echelle); return { image: c, echelle, ox, oy }; }
    // Blocs : chaque bloc n'est dessiné qu'une fois, même là où deux murs se croisent.
    const blocs = new Set(), e = z.epaisseur;
    const blocsSecrets = new Set();
    for (const w of z.murs.concat(z.secrets || [])) {
      const i0 = Math.round((w.x + e / 2) / e), i1 = Math.round((w.x + w.l - e / 2) / e);
      const j0 = Math.round((w.y + e / 2) / e), j1 = Math.round((w.y + w.h - e / 2) / e);
      for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) {
        blocs.add(i + "," + j);
        if ((z.secrets || []).includes(w)) blocsSecrets.add(i + "," + j);
      }
    }
    for (const w of z.murs) {             // un bloc partagé avec un vrai mur reste un vrai mur
      const i0 = Math.round((w.x + e / 2) / e), i1 = Math.round((w.x + w.l - e / 2) / e);
      const j0 = Math.round((w.y + e / 2) / e), j1 = Math.round((w.y + w.h - e / 2) / e);
      for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) blocsSecrets.delete(i + "," + j);
    }
    k.fillStyle = T.ombreMur;                          // ombre portée
    for (const b of blocs) {
      const [i, j] = b.split(",").map(Number);
      k.fillRect(ox + (i - 0.5) * pas + pas * 0.18, oy + (j - 0.5) * pas + pas * 0.22, pas, pas);
    }
    for (const b of blocs) {
      const [i, j] = b.split(",").map(Number);
      bloc(k, ox + (i - 0.5) * pas, oy + (j - 0.5) * pas, pas, T.bloc);
    }
    // Faux mur : une toute petite fêlure, pour les plus observateurs.
    k.strokeStyle = "rgba(5,15,40,0.55)"; k.lineWidth = 1;
    for (const b of blocsSecrets) {
      const [i, j] = b.split(",").map(Number);
      const x = ox + (i - 0.5) * pas, y = oy + (j - 0.5) * pas;
      k.beginPath(); k.moveTo(x + pas * 0.3, y + pas * 0.2); k.lineTo(x + pas * 0.55, y + pas * 0.5); k.lineTo(x + pas * 0.4, y + pas * 0.8); k.stroke();
    }
    return { image: c, echelle, ox, oy };
  }

  // Un bloc carré façon jeu de blocs : biseau clair en haut à gauche, sombre en bas à droite.
  function bloc(k, x, y, t, [face, haut, gauche, bas, droite]) {
    const b = t * 0.18;
    k.fillStyle = face; k.fillRect(x, y, t, t);
    k.fillStyle = haut;                              // haut
    k.beginPath(); k.moveTo(x, y); k.lineTo(x + t, y); k.lineTo(x + t - b, y + b); k.lineTo(x + b, y + b); k.fill();
    k.fillStyle = gauche;                            // gauche
    k.beginPath(); k.moveTo(x, y); k.lineTo(x + b, y + b); k.lineTo(x + b, y + t - b); k.lineTo(x, y + t); k.fill();
    k.fillStyle = bas;                               // bas
    k.beginPath(); k.moveTo(x, y + t); k.lineTo(x + b, y + t - b); k.lineTo(x + t - b, y + t - b); k.lineTo(x + t, y + t); k.fill();
    k.fillStyle = droite;                            // droite
    k.beginPath(); k.moveTo(x + t, y); k.lineTo(x + t, y + t); k.lineTo(x + t - b, y + t - b); k.lineTo(x + t - b, y + b); k.fill();
    k.strokeStyle = "rgba(5,15,40,0.6)"; k.lineWidth = 1; k.strokeRect(x + 0.5, y + 0.5, t - 1, t - 1);
  }

  // Murs en roche volcanique : tous les murs forment une seule forme (pas de raccords visibles),
  // avec une ombre, une lueur de lave tout autour, un bord éclairé en haut à gauche et du grain.
  // Tous les murs d'une zone en un seul chemin (décalé de dx, dy ; grossi de « gonfle » pixels).
  function formeMurs(z, ox, oy, echelle) {
    const rayon = (z.epaisseur / 2) * echelle;
    return (dx = 0, dy = 0, gonfle = 0) => {
      const p = new Path2D();
      for (const w of z.murs) {
        const x = ox + w.x * echelle - gonfle + dx, y = oy + w.y * echelle - gonfle + dy;
        const l = w.l * echelle + 2 * gonfle, h = w.h * echelle + 2 * gonfle, r = Math.min(rayon + gonfle, l / 2, h / 2);
        p.moveTo(x + r, y); p.arcTo(x + l, y, x + l, y + h, r); p.arcTo(x + l, y + h, x, y + h, r);
        p.arcTo(x, y + h, x, y, r); p.arcTo(x, y, x + l, y, r); p.closePath();
      }
      return p;
    };
  }

  function peindreRoche(k, z, ox, oy, echelle) {
    const forme = formeMurs(z, ox, oy, echelle);
    const corps = forme();
    k.fillStyle = "rgba(90,20,0,0.5)"; k.fill(forme(echelle * 0.04, echelle * 0.05));      // ombre portée
    k.save();                                                                             // lueur de lave
    k.shadowColor = "rgba(255,90,0,0.9)"; k.shadowBlur = echelle * 0.12;
    k.fillStyle = "#ff7a1a"; k.fill(forme(0, 0, echelle * 0.025));
    k.restore();
    k.save(); k.clip(corps);
    const bas = oy + z.lignes * echelle;
    k.fillStyle = "#7a675d"; k.fill(corps);                                               // bord éclairé
    const roche = k.createLinearGradient(0, oy, 0, bas);
    roche.addColorStop(0, "#463a35"); roche.addColorStop(1, "#2b2321");
    k.fillStyle = roche; k.fill(forme(echelle * 0.03, echelle * 0.03));
    let graine = 5;
    const hasard = () => ((graine = (graine * 16807) % 2147483647) / 2147483647);
    for (const w of z.murs) {                                                             // grain de la pierre
      const n = Math.ceil(w.l * w.h * 260);
      for (let i = 0; i < n; i++) {
        const x = ox + (w.x + hasard() * w.l) * echelle, y = oy + (w.y + hasard() * w.h) * echelle;
        k.fillStyle = hasard() < 0.5 ? "rgba(0,0,0,0.35)" : "rgba(150,125,110,0.3)";
        k.fillRect(x, y, 1 + hasard() * 2, 1 + hasard() * 2);
      }
    }
    k.restore();
  }

  // Murs de glace : blocs translucides bleu pâle, bord éclairé, reflets et petites fêlures blanches.
  function peindreGlace(k, z, ox, oy, echelle) {
    const forme = formeMurs(z, ox, oy, echelle);
    const corps = forme();
    k.fillStyle = "rgba(0,35,80,0.35)"; k.fill(forme(echelle * 0.05, echelle * 0.06));   // ombre dans l'eau
    k.save();                                                                          // reflet froid autour
    k.shadowColor = "rgba(220,250,255,0.9)"; k.shadowBlur = echelle * 0.1;
    k.fillStyle = "rgba(230,250,255,0.9)"; k.fill(forme(0, 0, echelle * 0.015));
    k.restore();
    k.save(); k.clip(corps);
    k.fillStyle = "#ffffff"; k.fill(corps);                                            // arête éclairée
    const glace = k.createLinearGradient(ox, oy, ox + z.colonnes * echelle, oy + z.lignes * echelle);
    glace.addColorStop(0, "#c9f2ff"); glace.addColorStop(0.5, "#93d9f5"); glace.addColorStop(1, "#6cb8e6");
    k.fillStyle = glace; k.fill(forme(echelle * 0.025, echelle * 0.025));
    k.strokeStyle = "rgba(255,255,255,0.75)"; k.lineWidth = Math.max(1, echelle * 0.012);   // reflets en biais
    const diag = (z.colonnes + z.lignes) * echelle;
    k.beginPath();
    for (let d = -diag; d < diag; d += echelle * 0.55) {
      k.moveTo(ox + d, oy + z.lignes * echelle); k.lineTo(ox + d + z.lignes * echelle * 0.6, oy);
    }
    k.stroke();
    let graine = 7;
    const hasard = () => ((graine = (graine * 16807) % 2147483647) / 2147483647);
    k.strokeStyle = "rgba(255,255,255,0.9)"; k.lineWidth = 1;                         // fêlures
    for (const w of z.murs) {
      const n = Math.ceil(w.l * w.h * 40);
      for (let i = 0; i < n; i++) {
        let x = ox + (w.x + hasard() * w.l) * echelle, y = oy + (w.y + hasard() * w.h) * echelle;
        k.beginPath(); k.moveTo(x, y);
        for (let j = 0; j < 3; j++) { x += (hasard() - 0.5) * echelle * 0.12; y += (hasard() - 0.5) * echelle * 0.12; k.lineTo(x, y); }
        k.stroke();
      }
    }
    k.restore();
  }

  // Eau : reflets de lumière ondulants (caustiques) et quelques zones plus sombres.
  function peindreEau(k, ox, oy, L, H, echelle) {
    let graine = 3;
    const hasard = () => ((graine = (graine * 16807) % 2147483647) / 2147483647);
    k.save(); k.beginPath(); k.rect(ox, oy, L, H); k.clip();
    const surface = (L * H) / (echelle * echelle);
    for (let i = 0; i < surface * 0.6; i++) {          // zones plus profondes
      const x = ox + hasard() * L, y = oy + hasard() * H, r = echelle * (0.3 + hasard() * 0.5);
      k.fillStyle = `rgba(0,40,110,${0.06 + hasard() * 0.1})`;
      k.beginPath(); k.ellipse(x, y, r * (1.2 + hasard()), r, hasard() * Math.PI, 0, 2 * Math.PI); k.fill();
    }
    k.lineCap = "round"; k.lineJoin = "round";
    for (let i = 0; i < surface * 3; i++) {            // filets de lumière
      let x = ox + hasard() * L, y = oy + hasard() * H, a = hasard() * 2 * Math.PI;
      k.strokeStyle = `rgba(220,250,255,${0.18 + hasard() * 0.3})`;
      k.lineWidth = 1 + hasard() * 2;
      k.beginPath(); k.moveTo(x, y);
      for (let j = 0; j < 3 + hasard() * 3; j++) {
        a += (hasard() - 0.5) * 2.2;
        x += Math.cos(a) * echelle * 0.16; y += Math.sin(a) * echelle * 0.16;
        k.lineTo(x, y);
      }
      k.stroke();
    }
    k.restore();
  }

  // Nébuleuse : grands nuages de gaz colorés, très doux, derrière les étoiles.
  function peindreNebuleuse(k, ox, oy, L, H, echelle) {
    let graine = 21;
    const hasard = () => ((graine = (graine * 16807) % 2147483647) / 2147483647);
    k.save(); k.beginPath(); k.rect(ox, oy, L, H); k.clip();
    const teintes = ["120,60,200", "40,110,220", "200,50,140", "30,150,170"];
    for (let i = 0; i < 16; i++) {
      const x = ox + hasard() * L, y = oy + hasard() * H, r = echelle * (1 + hasard() * 1.8), teinte = teintes[i % 4];
      const nuage = k.createRadialGradient(x, y, 0, x, y, r);
      nuage.addColorStop(0, `rgba(${teinte},0.28)`); nuage.addColorStop(1, `rgba(${teinte},0)`);
      k.fillStyle = nuage; k.fillRect(x - r, y - r, 2 * r, 2 * r);
    }
    k.restore();
  }

  // Lave dorée : croûtes refroidies et fissures brillantes, dessin pseudo-aléatoire mais stable.
  function peindreLave(k, ox, oy, L, H, echelle) {
    let graine = 11;
    const hasard = () => ((graine = (graine * 16807) % 2147483647) / 2147483647);
    k.save(); k.beginPath(); k.rect(ox, oy, L, H); k.clip();
    const surface = (L * H) / (echelle * echelle);
    for (let i = 0; i < surface * 1.2; i++) {          // croûtes sombres
      const x = ox + hasard() * L, y = oy + hasard() * H, r = echelle * (0.08 + hasard() * 0.25);
      k.fillStyle = `rgba(${120 + hasard() * 40 | 0},${45 + hasard() * 30 | 0},0,${0.12 + hasard() * 0.22})`;
      k.beginPath(); k.ellipse(x, y, r * (1 + hasard()), r, hasard() * Math.PI, 0, 2 * Math.PI); k.fill();
    }
    k.lineCap = "round";
    for (let i = 0; i < surface * 0.5; i++) {          // fissures incandescentes
      let x = ox + hasard() * L, y = oy + hasard() * H, a = hasard() * 2 * Math.PI;
      k.strokeStyle = `rgba(255,250,${180 + hasard() * 75 | 0},${0.35 + hasard() * 0.4})`;
      k.lineWidth = 0.8 + hasard() * 1.6;
      k.beginPath(); k.moveTo(x, y);
      for (let j = 0; j < 4 + hasard() * 5; j++) {
        a += (hasard() - 0.5) * 1.4;
        x += Math.cos(a) * echelle * 0.12; y += Math.sin(a) * echelle * 0.12;
        k.lineTo(x, y);
      }
      k.stroke();
    }
    k.restore();
  }

  function arrondi(k, x, y, l, h, r) {
    r = Math.min(r, l / 2, h / 2);
    k.beginPath();
    k.moveTo(x + r, y); k.arcTo(x + l, y, x + l, y + h, r); k.arcTo(x + l, y + h, x, y + h, r);
    k.arcTo(x, y + h, x, y, r); k.arcTo(x, y, x + l, y, r); k.closePath();
  }

  function etoile(x, y, r, pointes = 5) {
    ctx.beginPath();
    for (let i = 0; i < pointes * 2; i++) {
      const a = -Math.PI / 2 + (i * Math.PI) / pointes, rr = i % 2 ? r * 0.45 : r;
      i ? ctx.lineTo(x + rr * Math.cos(a), y + rr * Math.sin(a)) : ctx.moveTo(x + rr * Math.cos(a), y + rr * Math.sin(a));
    }
    ctx.closePath();
  }

  // Éléments animés, dessinés à chaque image par-dessus le plateau.
  // Un trou mobile, selon sa phase.
  function dessinerMobile(m, t) {
    const x = ox + m.x * echelle, y = oy + m.y * echelle, r = RAYON_PIEGE * echelle;
    const { phase, p } = etatMobile(m, tempsPartie());
    const fissures = (n, longueur, alpha, teinte = "120,30,0") => {
      ctx.strokeStyle = `rgba(${teinte},${alpha})`; ctx.lineWidth = Math.max(1.5, r * 0.1); ctx.lineCap = "round";
      for (let i = 0; i < n; i++) {
        const a = i * 2.39 + m.x;
        ctx.beginPath(); ctx.moveTo(x, y);
        ctx.lineTo(x + Math.cos(a) * r * longueur * 0.5, y + Math.sin(a + 0.4) * r * longueur * 0.5);
        ctx.lineTo(x + Math.cos(a + 0.3) * r * longueur, y + Math.sin(a + 0.1) * r * longueur);
        ctx.stroke();
      }
    };
    if (m.type === "effondrement") {
      if (phase === "dort") return;
      if (phase === "ferme") {                         // zone fragile, à peine visible
        ctx.fillStyle = "rgba(110,40,0,0.18)"; ctx.beginPath(); ctx.arc(x, y, r, 0, 2 * Math.PI); ctx.fill();
      } else if (phase === "fissure") {                // avertissement : le sol se fend et tremble
        const dx = Math.sin(t / 25) * r * 0.06 * p;
        ctx.save(); ctx.translate(dx, 0);
        ctx.fillStyle = `rgba(110,40,0,${0.2 + 0.3 * p})`; ctx.beginPath(); ctx.arc(x, y, r, 0, 2 * Math.PI); ctx.fill();
        fissures(3 + Math.floor(p * 5), 0.6 + 0.8 * p, 0.6 + 0.4 * p);
        ctx.restore();
      } else {                                         // effondré : le cratère s'ouvre
        cratere(ctx, x, y, r * Math.min(1, 0.4 + p * 6), 1);
      }
    } else {
      if (phase === "dort") {                          // cratère éteint, bouché par la roche
        ctx.fillStyle = "#3a2a22"; ctx.beginPath(); ctx.arc(x, y, r * 1.1, 0, 2 * Math.PI); ctx.fill();
        ctx.strokeStyle = "#5c4436"; ctx.lineWidth = 2; ctx.stroke();
        return;
      }
      if (phase === "ouvert") cratere(ctx, x, y, r, 0.8 + 0.2 * Math.sin(t / 200));
      else if (phase === "refroidit") {                // la lave noircit : encore dangereux
        cratere(ctx, x, y, r, 1 - p);
        ctx.fillStyle = `rgba(40,25,20,${0.85 * p})`; ctx.beginPath(); ctx.arc(x, y, r, 0, 2 * Math.PI); ctx.fill();
      } else {                                         // bouché par la lave refroidie
        ctx.fillStyle = "#3a2a22"; ctx.beginPath(); ctx.arc(x, y, r * 1.1, 0, 2 * Math.PI); ctx.fill();
        ctx.strokeStyle = "#5c4436"; ctx.lineWidth = 2; ctx.stroke();
        if (p > 0.7) {                                 // ça se remet à rougeoyer : il va se rouvrir
          fissures(5, 0.9, (p - 0.7) / 0.3, "255,120,0");
        }
      }
    }
  }

  // Tourbillon animé autour d'un trou qui aspire : des filets d'eau tournent en spirale vers le centre.
  function dessinerTourbillon(p, rayonTrou, t, teinte) {
    const x = ox + p.x * echelle, y = oy + p.y * echelle;
    const R = ASPIRATION.portee * echelle * 0.85, r0 = rayonTrou * echelle;
    const rot = -t / 450;
    ctx.lineCap = "round";
    for (let bras = 0; bras < 4; bras++) {
      ctx.beginPath();
      for (let i = 0; i <= 16; i++) {
        const u = i / 16, rr = R - (R - r0) * u, a = rot + bras * Math.PI / 2 + u * 2.4;
        i ? ctx.lineTo(x + rr * Math.cos(a), y + rr * Math.sin(a)) : ctx.moveTo(x + rr * Math.cos(a), y + rr * Math.sin(a));
      }
      ctx.strokeStyle = teinte; ctx.lineWidth = Math.max(2, echelle * 0.035); ctx.stroke();
    }
  }

  // Un astéroïde : caillou irrégulier qui tourne sur lui-même, avec quelques cratères.
  function dessinerAsteroide(a, t) {
    const x = ox + a.x * echelle, y = oy + a.y * echelle, r = a.rayon * echelle;
    ctx.save(); ctx.translate(x, y); ctx.rotate(t / 700 * (a.forme % 2 ? -1 : 1));
    ctx.beginPath();
    for (let i = 0; i < 11; i++) {
      const angle = (i / 11) * 2 * Math.PI, rr = r * (1.04 + 0.12 * Math.sin(i * 2.9 + a.forme * 1.7));
      i ? ctx.lineTo(rr * Math.cos(angle), rr * Math.sin(angle)) : ctx.moveTo(rr, 0);
    }
    ctx.closePath();
    ctx.fillStyle = "#a9794f"; ctx.fill();
    ctx.strokeStyle = "#ffd9a8"; ctx.lineWidth = Math.max(1.5, r * 0.12); ctx.stroke();
    ctx.fillStyle = "rgba(60,35,18,0.7)";
    for (const [cx, cy, cr] of [[-0.35, -0.25, 0.25], [0.35, 0.1, 0.2], [-0.1, 0.5, 0.17]]) {
      ctx.beginPath(); ctx.arc(cx * r, cy * r, cr * r, 0, 2 * Math.PI); ctx.fill();
    }
    ctx.restore();
  }

  // Un poisson glouton, selon son espèce : queue qui bat, bouche qui s'ouvre pour manger.
  function dessinerPoisson(f, t) {
    const E = f.espece;
    const x = ox + f.x * echelle, y = oy + f.y * echelle, L = echelle * E.L, H = echelle * E.H;
    const queue = Math.sin(t / (E.nom === "globe" ? 180 : 110) + f.phase) * 0.5;
    const ouvre = Math.max(0, 1 - (t - f.mange) / 500);           // bouche grande ouverte juste après
    ctx.save(); ctx.translate(x, y);
    ctx.fillStyle = "rgba(0,25,60,0.3)";                            // ombre au fond de l'eau
    ctx.beginPath(); ctx.ellipse(4, 6, L * 1.1, H * 1.1, f.angle, 0, 2 * Math.PI); ctx.fill();
    ctx.rotate(f.angle);
    // Le globe gonfle et dégonfle doucement
    if (E.nom === "globe") { const g = 1 + 0.06 * Math.sin(t / 300 + f.phase); ctx.scale(g, g); }
    ctx.lineJoin = "round";
    ctx.save(); ctx.translate(-L * 0.85, 0); ctx.rotate(queue);     // queue
    ctx.fillStyle = E.queue;
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(-L * 0.7, -H * 0.95); ctx.lineTo(-L * 0.55, 0); ctx.lineTo(-L * 0.7, H * 0.95); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = E.contour; ctx.lineWidth = 1.2; ctx.stroke();
    ctx.restore();
    if (E.piquants) {                                                 // piquants du poisson-globe
      ctx.strokeStyle = E.contour; ctx.lineWidth = 1.5;
      for (let i = 0; i < 14; i++) {
        const a = (i / 14) * 2 * Math.PI;
        ctx.beginPath(); ctx.moveTo(Math.cos(a) * L * 0.95, Math.sin(a) * H * 0.95);
        ctx.lineTo(Math.cos(a) * L * 1.28, Math.sin(a) * H * 1.28); ctx.stroke();
      }
    } else {                                                          // nageoire du dessus
      ctx.fillStyle = E.queue; ctx.strokeStyle = E.contour; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.moveTo(-L * 0.3, -H * 0.8); ctx.quadraticCurveTo(0, -H * 1.6, L * 0.3, -H * 0.85); ctx.closePath(); ctx.fill(); ctx.stroke();
    }
    const corps = new Path2D();                                       // corps (bouche en coin, ouverte ou non)
    const b = 0.18 + 0.5 * ouvre;
    corps.ellipse(0, 0, L, H, 0, b, 2 * Math.PI - b);
    corps.lineTo(L * 0.35, 0); corps.closePath();
    const peau = ctx.createLinearGradient(0, -H, 0, H);
    peau.addColorStop(0, E.corps[0]); peau.addColorStop(0.5, E.corps[1]); peau.addColorStop(1, E.corps[2]);
    ctx.fillStyle = peau; ctx.fill(corps);
    ctx.save(); ctx.clip(corps);
    if (E.rayures) for (const rx of [L * 0.3, -L * 0.35]) {          // rayures blanches cerclées de noir
      ctx.fillStyle = "#fff"; ctx.strokeStyle = "#1a1a1a"; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.ellipse(rx, 0, L * 0.12, H * 1.2, 0, 0, 2 * Math.PI); ctx.fill(); ctx.stroke();
    }
    if (E.taches) {                                                   // taches brunes
      ctx.fillStyle = "rgba(120,80,0,0.45)";
      for (const [tx, ty, tr] of [[-0.3, -0.4, 0.12], [0.05, -0.55, 0.1], [-0.55, 0.05, 0.1], [0.2, -0.15, 0.08]]) {
        ctx.beginPath(); ctx.arc(tx * L, ty * H, tr * L, 0, 2 * Math.PI); ctx.fill();
      }
    }
    if (E.masque) {                                                   // motif noir du chirurgien bleu
      ctx.fillStyle = "#0a1030";
      ctx.beginPath(); ctx.moveTo(L * 0.4, -H * 0.6); ctx.quadraticCurveTo(-L * 0.2, -H * 0.1, -L * 0.85, -H * 0.5);
      ctx.quadraticCurveTo(-L * 0.3, H * 0.4, L * 0.15, -H * 0.15); ctx.closePath(); ctx.fill();
    }
    ctx.restore();
    ctx.strokeStyle = E.contour; ctx.lineWidth = 1.5; ctx.stroke(corps);
    if (E.dents || ouvre > 0) {                                       // dents (toujours, chez le piranha)
      const o = Math.max(ouvre, E.dents ? 0.35 : 0);
      ctx.fillStyle = "#fff";
      for (const sg of [-1, 1]) for (const dx of [0.62, 0.78]) {
        ctx.beginPath(); ctx.moveTo(L * dx, sg * H * (0.18 + 0.25 * o)); ctx.lineTo(L * (dx + 0.06), sg * H * 0.05); ctx.lineTo(L * (dx + 0.12), sg * H * (0.18 + 0.25 * o)); ctx.fill();
      }
    }
    ctx.fillStyle = "#fff"; ctx.beginPath(); ctx.arc(L * 0.5, -H * 0.38, H * 0.27, 0, 2 * Math.PI); ctx.fill();   // œil
    ctx.fillStyle = "#000"; ctx.beginPath(); ctx.arc(L * 0.55, -H * 0.38, H * 0.14, 0, 2 * Math.PI); ctx.fill();
    if (E.sourcils) {                                                 // le piranha a l'air méchant
      ctx.strokeStyle = "#111"; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(L * 0.3, -H * 0.75); ctx.lineTo(L * 0.72, -H * 0.5); ctx.stroke();
    }
    ctx.restore();
  }

  function dessinerEffets(t) {
    const pulse = 0.5 + 0.5 * Math.sin(t / 250);
    const T = THEMES[zone.theme] || THEMES.classique;
    if (T.aspire) {
      const teintes = T.tourbillon || { piege: "rgba(235,252,255,0.7)", arrivee: "rgba(255,235,150,0.8)" };
      for (const p of trousAspirants()) {
        const rose = zone.roses.includes(p) || (zone !== principal && p === zone.arrivee);
        dessinerTourbillon(p, p === zone.arrivee || rose ? RAYON_TROU : RAYON_PIEGE, t,
          rose ? "rgba(255,170,220,0.75)" : p === zone.arrivee ? teintes.arrivee : teintes.piege);
      }
    }
    for (const m of zone.mobiles) dessinerMobile(m, t);
    // Étoile du bonus, qui palpite
    if (zone.bonus && !bonusPris) {
      const x = ox + zone.bonus.x * echelle, y = oy + zone.bonus.y * echelle, r = echelle * (0.2 + 0.03 * pulse);
      ctx.fillStyle = "rgba(20,10,40,0.55)";            // disque sombre : l'étoile se voit même sur la lave
      ctx.beginPath(); ctx.arc(x, y, r * 1.45, 0, 2 * Math.PI); ctx.fill();
      ctx.save();
      ctx.shadowColor = "#ffe27a"; ctx.shadowBlur = 12 + 10 * pulse;
      etoile(x, y, r); ctx.fillStyle = "#ffd23f"; ctx.fill();
      ctx.lineWidth = 2; ctx.strokeStyle = "#b8860b"; ctx.stroke();
      ctx.restore();
    }
    // Trous roses encore ouverts : halo qui palpite
    if (zone === principal) zone.roses.forEach((r, i) => {
      if (rosesUtilises.has(i)) return;
      const x = ox + r.x * echelle, y = oy + r.y * echelle;
      ctx.strokeStyle = `rgba(255,95,180,${0.25 + 0.35 * pulse})`; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(x, y, RAYON_TROU * echelle * (1.25 + 0.15 * pulse), 0, 2 * Math.PI); ctx.stroke();
    });
    // Bouchons de liège sur les trous rouges, avec un anneau qui montre le temps restant
    if (bouchonsActifs()) {
      const reste = Math.min(1, (bouchonsJusqua - t) / (DUREE_BOUCHONS * 1000));
      const clignote = reste < 0.25 && Math.floor(t / 150) % 2;   // les 2,5 dernières secondes
      const bouches = zone.pieges.concat(zone.mobiles.filter(m => etatMobile(m, tempsPartie()).mortel));
      for (const p of bouches) {
        const x = ox + p.x * echelle, y = oy + p.y * echelle, r = (RAYON_PIEGE + 0.03) * echelle;
        ctx.fillStyle = clignote ? "#e58a5c" : "#c99a5e";
        ctx.beginPath(); ctx.arc(x, y, r, 0, 2 * Math.PI); ctx.fill();
        ctx.strokeStyle = "#7a5530"; ctx.lineWidth = Math.max(2, r * 0.12); ctx.stroke();
        ctx.fillStyle = "rgba(110,72,35,0.55)";            // grain du liège
        for (const [a, d, tt] of [[0.3, 0.45, 0.10], [2.1, 0.5, 0.08], [3.9, 0.35, 0.09], [5.2, 0.6, 0.07], [1.2, 0.15, 0.06]]) {
          ctx.beginPath(); ctx.arc(x + Math.cos(a) * d * r, y + Math.sin(a) * d * r, tt * r * 1.6, 0, 2 * Math.PI); ctx.fill();
        }
        ctx.strokeStyle = "#ffd23f"; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.arc(x, y, r + 4, -Math.PI / 2, -Math.PI / 2 + 2 * Math.PI * reste); ctx.stroke();
      }
    }
    // Téléporteur prêt : anneau violet tournant autour des trous rouges
    if (teleports > 0 && zone === principal) {
      ctx.strokeStyle = "#b67cff"; ctx.lineWidth = 2; ctx.setLineDash([6, 6]); ctx.lineDashOffset = -t / 40;
      for (const p of zone.pieges) {
        ctx.beginPath(); ctx.arc(ox + p.x * echelle, oy + p.y * echelle, (RAYON_PIEGE + 0.08) * echelle, 0, 2 * Math.PI); ctx.stroke();
      }
      ctx.setLineDash([]); ctx.lineDashOffset = 0;
    }
  }

  function dessiner(g, t) {
    const dpr = window.devicePixelRatio || 1;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.drawImage(plateau, 0, 0);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    dessinerEffets(t);
    for (const b of billes) dessinerBille(b, g);
    if (zone === principal) for (const f of poissons) dessinerPoisson(f, t);
    if (zone === principal) for (const a of asteroides) dessinerAsteroide(a, t);
  }

  function dessinerBille(b, g) {
    const taille = b.mode === "chute" ? 1 - b.anim : b.mode === "apparition" ? b.anim : b.mode === "fini" ? 0 : 1;
    if (taille <= 0) return;
    const x = ox + b.x * echelle, y = oy + b.y * echelle, r = b.rayon * echelle * (0.4 + 0.6 * taille);
    // Ombre : décalée vers le bas de la pente (la lumière vient d'en haut).
    const dx = 3 + g.x * 0.4, dy = 5 + g.y * 0.4;
    ctx.fillStyle = `rgba(${(THEMES[zone.theme] || THEMES.classique).ombreBille},${0.4 * taille})`;
    ctx.beginPath(); ctx.ellipse(x + dx, y + dy, r * 1.05, r * 0.95, 0, 0, 2 * Math.PI); ctx.fill();
    // Bille en acier argenté, reflet en haut à gauche.
    const corps = ctx.createRadialGradient(x - r * 0.35, y - r * 0.4, r * 0.1, x, y, r);
    corps.addColorStop(0, "#ffffff"); corps.addColorStop(0.35, "#d4d8de");
    corps.addColorStop(0.85, "#7c838d"); corps.addColorStop(1, "#4b5059");
    ctx.globalAlpha = 0.3 + 0.7 * taille;
    ctx.fillStyle = corps; ctx.beginPath(); ctx.arc(x, y, r, 0, 2 * Math.PI); ctx.fill();
    ctx.globalAlpha = 1;
  }

  // ---------- Démarrage ----------
  function demarrer() {
    inclinaison = Inclinaison.demarrer(cv);
    ui.mesures.hidden = !debug;
    ui.rejouer.addEventListener("click", recommencer);
    ui.suivant.addEventListener("click", () => charger((principal.numero + 1) % NIVEAUX.length));
    ui.boutonMenu.addEventListener("click", montrerMenu);
    ui.menuFin.addEventListener("click", montrerMenu);
    ui.boutonHof.addEventListener("click", montrerHof);
    ui.fermerHof.addEventListener("click", () => { ui.hof.hidden = true; });
    construireClavier();
    ui.enregistrer.addEventListener("click", () => enregistrerSiBesoin());
    // Clavier physique aussi (sur PC) : lettres, retour arrière, Entrée.
    addEventListener("keydown", e => {
      if (e.key === "b" || e.key === "B") utiliser("bouchons");
      if (e.key === "t" || e.key === "T") utiliser("teleporteur");
    });
    addEventListener("keydown", e => {
      if (!aInscrire || ui.inscription.hidden) return;
      if (e.key === "Enter") enregistrerSiBesoin();
      else if (e.key === "Backspace") ui.nom.value = ui.nom.value.slice(0, -1);
      else if (/^[a-zA-Z0-9]$/.test(e.key)) ui.nom.value = nettoyerNom(ui.nom.value + e.key);
      else return;
      e.preventDefault();
    });
    addEventListener("resize", () => zone && dimensionner());
    // « #niveau2 » à la fin de l'adresse : commencer directement à ce niveau ; sinon, le menu.
    const demande = parseInt((location.hash.match(/niveau(\d+)/) || [])[1], 10) - 1;
    if (demande >= 0 && demande < NIVEAUX.length) jouer(demande); else montrerMenu();
    requestAnimationFrame(boucle);
  }

  // Accès réservé aux tests automatiques (tests/parcours.html) : lire l'état, poser la bille.
  const pourTests = {
    lire: () => ({ etat, zone: zone.nom, principal: zone === principal, bonusPris, teleports, chutes, reserve: { ...reserve },
                   bouchons: bouchonsActifs(), roses: [...rosesUtilises], x: billes[0]?.x, y: billes[0]?.y,
                   billes: billes.length, enAttente: billesEnAttente.length, arrivees, perdues, mangees, fin: derniereFin,
                   poissons: poissons.map(f => ({ x: f.x, y: f.y })) }),
    placer: (x, y, i = 0) => { const b = billes[i]; b.x = x; b.y = y; b.vx = 0; b.vy = 0; },
    // Fait tourner le jeu pendant « secondes », image par image (60 images par seconde).
    avancer: (secondes) => {
      let t = precedent ?? 0;
      for (let i = 0; i < Math.round(secondes * 60); i++) etape(t += 1000 / 60);
    },
    secret: () => principal.secret, utiliser, aspiration: (x, y) => aspiration({ x, y, ignorer: null }), poissons: () => poissons, asteroides: () => asteroides, principal: () => principal, zone: () => zone, montrerMenu, jouer, etatMobile, lireHof, debloque, calculerPoints,
    temps: () => tempsPartie(),
  };

  return { demarrer, pourTests };
})();
