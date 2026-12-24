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
    invincible: { nom: "Invincibilité", icone: "🛡️", detail: "ni l'acide ni le feu ne t'arrêtent, et tu traverses les murs électriques, pendant 12 s" },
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
    boss: {                              // gris, murs orange mat (presque pas de relief)
      sol: ["#53565b", "#3b3d41"], cadre: "#141516", quadrillage: "rgba(0,0,0,0.16)",
      bloc: ["#c8641b", "#d1702a", "#cc6a22", "#b45713", "#bb5c17"], ombreMur: "rgba(0,0,0,0.35)",
      ombreBille: "0,0,0", arrivee: ["#ffd23f", "#3a2a00"], depart: "rgba(255,255,255,0.35)",
    },
    usine: {
      sol: ["#59646f", "#414a54"], cadre: "#15181c", plaques: true, acide: true, bordDanger: true,
      bloc: ["#8c99a6", "#c3ced8", "#a5b2be", "#5b6671", "#717e8a"], ombreMur: "rgba(0,0,0,0.4)",
      ombreBille: "0,0,0", arrivee: ["#ffd23f", "#3a2a00"], depart: "rgba(255,255,255,0.5)",
    },
    cubes: {
      sol: ["#9a7c48", "#8a6d3d"], cadre: "#2b1d10", cubes: true, bloc: [], ombreMur: "rgba(20,12,4,0.38)",
      ombreBille: "20,12,4", arrivee: ["#3f76e4", "#1c3f94"], depart: "rgba(255,255,255,0.6)",
    },
    circuit: {
      sol: ["#565a63", "#484b54"], cadre: "#1f5a35", circuit: true, bloc: [], ombreMur: "rgba(0,0,0,0.4)",
      ombreBille: "0,0,0", arrivee: ["#fff", "#222"], depart: "rgba(255,255,255,0.7)",
    },
    fonderie: {
      sol: ["#4a4442", "#322c2b"], cadre: "#120d0b", plaques: true, bordDanger: true,
      bloc: ["#6f7780", "#a3acb5", "#868f98", "#444a51", "#575e66"], ombreMur: "rgba(0,0,0,0.5)",
      ombreBille: "0,0,0", arrivee: ["#ffd23f", "#3a2a00"], depart: "rgba(255,255,255,0.4)",
    },
    ocean: {
      sol: ["#3cc4f0", "#1667b3"], cadre: "#04203a", eau: true, murs: "glace", trousEau: true, aspire: true,
      ombreBille: "0,30,70", arrivee: ["#ffd23f", "#3a2a00"], depart: "rgba(255,255,255,0.6)",
    },
  };

  // Niveau aquatique : tous les trous aspirent l'eau (et la bille) autour d'eux.
  const ASPIRATION = {
    portee: 0.8,     // en cases : au-delà, plus d'aspiration
    force: 20,       // cases/s² au bord du trou (≈ 1,7 m/s², une petite pente suffit à résister)
  };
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

  // Boss : la grande araignée poursuit la bille par le plus court chemin. Vitesses en cases/s, durées en secondes.
  const ARAIGNEE = {
    sortie: 1.4,                         // temps pour s'extraire de la plateforme
    vitesse: 1.2, parCase: 0.06, vitesseMax: 1.9,   // plus elle est loin de la bille, plus elle court
    rayon: 0.4, prise: 0.5,              // taille du corps ; distance à laquelle elle attrape la bille
    // Bond : à « portee » cases de la bille, elle se ramasse (le signal pour fuir), puis fonce.
    bond: { portee: 2, prepare: 0.5, duree: 0.5, vitesse: 3.2, repos: 3 },
    // Escalade : elle passe par-dessus un mur si cela lui fait gagner au moins « gain » cases ; c'est lent, puis elle se repose.
    grimpe: { gain: 5, duree: 1.6, repos: 4 },
  };
  // Petites araignées : elles se promènent en gardant leur droite ; on les croise en longeant le mur d'en face.
  const PETITE = { premiere: 4, ecart: 5, fissure: 1.3, vitesse: 0.8, decalage: 0.18, prise: 0.28 };

  // Zombies : « portee » = distance maximale à leur case de départ ; « cases » = taille maximale de leur coin.
  // Ils marchent en gardant leur droite : on peut les croiser en longeant l'autre mur.
  const ZOMBIE = { portee: 3, cases: 6, vitesse: 0.6, decalage: 0.18, prise: 0.29 };

  // Circuit. Karts : ils roulent partout et bousculent la bille (« elan » : vitesse minimale à laquelle elle repart).
  const KART = { vitesse: 1.35, decalage: 0.17, rayon: 0.2, elan: 2.4 };
  // Croque-Pneus : il sort « attente » secondes après le départ, et accélère quand la bille est loin.
  const GLOUTON = { attente: 4, vitesse: 0.65, parCase: 0.05, maxi: 1.4, prise: 0.36, rayon: 0.3 };

  // Usine (secondes) : un mur de flammes est éteint, crache des étincelles (alerte), puis brûle.
  const FLAMME = { eteinte: 2.6, alerte: 0.9, allumee: 1.7 };
  const DUREE_INVINCIBLE = 12;
  // Acide (secondes) : chaque goutte commence à ronger le sol à son tour, et perce peu à peu un trou qui reste ouvert.
  const ACIDE = { premiere: 2, ecart: 3, duree: 7 };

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
    1: { nom: "Les pièges", anneau: "#3fd17a", fond: ["#50c878", "#0e3a1c"] },
    2: { nom: "Le volcan", anneau: "#ff8a1f", fond: ["#ffd84f", "#8a1a00"] },
    3: { nom: "L'océan", anneau: "#3cc4f0", fond: ["#3cc4f0", "#04203a"] },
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

  // Billes de couleur : une par labyrinthe ; toutes réunies, elles ouvrent la sortie du niveau.
  // rvb : halo et trou ; corps : reflet, couleur, ombre.
  const CLES = {
    violet: { nom: "violette", icone: "🟣", rvb: "175,90,255", corps: ["#f0dcff", "#a24dff", "#4a1390"] },
    or: { nom: "dorée", icone: "🟡", rvb: "255,210,60", corps: ["#fffbe0", "#ffce2e", "#94690a"] },
    argent: { nom: "argentée", icone: "⚪", rvb: "215,230,245", corps: ["#ffffff", "#c8d2dc", "#66717e"] },
    orange: { nom: "orange", icone: "🟠", rvb: "255,140,30", corps: ["#ffe6c4", "#ff8a1c", "#983f00"] },
  };
  const clesDe = z => z.salles.map(s => s.cle).filter(Boolean);
  function sortieOuverte() { return clesDe(principal).every(c => clesPrises.has(c)); }
  // Anneau et bord d'un trou qui mène à une salle, ou qui en sort : rose, ou couleur de la bille à y prendre.
  const couleursTrou = cle => cle ? [CLES[cle].corps[1], CLES[cle].corps[2]] : ["#ff5fb4", "#4a1236"];

  function billeCouleur(k, x, y, r, [reflet, couleur, ombre]) {
    const corps = k.createRadialGradient(x - r * 0.35, y - r * 0.4, r * 0.1, x, y, r);
    corps.addColorStop(0, reflet); corps.addColorStop(0.45, couleur); corps.addColorStop(1, ombre);
    k.fillStyle = corps; k.beginPath(); k.arc(x, y, r, 0, 2 * Math.PI); k.fill();
  }

  // Centre du logement de la i-ème bille sur la trappe (en carré autour du centre).
  function logement(x, y, r, i, n) {
    const a = -3 * Math.PI / 4 + i * 2 * Math.PI / n;
    return { x: x + Math.cos(a) * r * 0.82, y: y + Math.sin(a) * r * 0.82 };
  }

  // Sortie fermée : une trappe bleue comme les murs, avec un logement par bille de couleur (vide ou rempli).
  function dessinerTrappe(k, x, y, r, cles, prises) {
    k.fillStyle = "#16469f"; k.strokeStyle = "#7fb4ff"; k.lineWidth = Math.max(1.5, r * 0.1);
    k.beginPath(); k.arc(x, y, r * 1.25, 0, 2 * Math.PI); k.fill(); k.stroke();
    k.strokeStyle = "rgba(10,18,32,0.8)"; k.lineWidth = Math.max(1, r * 0.06);
    k.beginPath(); k.moveTo(x - r * 1.15, y); k.lineTo(x + r * 1.15, y); k.moveTo(x, y - r * 1.15); k.lineTo(x, y + r * 1.15); k.stroke();
    cles.forEach((cle, i) => {
      const { x: lx, y: ly } = logement(x, y, r, i, cles.length), rr = r * 0.27;
      if (prises.has(cle)) { billeCouleur(k, lx, ly, rr, CLES[cle].corps); return; }
      k.fillStyle = "#0a1220"; k.beginPath(); k.arc(lx, ly, rr, 0, 2 * Math.PI); k.fill();
      k.strokeStyle = `rgb(${CLES[cle].rvb})`; k.lineWidth = Math.max(1, r * 0.08); k.stroke();
    });
  }

  // Ouverture de la sortie, en secondes : les billes s'illuminent une à une, la trappe tremble,
  // ses quatre quarts s'écartent, puis des anneaux dorés s'élargissent autour du trou.
  const OUVERTURE = { parBille: 0.3, tremble: 0.4, ecarte: 0.8, anneaux: 1 };
  // s : secondes depuis le début ; renvoie faux quand l'animation est finie.
  function dessinerOuverture(k, x, y, r, cles, s) {
    const finBilles = cles.length * OUVERTURE.parBille, finTremble = finBilles + OUVERTURE.tremble, finEcarte = finTremble + OUVERTURE.ecarte;
    if (s >= finEcarte + OUVERTURE.anneaux) return false;
    const R = r * 1.32, toutes = new Set(cles);
    if (s < finTremble) {
      const force = s < finBilles ? 0 : (s - finBilles) / OUVERTURE.tremble;
      const dx = Math.sin(s * 70) * r * 0.07 * force, dy = Math.cos(s * 83) * r * 0.05 * force;
      dessinerTrappe(k, x + dx, y + dy, r, cles, toutes);
      cles.forEach((cle, i) => {
        const p = Math.min(1, s / OUVERTURE.parBille - i);          // éclat vif, puis lueur qui reste
        if (p <= 0) return;
        const l = logement(x + dx, y + dy, r, i, cles.length), rr = r * (0.45 + 0.5 * (1 - p));
        const lueur = k.createRadialGradient(l.x, l.y, 0, l.x, l.y, rr);
        lueur.addColorStop(0, "rgba(255,255,255,0.95)"); lueur.addColorStop(0.45, `rgba(${CLES[cle].rvb},0.75)`); lueur.addColorStop(1, `rgba(${CLES[cle].rvb},0)`);
        k.fillStyle = lueur; k.beginPath(); k.arc(l.x, l.y, rr, 0, 2 * Math.PI); k.fill();
      });
      return true;
    }
    const u = Math.min(1, (s - finTremble) / OUVERTURE.ecarte), avance = u * u * (3 - 2 * u) * R * 1.05;
    if (u < 1) for (const [qx, qy] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {   // chaque quart glisse et rentre dans le bord
      k.save();
      k.beginPath(); k.arc(x, y, R, 0, 2 * Math.PI); k.clip();
      k.translate(qx * avance, qy * avance);
      k.beginPath(); k.rect(qx < 0 ? x - R : x, qy < 0 ? y - R : y, R, R); k.clip();
      dessinerTrappe(k, x, y, r, cles, toutes);
      k.restore();
    }
    const v = (s - finTremble) / (OUVERTURE.ecarte + OUVERTURE.anneaux);
    const eclat = k.createRadialGradient(x, y, r * 0.2, x, y, r * 2.4);
    eclat.addColorStop(0, `rgba(255,240,170,${0.75 * (1 - v)})`); eclat.addColorStop(1, "rgba(255,210,63,0)");
    k.fillStyle = eclat; k.beginPath(); k.arc(x, y, r * 2.4, 0, 2 * Math.PI); k.fill();
    for (const retard of [0, 0.18, 0.36]) {
      const w = (v - retard) / (1 - 0.36);
      if (w <= 0 || w >= 1) continue;
      k.strokeStyle = `rgba(255,220,90,${1 - w})`; k.lineWidth = Math.max(2, r * 0.2 * (1 - w));
      k.beginPath(); k.arc(x, y, r * (1.1 + 2.2 * w), 0, 2 * Math.PI); k.stroke();
    }
    return true;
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
    conseil: document.getElementById("conseil"),
    menu: document.getElementById("menu"),
    cartes: document.getElementById("cartes"),
    titreMenu: document.getElementById("titreMenu"),
    sousTitre: document.getElementById("sousTitre"),
    retourParties: document.getElementById("retourParties"),
    boutonMenu: document.getElementById("boutonMenu"),
    menuFin: document.getElementById("menuFin"),
    points: document.getElementById("points"),
    inscription: document.getElementById("inscription"),
    nom: document.getElementById("nom"),
    enregistrer: document.getElementById("enregistrer"),
    inscrit: document.getElementById("inscrit"),
    reserve: document.getElementById("reserve"),
    clavier: document.getElementById("clavier"), cendres: document.getElementById("cendres"), reverrouiller: document.getElementById("reverrouiller"),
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
  let zombies = [], karts = [], glouton = null;
  let combat = null;                   // boss de la deuxième partie : la lave et le bras (voir fonderie.js)
  let araignee = null, petites = [], nids = [], reveilBoss = null;   // niveau du boss
  let ouvertureDepuis = null;         // début de l'animation d'ouverture de la sortie
  let clesPrises = new Set();         // billes de couleur rapportées des labyrinthes
  let rosesUtilises, salleCourante, bonusPris, bouchonsJusqua, invincibleJusqua, teleports;
  let reserve = { bouchons: 0, teleporteur: 0 };   // bonus gagnés, utilisables au moment voulu
  let poissons = [], mangees = 0, hasardPoissons = 1;
  let echelle, ox, oy, plateau;      // pixels par case, origine du plateau, image du plateau
  let maintenant = 0, paliers = new Set(), derniereFin = null;

  // ---------- Progression, records, points, hall of fame ----------
  const POINTS = { parBille: 1000, parSeconde: 20, parChute: 100 };
  const TAILLE_HOF = 3;
  function lire(cle, defaut) { try { const v = localStorage.getItem(cle); return v === null ? defaut : JSON.parse(v); } catch { return defaut; } }
  function ecrire(cle, valeur) { try { localStorage.setItem(cle, JSON.stringify(valeur)); } catch { /* sans mémoire */ } }
  const memoire = n => NIVEAUX[n].memoire ?? n;       // nom d'un niveau dans la mémoire de la tablette
  function lireRecord(n) { const v = lire(`marblemaze.record.${memoire(n)}`, null); return typeof v === "number" ? v : null; }
  function ecrireRecord(n, t) { ecrire(`marblemaze.record.${memoire(n)}`, t); }
  function lireMeilleur(n) { return lire(`marblemaze.score.${memoire(n)}`, null); }
  function lireHof(n) { return lire(`marblemaze.hof.${memoire(n)}`, []).slice(0, TAILLE_HOF); }
  // Le tutoriel (0) et le premier niveau de chaque partie sont toujours jouables ; les autres, quand le précédent a été terminé au moins une fois.
  function debloque(n) { return n === 0 || PARTIES.some(p => p.niveaux[0] === n) || termine(n - 1); }
  // Terminé : il y a un record, et le niveau n'a pas été reverrouillé depuis (les records et le hall of fame, eux, restent).
  const VERROUS = "marblemaze.verrous";
  function termine(n) { return lireRecord(n) !== null && !lire(VERROUS, []).includes(memoire(n)); }
  function toutReverrouiller() { ecrire(VERROUS, NIVEAUX.map((_, n) => memoire(n))); }
  function noterTermine(n) { ecrire(VERROUS, lire(VERROUS, []).filter(m => m !== memoire(n))); }
  // Les niveaux sont numérotés dans leur partie : « Niveau 3 », puis « Partie 2 · Niveau 1 ».
  function nomNumero(n) {
    if (NIVEAUX[n].tutoriel) return "Tutoriel";
    const p = PARTIES.findIndex(q => q.niveaux.includes(n));
    return `${p > 0 ? `Partie ${p + 1} · ` : ""}Niveau ${PARTIES[p].niveaux.indexOf(n) + 1}`;
  }

  function calculerPoints({ temps, chutes, billes }, objectif) {
    const lignes = [
      { libelle: `Bille${billes > 1 ? "s" : ""} arrivée${billes > 1 ? "s" : ""} : ${billes} × ${POINTS.parBille}`, points: billes * POINTS.parBille },
      { libelle: `Temps : ${formater(temps)} (objectif ${objectif} s)`, points: Math.round(Math.max(0, objectif - temps) * POINTS.parSeconde) },
      { libelle: `Chute${chutes > 1 ? "s" : ""} : ${chutes} × −${POINTS.parChute}`, points: -chutes * POINTS.parChute },
    ];
    return { lignes, total: Math.max(0, lignes.reduce((s, l) => s + l.points, 0)) };
  }

  // ---------- Menu : les dossiers, puis les niveaux d'un dossier ----------
  const partieDe = n => PARTIES.find(p => p.niveaux.includes(n)) || null;
  function montrerMenu(partie = null) {
    ui.conseil.hidden = true;
    enregistrerSiBesoin();
    etat = "menu";
    ui.fin.hidden = true; ui.annonce.hidden = true; ui.hof.hidden = true;
    document.body.classList.add("au-menu");
    ui.titreMenu.textContent = partie ? partie.nom : "Marble Maze";
    ui.sousTitre.textContent = partie ? "Choisis ton niveau" : "Choisis une partie";
    ui.retourParties.hidden = !partie;
    ui.reverrouiller.hidden = !!partie; demanderVerrou(false);
    const cartes = numeros => numeros.map(n => carteNiveau(lireNiveau(NIVEAUX[n]), n));
    ui.cartes.replaceChildren(...(partie ? cartes(partie.niveaux) : [carteTutoriel(), ...PARTIES.map(cartePartie)]));
    ui.menu.scrollTop = 0;
    ui.menu.hidden = false;
  }

  // Accueil : le tutoriel et chaque partie ont une carte simple, avec une grosse bille de couleur.
  const BILLES_ACCUEIL = [
    { teinte: "#4be36a", corps: ["#f0fff2", "#2fc552", "#07471a"] },     // tutoriel
    { teinte: "#4d9bff", corps: ["#eef6ff", "#2a78f0", "#081f5c"] },     // première partie, puis les suivantes
    { teinte: "#ff7a2a", corps: ["#fff1e0", "#ff6a14", "#6b1500"] },
    { teinte: "#b56bff", corps: ["#f6ecff", "#9a45f5", "#34086b"] },
    { teinte: "#ffd23f", corps: ["#fffbe0", "#ffce2e", "#7a5200"] },
  ];
  function carteAccueil(classe, rang, nom, details, avancement, action) {
    const { teinte, corps } = BILLES_ACCUEIL[rang ? 1 + (rang - 1) % (BILLES_ACCUEIL.length - 1) : 0];
    const carte = document.createElement("button"), bille = document.createElement("canvas"), dpr = window.devicePixelRatio || 1, T = 150;
    carte.className = `${classe} carte-accueil`; carte.style.setProperty("--teinte", teinte);
    bille.width = bille.height = T * dpr; bille.style.width = bille.style.height = T + "px";
    const k = bille.getContext("2d"); k.scale(dpr, dpr);
    k.fillStyle = "rgba(0,0,0,0.45)"; k.beginPath(); k.ellipse(T / 2, T * 0.91, T * 0.3, T * 0.055, 0, 0, 2 * Math.PI); k.fill();   // ombre au sol
    billeCouleur(k, T / 2, T * 0.48, T * 0.42, corps);
    k.fillStyle = "rgba(255,255,255,0.75)"; k.beginPath(); k.ellipse(T * 0.36, T * 0.27, T * 0.1, T * 0.055, -0.6, 0, 2 * Math.PI); k.fill();   // reflet
    carte.append(bille, texte("div", "nom", nom), texte("div", "details", details), texte("div", "record-carte", avancement));
    carte.addEventListener("click", action);
    return carte;
  }
  function carteTutoriel() {
    const fini = termine(0);
    return carteAccueil("carte-niveau", 0, "Tutoriel", NIVEAUX[0].nom, fini ? "Terminé ✓" : "Apprends à jouer !", () => jouer(0));
  }
  function cartePartie(partie, i) {
    const niveaux = partie.niveaux, finis = niveaux.filter(termine).length;
    return carteAccueil("carte-partie", i + 1, partie.nom,
      `${niveaux.length} niveau${niveaux.length > 1 ? "x" : ""}${niveaux.some(n => NIVEAUX[n].theme === "boss" || NIVEAUX[n].coulee) ? ", dont un boss" : ""}`,
      `${finis}/${niveaux.length} terminé${niveaux.length > 1 ? "s" : ""}`, () => montrerMenu(partie));
  }

  // Bouton « Reverrouiller » : il demande une confirmation, et l'oublie au bout de 4 secondes.
  function demanderVerrou(actif) {
    clearTimeout(demanderVerrou.minuteur);
    ui.reverrouiller.classList.toggle("confirmer", actif);
    ui.reverrouiller.textContent = actif ? "Sûr ? Touche encore pour tout reverrouiller" : "🔒 Reverrouiller les niveaux";
    if (actif) demanderVerrou.minuteur = setTimeout(() => demanderVerrou(false), 4000);
  }
  function toucherVerrou() {
    if (!ui.reverrouiller.classList.contains("confirmer")) { demanderVerrou(true); return; }
    toutReverrouiller();
    montrerMenu();
  }

  // Fond du menu : des cendres rouges qui montent en tournoyant et refroidissent. Aucune mémoire : tout dépend de l'heure t.
  const NB_CENDRES = 90;
  function dessinerCendres(t) {
    const c = ui.cendres, L = innerWidth, H = innerHeight;
    if (c.width !== L || c.height !== H) { c.width = L; c.height = H; }
    const k = c.getContext("2d");
    k.clearRect(0, 0, L, H);
    for (let i = 0; i < NB_CENDRES; i++) {
      const pres = melange(i + 1) ** 2, duree = 15000 - 8500 * pres;       // pres : les plus proches sont plus grosses et plus rapides
      const u = t / duree + melange(i + 200), s = u % 1, tirage = Math.floor(u) * 7.7 + i;
      const x = melange(tirage) * (L + 80) - 40 + Math.sin(t / (1300 + 900 * melange(i + 50)) + i) * (14 + 30 * pres) + s * 60 * (melange(i + 90) - 0.3);
      const y = H + 20 - s * (H + 40), r = 1.3 + 3.4 * pres;
      const braise = Math.max(0, 1 - s * 0.85) * (0.8 + 0.2 * Math.sin(t / 110 + i * 3)), visible = Math.min(1, s * 12, (1 - s) * 4);
      k.globalAlpha = 0.55 * visible * braise; k.drawImage(lueur("255,50,15"), x - r * 5, y - r * 5, r * 10, r * 10);
      const a = t / (500 + 700 * melange(i + 30)) + i, plat = 0.35 + 0.65 * Math.abs(Math.sin(t / 600 + i));   // le flocon tourne sur lui-même
      k.globalAlpha = visible; k.setTransform(Math.cos(a), Math.sin(a), -Math.sin(a) * plat, Math.cos(a) * plat, x, y);
      k.fillStyle = `rgb(${120 + 135 * braise | 0},${20 + 85 * braise * braise | 0},${14 + 20 * braise | 0})`;
      k.beginPath(); k.moveTo(-r, -r * 0.3); k.lineTo(-r * 0.2, -r); k.lineTo(r, -r * 0.5); k.lineTo(r * 0.7, r * 0.7); k.lineTo(-r * 0.5, r * 0.9); k.fill();
      k.setTransform(1, 0, 0, 1, 0, 0);
    }
    k.globalAlpha = 1;
  }

  function carteNiveau(z, n) {
    const carte = document.createElement("button");
    carte.className = "carte-niveau";
    const dpr = window.devicePixelRatio || 1, L = 262, H = 164;
    const vignette = peindrePlateau(z, L, H, dpr, { fondEcran: null }).image;
    vignette.style.width = L + "px"; vignette.style.height = H + "px";
    const record = lireRecord(n), meilleur = lireMeilleur(n);
    const details = [];
    if (z.pieges.length) details.push(`${z.pieges.length} ${z.theme === "volcan" ? "cratères" : z.theme === "ocean" ? "trous d'eau" : z.theme === "usine" ? "trous d'acide" : z.theme === "cubes" ? "trous de lave" : "pièges"}`);
    if (z.karts.length) details.push(`${z.karts.length} karts`);
    if (z.repaire) details.push("le Croque-Pneus");
    if (z.zombies.length) details.push(`${z.zombies.length} zombies`);
    if (z.mobiles.length) details.push(`${z.mobiles.length} trous mouvants`);
    if (z.poissons.length) details.push(`${z.poissons.length} poissons`);
    if (z.plateforme.length) details.push("Boss : fuis jusqu'à la sortie !");
    if (z.electriques.length) details.push("murs électriques");
    if (z.flammes.length) details.push("murs de flammes");
    if (z.salles.length) details.push(`${z.salles.length} ${clesDe(z).length ? "labyrinthes" : z.salles.length > 1 ? "salles bonus" : "salle bonus"}`);
    carte.append(vignette, texte("div", "numero", `${nomNumero(n)}${z.plateforme.length ? " · Boss" : ""}`), texte("div", "nom", z.nom),
      texte("div", "details", details.join(" · ") || `${z.colonnes}×${z.lignes} cases`),
      texte("div", "record-carte", z.tutoriel ? (record === null ? "Apprends à jouer !" : "Terminé ✓") : record === null ? "Pas encore terminé"
        : `Record : ${formater(record)}${meilleur !== null ? ` · ${meilleur} pts` : ""}`));
    if (debloque(n)) carte.addEventListener("click", () => jouer(n));
    else {
      carte.classList.add("verrouille"); carte.disabled = true;
      carte.append(texte("div", "cadenas", `🔒 Termine d'abord le niveau ${n - 1}`));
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
      if (brut.tutoriel) return null;            // pas de score au tutoriel
      const bloc = document.createElement("section");
      bloc.append(texte("h3", "", `${nomNumero(n)} · ${brut.nom}`));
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
    ui.tablesHof.replaceChildren(...blocs.filter(Boolean));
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
    if (entre) { ui.nom.value = ""; activerClavier(true); }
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
    const liste = lireHof(n).concat({ ...entree, nom });
    liste.sort((a, b) => b.score - a.score || a.temps - b.temps);
    ecrire(`marblemaze.hof.${memoire(n)}`, liste.slice(0, TAILLE_HOF));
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

  // Bonus qui servent à quelque chose dans ce niveau : pas de bouchons sans trous, pas d'invincibilité sans rien à braver.
  function bonusPossibles(z) {
    const T = THEMES[z.theme] || THEMES.classique, liste = ["multibille"];
    if (z.pieges.length) liste.push("bouchons", "teleporteur");
    if (T.acide || z.zombies.length || z.karts.length) liste.push("invincible");
    return liste;
  }
  // À chaque partie, chaque salle bonus tire son bonus au sort (deux salles : deux bonus différents).
  // Le tutoriel garde le sien : ses conseils l'expliquent pas à pas.
  function tirerBonus(z) {
    if (z.tutoriel || pourTests.bonusFixes) return;
    let sac = [];
    for (const s of z.salles) {
      if (s.cle) continue;                       // labyrinthe à bille de couleur : pas de bonus
      if (!sac.length) sac = bonusPossibles(z);
      s.typeBonus = sac.splice(Math.floor(Math.random() * sac.length), 1)[0];
      s.nom = BONUS[s.typeBonus].nom;
    }
  }
  function detailInvincible() {
    if (glouton) return "fonce dans les karts et le Croque-Pneus, pendant 12 s";
    if (THEMES[principal.theme]?.cubes) return "ni la lave ni les zombies ne t'arrêtent, pendant 12 s";
    return BONUS.invincible.detail;
  }

  function recommencer() {
    enregistrerSiBesoin();
    tirerBonus(principal);
    chutes = 0; arrivees = 0; perdues = 0; debut = null; finTemps = null;
    clesPrises = new Set(); ouvertureDepuis = null; salleCourante = null;
    rosesUtilises = new Set(); bouchonsJusqua = 0; invincibleJusqua = 0; teleports = 0;
    reserve = { bouchons: 0, teleporteur: 0 };
    mangees = 0; preparerPoissons(principal); preparerAraignees(principal); preparerZombies(principal); preparerCircuit(principal);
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
    b.x = position.x; b.y = position.y; b.vx = 0; b.vy = 0; b.traverse = false;
    b.mode = apparait ? "apparition" : "roule"; b.anim = 0; b.ignorer = null;
  }
  function retirer(b) { billes = billes.filter(x => x !== b); }

  // Affiche une zone (niveau principal ou salle bonus) et repeint son plateau.
  function entrerZone(z) {
    zone = z;
    ui.niveau.textContent = zone === principal
      ? `${nomNumero(principal.numero)} · ${principal.nom}`
      : zone === principal.secret ? `🤫 ${zone.nom}` : zone.cle ? zone.nom : `Salle bonus · ${principal.tutoriel || pourTests.bonusFixes ? zone.nom : "Surprise"}`;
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
    noterTermine(n);
    if (principal.tutoriel) { finTutoriel(t); return; }
    const points = calculerPoints({ temps: t, chutes, billes: arrivees }, principal.objectif);
    const meilleur = lireMeilleur(n);
    if (meilleur === null || points.total > meilleur) ecrire(`marblemaze.score.${memoire(n)}`, points.total);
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
    ui.suivant.textContent = n === NIVEAUX.length - 1 ? "Retour au niveau 1" : nomNumero(n + 1);
    ui.suivant.hidden = false; ui.titreFin.textContent = principal.plateforme.length ? `${partieDe(n).nom} terminée !` : "Gagné !"; ui.fin.classList.remove("perdu");
    ui.fin.hidden = false;
  }

  // Tutoriel terminé : ni points ni hall of fame, on passe au niveau 1.
  function finTutoriel(t) {
    aInscrire = null;
    ui.titreFin.textContent = "Tutoriel terminé !"; ui.fin.classList.remove("perdu");
    ui.temps.textContent = formater(t);
    ui.record.textContent = "Bravo, tu sais jouer : à toi le niveau 1 !";
    ui.points.replaceChildren(); ui.inscrit.textContent = "";
    ui.inscription.hidden = true; ui.inscription.parentElement.classList.remove("avec-clavier");
    ui.suivant.textContent = "Niveau 1"; ui.suivant.hidden = false;
    ui.fin.hidden = false;
  }

  // Conseil à afficher pendant le tutoriel, selon l'endroit où est la bille ; null ailleurs.
  function conseil() {
    if (!principal?.tutoriel || !(etat === "pret" || etat === "enCours") || zone === principal.secret) return null;
    if (etat === "pret") return "Penche la tablette : la bille roule du côté où ça descend";
    if (zone !== principal) return bonusPris ? "Bonus gagné ! Ressors par le trou rose" : "Salle bonus : attrape l'étoile ⭐";
    if (bouchonsActifs()) return "Les trous rouges sont bouchés : roule dessus sans danger !";
    // Tout près : 2 cases au plus en suivant les couloirs (pas à travers un mur).
    const b = billes[0], caseDe = p => [Math.floor(p.x), Math.floor(p.y)];
    const pres = liste => b && liste.some(p => String(caseDe(p)) === String(caseDe(b)) || cheminVers(principal, caseDe(b), caseDe(p))?.longueur <= 2);
    if (reserve.bouchons) return "Touche « Bouchons » en bas à droite pour boucher les trous rouges";
    if (!rosesUtilises.size && pres(principal.roses)) return "Trou rose : une salle bonus ! Entre dedans";
    if (pres(principal.pieges)) return "Trou rouge : un piège ! Longe le mur pour passer à côté";
    if (rosesUtilises.size) return "Le trou jaune est la sortie : amènes-y la bille !";
    return chutes ? "Tombée ! On repart du début, plus doucement" : "Suis le couloir : plus tu penches, plus la bille va vite";
  }
  function afficherConseil() {
    const texte = conseil();
    ui.conseil.hidden = !texte;
    if (texte && ui.conseil.textContent !== texte) ui.conseil.textContent = texte;
  }

  // Utiliser un bonus de la réserve (bouton à l'écran, ou touche B / T).
  function utiliser(type) {
    if (!(etat === "pret" || etat === "enCours") || zone !== principal || !reserve[type]) return;
    reserve[type]--;
    if (type === "bouchons") bouchonsJusqua = Math.max(maintenant, bouchonsJusqua) + DUREE_BOUCHONS * 1000;
    if (type === "teleporteur") teleports++;
    if (THEMES[principal.theme]?.cubes) annoncer(`${BONUS[type].nom} activé : ${BONUS[type].detail.replace("trous rouges", "trous de lave").replace("trou rouge", "trou de lave")}`);
    else annoncer(`${BONUS[type].nom} activé : ${THEMES[principal.theme]?.acide ? BONUS[type].detail.replace("trous rouges", "trous d'acide").replace("trou rouge", "trou d'acide") : BONUS[type].detail}`);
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

  // Plus aucune bille : les poissons ont tout mangé, ou l'araignée géante a attrapé la bille.
  function perdre(raison = "Un poisson a mangé ta dernière bille…") {
    etat = "perdu";
    finTemps = (maintenant - debut) / 1000;
    aInscrire = null;
    ui.titreFin.textContent = "Game over";
    ui.fin.classList.add("perdu");
    ui.temps.textContent = formater(finTemps);
    ui.record.textContent = raison;
    ui.points.replaceChildren();
    ui.inscription.hidden = true; ui.inscription.parentElement.classList.remove("avec-clavier");
    ui.inscrit.textContent = "";
    ui.suivant.hidden = true;
    ui.fin.hidden = false;
  }

  function afficherStatut() {
    const morceaux = [];
    if (principal.pieges.length || principal.mobiles.length || principal.nids.length || principal.flammes.length || principal.repaire) morceaux.push(`Chutes : ${chutes}`);
    const enJeu = billes.length + billesEnAttente.length;
    if (enJeu > 1 || arrivees > 0 || perdues > 0) morceaux.push(`Billes : ${enJeu}${arrivees ? ` · ${arrivees} arrivée${arrivees > 1 ? "s" : ""}` : ""}`);
    if (bouchonsActifs()) morceaux.push(`Bouchons ${Math.min(DUREE_BOUCHONS, Math.ceil((bouchonsJusqua - maintenant) / 1000))} s`);
    if (invincible()) morceaux.push(`🛡️ Invincible ${Math.ceil((invincibleJusqua - maintenant) / 1000)} s`);
    if (araignee) morceaux.push(araignee.phase === "cachee" ? "Sors de la zone noire…" : "Fuis l'araignée jusqu'à la sortie !");
    if (glouton?.phase === "chasse" && zone === principal) morceaux.push("Le Croque-Pneus te suit !");
    if (combat) morceaux.push(combat.coule ? "Fuis la lave jusqu'à la sortie !" : "Sors de la zone noire…");
    if (teleports) morceaux.push(`Téléporteur actif${teleports > 1 ? " ×" + teleports : ""}`);
    if (zone === principal.secret) morceaux.push("Choisis ton trou : niveau 1, 2 ou 3");
    else if (zone.cle) morceaux.push(bonusPris ? `Bille ${CLES[zone.cle].nom} prise : file à la sortie !` : `Trouve la bille ${CLES[zone.cle].nom}`);
    else if (zone === principal && clesDe(principal).length) {
      const cles = clesDe(principal);
      morceaux.push(sortieOuverte() ? "Sortie ouverte !" : `Billes de couleur : ${clesPrises.size}/${cles.length}`);
      if (clesPrises.size) morceaux.push(cles.filter(c => clesPrises.has(c)).map(c => CLES[c].icone).join(" "));
    }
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

  // Le poisson choisit sa prochaine case : jamais demi-tour (sauf cul-de-sac), jamais la case de départ ni une case interdite aux petites araignées.
  function choisirCase(z, f) {
    const sc = Math.floor(z.depart.x), sl = Math.floor(z.depart.y);
    const ici = f.vers;
    let choix = voisines(z, ici[0], ici[1]).filter(([c, l]) => !(c === sc && l === sl) && !z.interdites?.has(c + "," + l));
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

  // ---------- Zombies ----------
  // Chacun a son coin : les cases proches de son départ, prises à tour de rôle pour ne pas se marcher dessus.
  // Ni trou, ni départ, ni arrivée dans un coin.
  function preparerZombies(z) {
    const cle = p => Math.floor(p.x) + "," + Math.floor(p.y);
    const prises = new Set([z.depart, z.arrivee, ...z.pieges, ...z.roses, ...z.zombies].filter(Boolean).map(cle));
    zombies = z.zombies.map((d, i) => {
      const c = [Math.floor(d.x), Math.floor(d.y)];
      return { x: d.x, y: d.y, ex: 0, ey: 0, de: c, vers: c, avance: 1, angle: Math.PI / 2, phase: i * 1.9, coin: new Map([[cle(d), 0]]), file: [c] };
    });
    for (let suite = true; suite;) {
      suite = false;
      for (const f of zombies) {
        const ici = f.file.shift();
        if (!ici) continue;
        suite = true;
        const loin = f.coin.get(String(ici)) + 1;
        for (const v of voisines(z, ...ici)) {
          if (loin > ZOMBIE.portee || f.coin.size >= ZOMBIE.cases || prises.has(String(v))) continue;
          prises.add(String(v)); f.coin.set(String(v), loin); f.file.push(v);
        }
      }
    }
  }
  // Un promeneur avance de case en case en gardant sa droite ; « permis » dit dans quelles cases il a le droit d'aller.
  function promener(f, vitesse, decalage, virage, permis, dt) {
    f.avance = Math.min(1, f.avance + vitesse * dt);
    const sx = f.vers[0] - f.de[0], sy = f.vers[1] - f.de[1], doux = Math.min(1, dt * 5);
    f.ex += (-sy * decalage - f.ex) * doux; f.ey += (sx * decalage - f.ey) * doux;
    f.x = f.de[0] + 0.5 + sx * f.avance + f.ex; f.y = f.de[1] + 0.5 + sy * f.avance + f.ey;
    tourner(f, sx, sy, dt * virage);
    if (f.avance < 1) return;
    const choix = voisines(principal, ...f.vers).filter(v => permis(String(v))), autres = choix.filter(v => String(v) !== String(f.de));
    const liste = autres.length ? autres : choix;             // demi-tour seulement dans un cul-de-sac
    if (!liste.length) return;
    f.de = f.vers; f.vers = liste[Math.floor(hasardP() * liste.length)]; f.avance = 0;
  }
  // Touché par une bille invincible : un zombie ou un kart tourne sur lui-même, sans avancer ni gêner.
  const TOUPIE = 2000;                           // millisecondes
  const sonne = f => maintenant < f.toupie;
  const angleToupie = (f, t) => t < f.toupie ? f.angle + 6 * Math.PI * (1 - (f.toupie - t) / TOUPIE) ** 0.5 : f.angle;
  function avancerZombies(dt) { for (const f of zombies) if (!sonne(f)) promener(f, ZOMBIE.vitesse, ZOMBIE.decalage, 0.6, v => f.coin.has(v), dt); }
  function verifierZombies() {
    for (const b of billes) {
      if (b.mode !== "roule") continue;
      const f = zombies.find(f => !sonne(f) && Math.hypot(f.x - b.x, f.y - b.y) < ZOMBIE.prise);
      if (!f) continue;
      if (invincible()) { f.toupie = maintenant + TOUPIE; annoncer("Bien joué ! Le zombie est sonné"); continue; }
      chutes++;
      if (billes.filter(x => x !== b && x.vers !== zone.arrivee).length || arrivees) tomber(b, f, () => { retirer(b); perdues++; annoncer("Un zombie a attrapé une bille !"); });
      else tomber(b, f, () => { placerBille(b, principal.depart); annoncer("Un zombie t'a attrapé ! Retour au départ"); });
    }
  }

  // ---------- Circuit : les karts et le Croque-Pneus ----------
  function preparerCircuit(z) {
    karts = z.karts.map((d, i) => {
      const c = [Math.floor(d.x), Math.floor(d.y)];
      return { x: d.x, y: d.y, ex: 0, ey: 0, de: c, vers: c, avance: 1, angle: i * 1.6, modele: i, vx: 0, vy: 0, choc: -1e9 };
    });
    // Partout, sauf dans les stands, l'arrivée et le repaire (tous des culs-de-sac ou des trous)
    karts.interdit = new Set([z.arrivee, z.repaire, ...z.roses].filter(Boolean).map(p => Math.floor(p.x) + "," + Math.floor(p.y)));
    glouton = z.repaire ? { phase: "dort", x: z.repaire.x, y: z.repaire.y, angle: 0, attente: GLOUTON.attente } : null;
  }
  function avancerKarts(dt) {
    for (const f of karts) {
      if (sonne(f)) { f.vx = f.vy = 0; continue; }
      const x = f.x, y = f.y;
      promener(f, KART.vitesse, KART.decalage, 1.1, v => !karts.interdit.has(v), dt);
      if (dt > 0) { f.vx = (f.x - x) / dt; f.vy = (f.y - y) / dt; }
    }
  }
  // Un kart est bien plus lourd que la bille : il continue sa route, elle est repoussée. Les murs l'arrêtent ensuite.
  function percuter(b) {
    for (const f of karts) {
      const dx = b.x - f.x, dy = b.y - f.y, d = Math.hypot(dx, dy), mini = b.rayon + KART.rayon;
      if (sonne(f) || d >= mini || d < 1e-6) continue;
      if (invincible()) {                                      // la bille passe, c'est le kart qui part en tête-à-queue
        Object.assign(f, { toupie: maintenant + TOUPIE, choc: maintenant, cx: (b.x + f.x) / 2, cy: (b.y + f.y) / 2 });
        annoncer("Boum ! Le kart part en tête-à-queue"); continue;
      }
      const nx = dx / d, ny = dy / d, approche = (b.vx - f.vx) * nx + (b.vy - f.vy) * ny;
      const pousse = Math.min(mini - d, 0.05);                 // en douceur : jamais de saut par-dessus un mur
      b.x += nx * pousse; b.y += ny * pousse;
      if (approche > 0) continue;
      const elan = Math.max(KART.elan, -approche * 0.8) - approche;
      b.vx += nx * elan; b.vy += ny * elan;
      if (maintenant - f.choc > 400) { f.choc = maintenant; f.cx = (b.x + f.x) / 2; f.cy = (b.y + f.y) / 2; }
      if (!paliers.has("kart")) { paliers.add("kart"); annoncer("Boum ! Les karts te bousculent, mais ne te font pas tomber"); }
    }
  }
  function rentrerGlouton() { Object.assign(glouton, { phase: "dort", x: principal.repaire.x, y: principal.repaire.y, attente: GLOUTON.attente }); }
  function avancerGlouton(dt) {
    const caseDe = p => [Math.floor(p.x), Math.floor(p.y)], roulent = billes.filter(b => b.mode === "roule");
    if (!roulent.length) return;
    if (glouton.phase === "dort") {
      if ((glouton.attente -= dt) > 0) return;
      glouton.phase = "chasse"; annoncer("Le Croque-Pneus est réveillé… roule !");
    }
    // Il vise la bille la plus proche en suivant les couloirs
    let but = null, chemin = null, mini = Infinity;
    for (const b of roulent) {
      const c = cheminVers(principal, caseDe(glouton), caseDe(b)), l = c?.longueur ?? 0;
      if (l < mini) { mini = l; but = b; chemin = c; }
    }
    const cible = chemin ? { x: chemin.suivante[0] + 0.5, y: chemin.suivante[1] + 0.5 } : but;
    const dx = cible.x - glouton.x, dy = cible.y - glouton.y, d = Math.hypot(dx, dy), pas = Math.min(d, Math.min(GLOUTON.maxi, GLOUTON.vitesse + GLOUTON.parCase * mini) * dt);
    if (d > 1e-6) { glouton.x += dx / d * pas; glouton.y += dy / d * pas; tourner(glouton, dx, dy, dt); }
    const b = roulent.find(b => Math.hypot(b.x - glouton.x, b.y - glouton.y) < GLOUTON.prise);
    if (!b) return;
    if (invincible()) { annoncer("Bien joué ! Le Croque-Pneus rentre dans son repaire"); rentrerGlouton(); return; }
    chutes++;
    const gueule = { x: glouton.x, y: glouton.y };
    if (billes.length > 1 || arrivees) tomber(b, gueule, () => { retirer(b); perdues++; annoncer("Le Croque-Pneus a avalé une bille !"); });
    else tomber(b, gueule, () => { placerBille(b, principal.depart); rentrerGlouton(); annoncer("Avalée par le Croque-Pneus ! Retour au départ"); });
  }
  // L'arrivée du circuit : une fente en travers de la piste, au fond de la case ; « sens » : la direction dans laquelle on y entre.
  function fente(z) {
    const a = z.arrivee, [vc, vl] = voisines(z, Math.floor(a.x), Math.floor(a.y))[0], sx = Math.floor(a.x) - vc, sy = Math.floor(a.y) - vl;
    return { sx, sy, fond: { x: a.x + sx * 0.17, y: a.y + sy * 0.17 } };
  }
  function dansLaFente(b) {
    const { sx, sy } = fente(principal), dx = b.x - principal.arrivee.x, dy = b.y - principal.arrivee.y;
    return Math.abs(dx * sy + dy * sx) < 0.45 && dx * sx + dy * sy > -0.04 && dx * sx + dy * sy < 0.5;
  }

  // ---------- Boss de la deuxième partie : la lave et le bras mécanique ----------
  function avancerCombat(dt) {
    const b = billes[0];
    if (!b || b.mode !== "roule") return;
    const evenement = Fonderie.avancer(combat, b, dt);
    if (evenement === "coule") annoncer("La lave déborde derrière toi… fuis !");
    if (evenement === "vise" && !paliers.has("bras")) { paliers.add("bras"); annoncer("Le bras mécanique va poser un mur : prépare un autre chemin !"); }
    if (combat.fondus.includes(1) && !paliers.has("fonte")) { paliers.add("fonte"); annoncer("La lave fait fondre les murs !"); }
    if (evenement === "brulee") tomber(b, { x: b.x, y: b.y }, () => { retirer(b); perdre("La lave a englouti ta bille…"); });
  }

  // ---------- Usine : flammes, murs électriques, acide ----------
  function etatFlamme(f, tp) {
    const F = FLAMME;
    let s = (tp + f.rang * 1.9) % (F.eteinte + F.alerte + F.allumee);
    if (s < F.eteinte) return { phase: "eteinte", p: s / F.eteinte };
    if ((s -= F.eteinte) < F.alerte) return { phase: "alerte", p: s / F.alerte };
    return { phase: "allumee", p: (s - F.alerte) / F.allumee };
  }
  // Le n-ième trou d'acide de la zone : avancée (de 0 à 1) et rayon du trou, en cases.
  function etatAcide(n, tp) {
    const avancee = Math.max(0, Math.min(1, (tp - ACIDE.premiere - n * ACIDE.ecart) / ACIDE.duree));
    return { avancee, rayon: RAYON_PIEGE * Math.sqrt(avancee) };
  }
  // Mur électrique : la bille invincible passe au travers. Si l'invincibilité s'arrête pendant qu'elle est dedans, elle a le temps d'en sortir.
  function traverseElectrique(b) {
    if (invincible()) b.traverse = zone.electriques.some(m => auContact(b, m, 0));
    else if (b.traverse) b.traverse = zone === principal && zone.electriques.some(m => auContact(b, m, 0.03));
    return invincible() || b.traverse;
  }
  // Invincible à l'acide, au feu et à l'électricité, dès la sortie du labyrinthe annexe.
  function invincible() { return zone === principal && maintenant < invincibleJusqua; }
  function auContact(b, r, marge) {
    return Math.hypot(b.x - Math.max(r.x, Math.min(b.x, r.x + r.l)), b.y - Math.max(r.y, Math.min(b.y, r.y + r.h))) < b.rayon + marge;
  }

  // ---------- Boss : la grande araignée et les petites ----------
  function preparerAraignees(z) {
    petites = []; reveilBoss = null;
    // Les petites araignées n'entrent ni sur la plateforme, ni dans un passage obligé (elles le bloqueraient).
    combat = z.coulee ? Fonderie.creer(z) : null;
    if (combat) motifs();                              // préparées avant de jouer, pour ne pas saccader
    if (z.plateforme.length) {
      const depart = [Math.floor(z.depart.x), Math.floor(z.depart.y)], sortie = [Math.floor(z.arrivee.x), Math.floor(z.arrivee.y)];
      z.interdites = new Set(z.plateforme.map(String));
      for (let c = 0; c < z.colonnes; c++) for (let l = 0; l < z.lignes; l++) if (!cheminVers(z, depart, sortie, `${c},${l}`)) z.interdites.add(`${c},${l}`);
    }
    nids = z.nids.map((n, i) => ({ ...n, delai: PETITE.premiere + i * PETITE.ecart, ouvert: false }));
    araignee = z.plateforme.length && !z.coulee ? { phase: "cachee", x: z.depart.x, y: z.depart.y, angle: 0, depuis: 0, bond: null, reposJusqua: 0, grimpe: null, grimpeApres: 0 } : null;
  }

  // Bille tombée ou mordue : elle repart de la plateforme, et la grande araignée y rentre en attendant.
  function retourPlateforme(b) {
    placerBille(b, principal.depart);
    Object.assign(araignee, { phase: "cachee", x: principal.depart.x, y: principal.depart.y, bond: null, grimpe: null });
  }

  // Première case du plus court chemin de « de » vers « a », et longueur du chemin.
  // « sans » : case à éviter (facultatif).
  function cheminVers(z, de, a, sans = null) {
    const cle = p => p[0] + "," + p[1], but = cle(de);
    if (but === sans || cle(a) === sans) return null;
    const dist = { [cle(a)]: 0 }, file = [a];
    while (file.length) {
      const p = file.shift();
      for (const v of voisines(z, p[0], p[1])) {
        if (cle(v) in dist || cle(v) === sans) continue;
        dist[cle(v)] = dist[cle(p)] + 1;
        if (cle(v) === but) return { suivante: p, longueur: dist[but] };
        file.push(v);
      }
    }
    return null;
  }

  function tourner(a, dx, dy, dt) {
    if (Math.hypot(dx, dy) < 1e-6) return;
    const d = Math.atan2(dy, dx) - a.angle;
    a.angle += Math.atan2(Math.sin(d), Math.cos(d)) * Math.min(1, dt * 9);
  }

  // Case de l'autre côté d'un mur, si passer par-dessus rapproche beaucoup la grande araignée de la bille ; sinon null.
  function murAGrimper(tp, b) {
    if (araignee.bond || tp < araignee.grimpeApres) return null;
    const c = Math.floor(araignee.x), l = Math.floor(araignee.y), but = [Math.floor(b.x), Math.floor(b.y)];
    const longueur = de => de[0] === but[0] && de[1] === but[1] ? 0 : cheminVers(principal, de, but)?.longueur ?? Infinity;
    const ouvertes = voisines(principal, c, l).map(String);
    let meilleure = null, mini = longueur([c, l]) - ARAIGNEE.grimpe.gain;
    for (const v of [[c + 1, l], [c - 1, l], [c, l + 1], [c, l - 1]]) {
      if (v[0] < 0 || v[1] < 0 || v[0] >= principal.colonnes || v[1] >= principal.lignes || ouvertes.includes(String(v))) continue;
      const reste = longueur(v);
      if (reste <= mini) { mini = reste; meilleure = { x: v[0] + 0.5, y: v[1] + 0.5 }; }
    }
    return meilleure;
  }

  function avancerAraignees(dt) {
    const tp = tempsPartie(), b = billes[0], caseDe = p => [Math.floor(p.x), Math.floor(p.y)];
    if (b && araignee.phase === "cachee" && b.mode === "roule") {
      const [c, l] = caseDe(b);
      if (!principal.plateforme.some(p => p[0] === c && p[1] === l)) {
        araignee.phase = "sort"; araignee.depuis = tp;
        reveilBoss ??= tp;
        annoncer("L'araignée géante se réveille… fuis !");
      }
    } else if (araignee.phase === "sort" && tp - araignee.depuis >= ARAIGNEE.sortie) { araignee.phase = "chasse"; araignee.reposJusqua = tp + 1; araignee.grimpeApres = tp + ARAIGNEE.grimpe.repos; }
    else if (araignee.phase === "chasse" && araignee.grimpe) {
      const e = araignee.grimpe, p = Math.min(1, (tp - e.depuis) / ARAIGNEE.grimpe.duree);
      araignee.x = e.de.x + (e.vers.x - e.de.x) * p; araignee.y = e.de.y + (e.vers.y - e.de.y) * p;
      tourner(araignee, e.vers.x - e.de.x, e.vers.y - e.de.y, dt);
      e.p = p;
      if (p >= 1) { araignee.grimpe = null; araignee.grimpeApres = tp + ARAIGNEE.grimpe.repos; }
    } else if (b && araignee.phase === "chasse" && murAGrimper(tp, b)) {
      araignee.grimpe = { de: { x: araignee.x, y: araignee.y }, vers: murAGrimper(tp, b), depuis: tp, p: 0 };
      if (!paliers.has("grimpe")) { paliers.add("grimpe"); annoncer("Attention : elle grimpe aux murs !"); }
    } else if (b && araignee.phase === "chasse") {
      const ici = caseDe(araignee), B = ARAIGNEE.bond;
      let chemin = cheminVers(principal, ici, caseDe(b));
      const proche = !chemin || chemin.longueur <= B.portee;
      // De loin, elle vise la case où la bille s'apprête à entrer, pour lui couper la route.
      if (!proche && Math.hypot(b.vx, b.vy) > 0.5) {
        const [c, l] = caseDe(b), horizontal = Math.abs(b.vx) > Math.abs(b.vy);
        const devant = horizontal ? [c + Math.sign(b.vx), l] : [c, l + Math.sign(b.vy)];
        if (voisines(principal, c, l).some(v => v[0] === devant[0] && v[1] === devant[1])) chemin = cheminVers(principal, ici, devant) || chemin;
      }
      const bond = araignee.bond;
      if (!bond && proche && tp >= araignee.reposJusqua && b.mode === "roule") araignee.bond = { phase: "prepare", depuis: tp };
      else if (bond?.phase === "prepare" && tp - bond.depuis >= B.prepare) araignee.bond = { phase: "saute", depuis: tp };
      else if (bond?.phase === "saute" && tp - bond.depuis >= B.duree) { araignee.bond = null; araignee.reposJusqua = tp + B.repos; }
      const cible = chemin ? { x: chemin.suivante[0] + 0.5, y: chemin.suivante[1] + 0.5 } : b;   // même case : droit sur elle
      const vitesse = araignee.bond ? (araignee.bond.phase === "saute" ? B.vitesse : 0) : Math.min(ARAIGNEE.vitesseMax, ARAIGNEE.vitesse + ARAIGNEE.parCase * (chemin ? chemin.longueur : 0));
      const dx = cible.x - araignee.x, dy = cible.y - araignee.y, d = Math.hypot(dx, dy), pas = Math.min(d, vitesse * dt);
      if (d > 1e-6) { araignee.x += dx / d * pas; araignee.y += dy / d * pas; }
      if (araignee.bond || !chemin) tourner(araignee, b.x - araignee.x, b.y - araignee.y, dt);   // elle fixe la bille
      else tourner(araignee, dx, dy, dt);
    }
    // Les nids s'ouvrent un par un, une fois le boss réveillé ; ils restent ouverts, même après une chute.
    if (reveilBoss !== null) for (const n of nids) if (!n.ouvert && tp >= reveilBoss + n.delai) {
      n.ouvert = true;
      const c = caseDe(n), p = { cx: n.x, cy: n.y, x: n.x, y: n.y, ex: 0, ey: 0, de: c, vers: c, avance: 1, angle: 0, nee: tp };
      choisirCase(principal, p);
      petites.push(p);
    }
    for (const p of petites) {
      p.avance = Math.min(1, p.avance + PETITE.vitesse * dt);
      const sx = p.vers[0] - p.de[0], sy = p.vers[1] - p.de[1], doux = Math.min(1, dt * 6);
      p.ex += (-sy * PETITE.decalage - p.ex) * doux; p.ey += (sx * PETITE.decalage - p.ey) * doux;
      p.x = p.de[0] + 0.5 + sx * p.avance + p.ex; p.y = p.de[1] + 0.5 + sy * p.avance + p.ey;
      tourner(p, sx, sy, dt);
      if (p.avance >= 1) choisirCase(principal, p);
    }
  }

  function verifierAraignees() {
    const b = billes[0];
    if (!b || b.mode !== "roule") return;
    const touche = (a, prise) => Math.hypot(a.x - b.x, a.y - b.y) < prise;
    const surLeMur = araignee.grimpe && araignee.grimpe.p < 0.75;      // elle n'attrape rien tant qu'elle n'est pas redescendue
    if (araignee.phase === "chasse" && !surLeMur && touche(araignee, ARAIGNEE.prise)) {
      tomber(b, araignee, () => { retirer(b); perdre("L'araignée géante a attrapé ta bille…"); });
      return;
    }
    const p = petites.find(p => touche(p, PETITE.prise));
    if (p) { chutes++; tomber(b, p, () => { retourPlateforme(b); annoncer("Mordue par une petite araignée ! Retour à la zone noire"); }); }
  }

  // Les trous qui aspirent, dans la zone affichée (pas les trous bouchés, ni la sortie d'un téléport).
  function trousAspirants(b) {
    const T = THEMES[zone.theme] || THEMES.classique;
    if (!T.aspire) return [];
    const liste = zone.arrivee && (zone !== principal || sortieOuverte()) ? [zone.arrivee] : [];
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
    const { portee, force } = ASPIRATION;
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
    annoncer("Passage secret ! Chaque trou mène à un autre monde : 1, 2 ou 3");
  }

  // ---------- Ce qui arrive à une bille ----------
  function verifierTrous(b) {
    const dedans = (trou, rayon) => Physique.dansLeTrou(b, trou, rayon);

    // Salle secrète : chaque trou mène directement à un niveau
    const portail = (zone.portails || []).find(p => dedans(p, RAYON_TROU * 1.15));
    if (portail) {
      tomber(b, portail, () => {
        charger(portail.niveau);
        annoncer(`Passage secret : bienvenue au niveau ${portail.niveau} · ${principal.nom} !`);
      });
      return;
    }
    if (!zone.arrivee) return;

    // Arrivée du niveau : la bille est sauvée. Sortie de salle bonus : retour au niveau.
    const arrivee = zone === principal && THEMES[zone.theme]?.circuit ? dansLaFente(b) : dedans(zone.arrivee, RAYON_TROU);
    if (arrivee && (zone !== principal || sortieOuverte())) {
      if (zone === principal) {
        tomber(b, zone.arrivee, () => { retirer(b); arrivees++; if (billes.length) annoncer("Une bille arrivée ! Amène les autres"); });
      } else {
        const salle = zone, gagne = bonusPris;
        tomber(b, zone.arrivee, () => {
          billes = billesEnAttente; billesEnAttente = [];
          const rose = principal.roses[salleCourante];
          placerBille(b, rose); billes.push(b);
          if (salle.cle) {
            const reste = clesDe(principal).length - clesPrises.size;
            if (!gagne) {                          // sorti sans la bille : le trou reste ouvert
              rosesUtilises.delete(salleCourante); b.ignorer = rose;
              annoncer(`Il manque la bille ${CLES[salle.cle].nom} : ce trou reste ouvert`);
            } else {
              if (!reste) ouvertureDepuis = maintenant;
              annoncer(reste ? `Bille ${CLES[salle.cle].nom} rapportée ! Encore ${reste}` : "Les 4 billes sont réunies : la sortie s'ouvre !");
            }
          }
          if (gagne) {
            if (salle.typeBonus in reserve) {     // bouchons, téléporteur : mis en réserve
              reserve[salle.typeBonus]++;
              annoncer(BONUS[salle.typeBonus].reserve);
            }
            if (salle.typeBonus === "invincible") {   // tout de suite, dès la sortie du labyrinthe annexe
              invincibleJusqua = maintenant + DUREE_INVINCIBLE * 1000;
              annoncer(`${BONUS.invincible.nom} : ${detailInvincible()} !`);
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
      const i = principal.roses.findIndex((r, n) => !rosesUtilises.has(n) && r !== b.ignorer && dedans(r, RAYON_TROU));
      if (i >= 0) {
        rosesUtilises.add(i);
        tomber(b, principal.roses[i], () => {
          retirer(b);
          for (const autre of billes) { autre.vx = 0; autre.vy = 0; }
          billesEnAttente = billes; billes = [b];
          salleCourante = i; bonusPris = false;
          placerBille(b, principal.salles[i].depart);
          entrerZone(principal.salles[i]);
          const cle = principal.salles[i].cle;
          annoncer(cle ? `${principal.salles[i].nom} : trouve la bille ${CLES[cle].nom}, puis ressors par le trou de la même couleur`
            : "Salle bonus : ramasse l'étoile, puis ressors par le " + (THEMES[principal.theme]?.circuit ? "stand de réparation" : "trou rose"));
        });
        return;
      }
    }

    // Bonus à ramasser (salle bonus)
    if (zone.bonus && !bonusPris && Math.hypot(b.x - zone.bonus.x, b.y - zone.bonus.y) < b.rayon + 0.18) {
      bonusPris = true;
      if (zone.cle) { clesPrises.add(zone.cle); annoncer(`Bille ${CLES[zone.cle].nom} attrapée ! Rejoins la sortie`); }
      else {
        annoncer(`Étoile ramassée : ${BONUS[zone.typeBonus].nom} ! Rejoins la sortie`);
        ui.niveau.textContent = `Salle bonus · ${zone.nom}`;       // la surprise est dévoilée
      }
    }

    // Usine : mur électrique touché, ou flammes allumées → retour au départ.
    const choc = invincible() ? null : !b.traverse && zone.electriques.some(m => auContact(b, m, 0.012)) ? "Électrocutée ! Ne touche pas les murs électriques"
      : zone.flammes.some(f => etatFlamme(f, tempsPartie()).phase === "allumee" && auContact(b, f, -0.06)) ? "Brûlée ! Attends que les flammes s'éteignent" : null;
    if (choc) {
      chutes++;
      tomber(b, { x: b.x, y: b.y }, () => { placerBille(b, zone.depart); annoncer(choc); });
      return;
    }

    // Trous piégés : les fixes, et les trous mobiles quand ils sont ouverts
    if (bouchonsActifs() || (invincible() && (THEMES[zone.theme]?.acide || THEMES[zone.theme]?.cubes))) return;
    const loin = Math.max(RAYON_PIEGE + b.rayon, (THEMES[zone.theme] || THEMES.classique).aspire ? ASPIRATION.portee + 0.3 : 0);
    if (b.ignorer && !dedans(b.ignorer, loin)) b.ignorer = null;   // sortie du téléporteur
    const acide = (THEMES[zone.theme] || THEMES.classique).acide;
    const fixes = zone.pieges.filter((p, n) => !acide || dedans(p, etatAcide(n, tempsPartie()).rayon));   // l'acide perce son trou peu à peu
    const ouverts = fixes.concat(zone === principal ? nids.filter(n => n.ouvert) : [], zone.mobiles.filter(m => etatMobile(m, tempsPartie()).mortel));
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
      // Départ posé sur la sortie, maintenant ouverte : on repart du dernier trou visité, sinon tomber ferait gagner.
      const surSortie = zone === principal && clesDe(principal).length && sortieOuverte();
      const retour = surSortie ? principal.roses[salleCourante] : zone.depart;
      tomber(b, piege, () => zone === principal && araignee ? retourPlateforme(b) : placerBille(b, retour));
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
    if (etat === "menu") { precedent = t; dessinerCendres(t); return; }
    const dt = precedent === null ? 0 : Math.min((t - precedent) / 1000, 1 / 20);
    precedent = t; maintenant = t;
    const g = pourTests.forcerPente || inclinaison.lire();

    if (etat === "pret" || etat === "enCours") {
      // Roulement en 3 sous-pas, avec les chocs entre billes.
      const mursSolides = combat && zone === principal ? zone.murs.concat(combat.poses) : zone.murs;
      const roulent = billes.filter(b => b.mode === "roule");
      if (etat === "enCours" && zone === principal && karts.length) avancerKarts(dt);
      for (let i = 0; i < 3; i++) {
        for (const b of roulent) {
          const a = aspiration(b);
          if (karts.length && zone === principal && etat === "enCours") percuter(b);
          Physique.avancer(b, { x: g.x + a.x, y: g.y + a.y }, dt / 3, traverseElectrique(b) ? zone.mursPerces : mursSolides);
        }
        for (let a = 0; a < roulent.length; a++)
          for (let c = a + 1; c < roulent.length; c++) Physique.entreBilles(roulent[a], roulent[c]);
      }
      if (etat === "pret" && billes.some(b => Math.hypot(b.x - zone.depart.x, b.y - zone.depart.y) > 0.05)) {
        etat = "enCours"; debut = t;
      }
      if (etat === "enCours") for (const b of roulent) if (b.mode === "roule") verifierTrous(b);
      if (etat === "enCours" && principal.secret) for (const b of roulent) if (b.mode === "roule") verifierSecret(b);
      if (etat === "enCours" && zone === principal && poissons.length) { avancerPoissons(dt); verifierPoissons(); }
      if (etat === "enCours" && zone === principal && araignee) { avancerAraignees(dt); verifierAraignees(); }
      if (etat === "enCours" && zone === principal && zombies.length) { avancerZombies(dt); verifierZombies(); }
      if (etat === "enCours" && zone === principal && glouton) avancerGlouton(dt);
      if (etat === "enCours" && zone === principal && combat) avancerCombat(dt);
      // Chutes et apparitions, bille par bille.
      for (const b of [...billes]) {
        if (b.mode === "chute") {
          b.anim = Math.min(1, b.anim + dt / DUREE_CHUTE);
          const fond = THEMES[zone.theme]?.circuit && b.vers === principal.arrivee ? fente(principal).fond : b.vers;
          b.x += (fond.x - b.x) * Math.min(1, dt * 12);
          b.y += (fond.y - b.y) * Math.min(1, dt * 12);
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
    afficherConseil();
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
    const dessin = peindrePlateau(zone, innerWidth, innerHeight, dpr, { salle: zone !== principal && zone !== principal.secret, fermes: rosesUtilises, trappe: zone === principal && !sortieOuverte(), bas: BANDE_BAS });
    ({ echelle, ox, oy } = dessin);
    plateau = dessin.image;
  }

  // Plateau d'une zone (sol, trous, murs) dans une image de largeur × hauteur pixels :
  // l'écran de jeu, ou une vignette du menu. Peint une fois à chaque entrée dans la zone.
  function peindrePlateau(z, largeur, hauteur, dpr, { salle = false, fermes = new Set(), trappe = clesDe(z).length > 0, fondEcran = "#111", bas = 0 } = {}) {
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
    if (T.circuit) peindrePiste(k, z, ox, oy, echelle);
    if (T.cubes) peindreChemin(k, z, ox, oy, echelle);
    if (T.plaques) {                       // plaques de tôle rivetées
      k.strokeStyle = "rgba(0,0,0,0.28)"; k.lineWidth = 1;
      for (let c = 0; c < z.colonnes; c++) for (let l = 0; l < z.lignes; l++) {
        const x = ox + c * echelle, y = oy + l * echelle;
        k.fillStyle = (c + l) % 2 ? "rgba(255,255,255,0.035)" : "rgba(0,0,0,0.05)"; k.fillRect(x, y, echelle, echelle); k.strokeRect(x, y, echelle, echelle);
        k.fillStyle = "rgba(200,215,230,0.28)";
        for (const [rx, ry] of [[0.17, 0.17], [0.83, 0.17], [0.17, 0.83], [0.83, 0.83]]) { k.beginPath(); k.arc(x + rx * echelle, y + ry * echelle, echelle * 0.022, 0, 2 * Math.PI); k.fill(); }
      }
    }
    if (T.lave) peindreLave(k, ox, oy, L, H, echelle);
    if (T.eau) peindreEau(k, ox, oy, L, H, echelle);
    if (T.etoiles) {                       // ciel étoilé
      let graine = 9;
      const hasard = () => ((graine = (graine * 16807) % 2147483647) / 2147483647);
      for (let i = 0; i < z.colonnes * z.lignes * 6; i++) {
        k.fillStyle = `rgba(255,255,255,${0.2 + hasard() * 0.6})`;
        k.beginPath(); k.arc(ox + hasard() * L, oy + hasard() * H, 0.5 + hasard() * 1.6, 0, 2 * Math.PI); k.fill();
      }
    }
    if (z.plateforme.length) {             // plateforme noire du boss
      k.fillStyle = "#0b0b0d";
      for (const [c, l] of z.plateforme) k.fillRect(ox + c * echelle - 0.5, oy + l * echelle - 0.5, echelle + 1, echelle + 1);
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
    else if (T.circuit) { if (salle) stand(k, px(z.arrivee), py(z.arrivee), echelle); else peindreArrivee(k, z, ox, oy, echelle); }
    else if (T.cubes) { if (salle) trouCarre(k, px(z.arrivee), py(z.arrivee), echelle); else liquide(k, px(z.arrivee), py(z.arrivee), 0.6 * echelle, "eau", 0); }
    else if (T.trousEau) trouEau(k, px(z.arrivee), py(z.arrivee), RAYON_TROU * echelle, salle ? EAU_ROSE : EAU_ARRIVEE);
    else if (trappe) dessinerTrappe(k, px(z.arrivee), py(z.arrivee), RAYON_TROU * echelle, clesDe(z), clesPrises);
    else if (!salle) trou(k, z.arrivee, RAYON_TROU, T.arrivee[0], T.arrivee[1]);
    else if (T.crateres) cratere(k, ox + z.arrivee.x * echelle, oy + z.arrivee.y * echelle, RAYON_TROU * echelle, 1, LAVE_ROSE);
    else trou(k, z.arrivee, RAYON_TROU, ...couleursTrou(z.cle));
    // Trous roses : ouverts, ou refermés une fois utilisés
    z.roses.forEach((r, i) => {
      if (!fermes.has(i)) {               // ouvert : trou rose, ou cratère de lave rose dans le volcan
        if (T.crateres) cratere(k, ox + r.x * echelle, oy + r.y * echelle, RAYON_TROU * echelle, 1, LAVE_ROSE);
        else if (T.circuit) stand(k, px(r), py(r), echelle);
        else if (T.cubes) trouCarre(k, px(r), py(r), echelle);
        else if (T.trousEau) trouEau(k, px(r), py(r), RAYON_TROU * echelle, EAU_ROSE);
        else trou(k, r, RAYON_TROU, ...couleursTrou(z.salles[i].cle));
        return;
      }
      const x = ox + r.x * echelle, y = oy + r.y * echelle, rr = RAYON_TROU * echelle;
      const teinte = z.salles[i].cle ? CLES[z.salles[i].cle].rvb : "255,95,180";
      if (T.cubes || T.circuit) { k.strokeStyle = `rgba(${teinte},0.6)`; k.lineWidth = 3; k.setLineDash([6, 6]); k.strokeRect(x - rr, y - rr, 2 * rr, 2 * rr); k.setLineDash([]); return; }
      k.fillStyle = `rgba(${teinte},0.25)`; k.beginPath(); k.arc(x, y, rr, 0, 2 * Math.PI); k.fill();
      k.strokeStyle = `rgba(${teinte},0.5)`; k.lineWidth = 2; k.setLineDash([5, 5]);
      k.beginPath(); k.arc(x, y, rr, 0, 2 * Math.PI); k.stroke(); k.setLineDash([]);
    });
    // Trous piégés : plus petits, cerclés de rouge ; cratères de lave dans le volcan
    for (const p of z.pieges) {
      if (T.crateres) cratere(k, ox + p.x * echelle, oy + p.y * echelle, RAYON_PIEGE * echelle);
      else if (T.cubes) liquide(k, px(p), py(p), 0.4 * echelle, "lave", 0);
      else if (T.acide) { if (fondEcran === null) trouAcide(k, px(p), py(p), echelle, RAYON_PIEGE * echelle, 1, p.x * 3 + p.y, 0); }   // en jeu, l'acide est animé
      else if (T.trousEau) trouEau(k, px(p), py(p), RAYON_PIEGE * echelle);
      else trou(k, p, RAYON_PIEGE, "#e5482f", "#3a0d0d");
    }
    // Départ : petit rond clair
    const sx = ox + z.depart.x * echelle, sy = oy + z.depart.y * echelle;
    if (!clesDe(z).length) {              // sauf si le départ est posé sur la sortie
      k.strokeStyle = T.depart; k.lineWidth = 2;
      k.beginPath(); k.arc(sx, sy, RAYON_TROU * echelle * 0.9, 0, 2 * Math.PI); k.stroke();
    }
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
    if (T.circuit) for (const b of blocs) {            // boîtes surprises
      const [i, j] = b.split(",").map(Number);
      k.drawImage(boites()[(i * 3 + j * 5) % 3], ox + (i - 0.5) * pas, oy + (j - 0.5) * pas, pas, pas);
    }
    else if (T.cubes) for (const b of blocs) {              // blocs d'herbe : la terre se voit au bord du bas
      const [i, j] = b.split(",").map(Number), x = ox + (i - 0.5) * pas, y = oy + (j - 0.5) * pas, n = (i * 7 + j * 13) % 4;
      k.imageSmoothingEnabled = false;
      if (!blocs.has(i + "," + (j + 1))) k.drawImage(tuiles().terre[n], x, y + pas, pas, pas * 0.375);
      k.drawImage(tuiles().herbe[n], x, y, pas + 0.5, pas + 0.5);
    }
    else for (const b of blocs) {
      const [i, j] = b.split(",").map(Number);
      const bord = T.bordDanger && (i === 0 || j === 0 || i === Math.round(z.colonnes / e) || j === Math.round(z.lignes / e));
      bloc(k, ox + (i - 0.5) * pas, oy + (j - 0.5) * pas, pas, !bord ? T.bloc
        : Math.floor((i + j) / 2) % 2 ? ["#26282b", "#4a4d52", "#3a3d41", "#101113", "#1b1d1f"] : ["#f2b61d", "#ffdc6e", "#f9c83f", "#a87708", "#c98f10"]);   // rayures jaunes et noires
    }
    if (fondEcran === null) {                                    // vignette du menu
      z.karts.forEach((f, i) => dessinerKart(k, px(f), py(f), echelle, i * 1.6, i, 0));
      if (z.repaire) dessinerGlouton(k, px(z.repaire), py(z.repaire), echelle, Math.PI / 2, 0, true);
      for (const f of z.zombies) dessinerZombie(k, px(f), py(f), echelle, Math.PI / 2, 0);
      for (const m of z.electriques) dessinerElectrique(k, ox, oy, echelle, m, 0);
      for (const f of z.flammes) dessinerFlamme(k, ox, oy, echelle, f, { phase: "allumee", p: 0.5 }, 0);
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

  // Nombre « au hasard » entre 0 et 1, mais toujours le même pour la même graine.
  function melange(graine) { const h = Math.sin(graine * 12.9898) * 43758.5453; return h - Math.floor(h); }

  // Acide : une goutte tombe, ronge la tôle, et finit par percer un trou. r = rayon du trou (pixels), avancee = de 0 à 1.
  function trouAcide(k, x, y, e, r, avancee, graine, t) {
    const contour = (rayon, relief) => {
      k.beginPath();
      for (let i = 0; i < 40; i++) {
        const a = i / 40 * 2 * Math.PI;
        const d = rayon * (1 + relief * (0.09 * Math.sin(3 * a + graine) + 0.07 * Math.sin(5 * a + graine * 2.3) + 0.03 * Math.sin(4 * a - t / 500)));
        k.lineTo(x + Math.cos(a) * d, y + Math.sin(a) * d);
      }
      k.closePath();
    };
    const R = Math.max(r, e * 0.07);
    const halo = k.createRadialGradient(x, y, R * 0.8, x, y, R * 1.9);
    halo.addColorStop(0, "rgba(150,255,40,0.4)"); halo.addColorStop(1, "rgba(150,255,40,0)");
    k.fillStyle = halo; k.beginPath(); k.arc(x, y, R * 1.9, 0, 2 * Math.PI); k.fill();
    contour(R * 1.32, 1.6); k.fillStyle = "rgba(38,30,12,0.75)"; k.fill();                      // tôle brûlée
    const vert = k.createRadialGradient(x - R * 0.2, y - R * 0.25, R * 0.1, x, y, R * 1.2);
    vert.addColorStop(0, "#e4ff6a"); vert.addColorStop(0.6, "#9cf023"); vert.addColorStop(1, "#3f8f06");
    contour(R * 1.14, 1); k.fillStyle = vert; k.fill();                                          // acide
    k.strokeStyle = "#d8ff70"; k.lineWidth = Math.max(1, e * 0.014); k.stroke();
    if (avancee <= 0) return;
    const fond = k.createRadialGradient(x + r * 0.12, y + r * 0.18, r * 0.1, x, y, r * 0.95);    // le trou, noir au fond
    fond.addColorStop(0, "#000"); fond.addColorStop(0.72, "#050a02"); fond.addColorStop(1, "#24400a");
    contour(r * 0.92, 1.3); k.fillStyle = fond; k.fill();
    k.save(); k.clip(); k.lineCap = "round";                                                      // l'acide coule dans le trou
    for (let i = 0; i < 6; i++) {
      const a = i * 1.05 + graine, long = 0.2 + 0.2 * melange(graine + i) + 0.07 * Math.sin(t / 400 + i * 2);
      k.strokeStyle = i % 2 ? "#7ed321" : "#b4f53c"; k.lineWidth = r * (0.12 + 0.07 * melange(graine * 3 + i));
      k.beginPath(); k.moveTo(x + Math.cos(a) * r * 1.05, y + Math.sin(a) * r * 1.05);
      k.lineTo(x + Math.cos(a) * r * (0.95 - long), y + Math.sin(a) * r * (0.95 - long)); k.stroke();
    }
    k.restore();
  }
  function dessinerAcide(t) {
    zone.pieges.forEach((p, n) => {
      const { avancee, rayon } = etatAcide(n, tempsPartie()), x = ox + p.x * echelle, y = oy + p.y * echelle, r = rayon * echelle;
      trouAcide(ctx, x, y, echelle, r, avancee, p.x * 3 + p.y, t);
      const bord = Math.max(r, echelle * 0.05), ronge = avancee > 0 && avancee < 1;
      for (let i = 0; i < (ronge ? 7 : 3); i++) {                        // bulles sur le bord
        const u = t / 900 + i * 0.27 + n * 0.41, s = u % 1, a = 2 * Math.PI * melange(Math.floor(u) + i * 7 + n);
        ctx.strokeStyle = `rgba(240,255,170,${1 - s})`; ctx.fillStyle = `rgba(190,255,70,${0.6 * (1 - s)})`; ctx.lineWidth = 1.2;
        ctx.beginPath(); ctx.arc(x + Math.cos(a) * bord * 1.05, y + Math.sin(a) * bord * 1.05, echelle * (0.01 + 0.035 * s), 0, 2 * Math.PI); ctx.fill(); ctx.stroke();
      }
      if (ronge) for (let i = 0; i < 5; i++) {                           // vapeur tant que le sol se fait ronger
        const s = (t / 1500 + i / 5) % 1, d = echelle * (0.07 + 0.1 * s);
        ctx.globalAlpha = 0.4 * Math.sin(Math.PI * s);
        ctx.drawImage(lueur("205,235,150"), x + (melange(i + n) - 0.5) * bord * 1.4 + Math.sin(t / 500 + i) * 3 - d, y - s * echelle * 0.4 - d, 2 * d, 2 * d);
        ctx.globalAlpha = 1;
      }
    });
  }

  // Tache de lumière floue, peinte une seule fois par couleur puis recopiée (bien plus rapide qu'un flou à chaque image).
  const lueurs = {};
  function lueur(rvb) {
    if (lueurs[rvb]) return lueurs[rvb];
    const c = document.createElement("canvas"); c.width = c.height = 64;
    const k = c.getContext("2d"), d = k.createRadialGradient(32, 32, 0, 32, 32, 32);
    d.addColorStop(0, `rgba(${rvb},1)`); d.addColorStop(0.35, `rgba(${rvb},0.65)`); d.addColorStop(1, `rgba(${rvb},0)`);
    k.fillStyle = d; k.fillRect(0, 0, 64, 64);
    return lueurs[rvb] = c;
  }

  // Mur électrique : bobines de cuivre et éclairs qui restent dans l'épaisseur du mur.
  // « ouvert » : la bille est invincible, le mur s'efface et la laisse passer.
  function dessinerElectrique(k, ox, oy, e, m, t, ouvert = false) {
    const long = (m.vertical ? m.h : m.l) * e, large = (m.vertical ? m.l : m.h) * e;
    k.save();
    if (ouvert) { k.fillStyle = "#4d5862"; k.fillRect(ox + m.x * e, oy + m.y * e, (m.l + (m.vertical ? 0.045 : 0)) * e, (m.h + (m.vertical ? 0 : 0.05)) * e); }
    k.translate(ox + (m.x + m.l / 2) * e, oy + (m.y + m.h / 2) * e); if (m.vertical) k.rotate(Math.PI / 2);
    if (!ouvert) { k.fillStyle = "#10203f"; k.fillRect(-long / 2, -large / 2, long, large); }
    k.fillStyle = "#d9822b"; for (const s of [-1, 1]) k.fillRect(s * long / 2 - large * 0.2, -large * 0.5, large * 0.4, large);
    if (ouvert) k.globalAlpha = 0.3; else { k.shadowColor = "#38c6ff"; k.shadowBlur = e * 0.08; }
    k.lineJoin = "round";
    const image = Math.floor(t / 70);
    for (let n = ouvert ? 2 : 0; n < 3; n++) {
      k.strokeStyle = n ? "#58d4ff" : "#f2fdff"; k.lineWidth = Math.max(1.2, e * (n ? 0.022 : 0.034));
      k.beginPath(); k.moveTo(-long / 2, 0);
      for (let i = 1; i < 9; i++) k.lineTo(-long / 2 + long * i / 9, (melange(image * 7 + n * 31 + i * 17 + m.x * 5) - 0.5) * large * 0.85);
      k.lineTo(long / 2, 0); k.stroke();
    }
    k.restore();
  }

  // Mur de flammes : deux brûleurs toujours visibles ; veilleuses et étincelles pendant l'alerte, puis le feu barre le passage.
  // Le feu est fait de taches de lumière qui montent, rétrécissent et passent du jaune au rouge.
  function dessinerFlamme(k, ox, oy, e, f, { phase, p }, t) {
    const horizontal = f.horizontale, long = (horizontal ? f.l : f.h) * e, large = (horizontal ? f.h : f.l) * e;
    const cx = ox + (f.x + f.l / 2) * e, cy = oy + (f.y + f.h / 2) * e;
    const surLigne = (u, ecart = 0) => horizontal ? [cx + u * long, cy + ecart] : [cx + ecart, cy + u * long];   // u : de -0,5 à 0,5
    const tache = (rvb, x, y, rx, ry, alpha) => { k.globalAlpha = Math.max(0, Math.min(1, alpha)); k.drawImage(lueur(rvb), x - rx, y - ry, 2 * rx, 2 * ry); };
    k.save();
    k.fillStyle = "rgba(20,10,5,0.45)";                                 // sol noirci
    if (horizontal) k.fillRect(cx - long / 2, cy - large * 0.3, long, large * 0.6); else k.fillRect(cx - large * 0.3, cy - long / 2, large * 0.6, long);
    if (phase === "allumee") {
      const force = Math.min(1, p * 8, (1 - p) * 8), vacille = 0.9 + 0.1 * Math.sin(t / 70 + f.rang);
      tache("255,90,10", cx, cy, e * (horizontal ? 0.75 : 0.5), e * (horizontal ? 0.5 : 0.75), 0.55 * force * vacille);   // reflet sur le sol
      const feu = [];
      for (let i = 0; i < 56; i++) {
        const u = t / (430 + 260 * melange(i)) + melange(i + 50), s = u % 1, tirage = Math.floor(u) * 13 + i;
        feu.push({ s, x: ((i * 0.618) % 1 - 0.5) * 0.92, ecart: (melange(tirage) - 0.5) * large * (horizontal ? 0.9 : 1.5), i });
      }
      for (const [debut, rvb, taille, alpha] of [[0.2, "215,35,5", 1.5, 0.5], [0, "255,105,10", 1.15, 0.5], [0, "255,200,60", 0.7, 0.55]]) {
        k.globalCompositeOperation = taille < 1 ? "lighter" : "source-over";           // le cœur du feu s'illumine
        for (const { s, x, ecart, i } of feu) {
          if (s < debut || (taille < 1 && s > 0.6)) continue;
          const [px, py] = surLigne(x, ecart * (1 - 0.5 * s)), r = e * 0.13 * taille * (1 - 0.7 * s) * force;
          tache(rvb, px + Math.sin(t / 130 + i) * e * 0.035 * s, py - e * 0.34 * s * force + e * 0.04, r, r * (1.4 + 0.9 * s), alpha * (1 - s * 0.8));
        }
      }
      k.globalCompositeOperation = "source-over";
      for (let i = 0; i < 7; i++) {                                     // étincelles qui s'envolent
        const u = t / 800 + i / 7, s = u % 1, [px, py] = surLigne(melange(Math.floor(u) * 5 + i) - 0.5);
        k.globalAlpha = (1 - s) * force; k.fillStyle = "#ffe08a";
        k.beginPath(); k.arc(px + Math.sin(t / 200 + i * 2) * e * 0.06, py - s * e * 0.6, e * 0.013, 0, 2 * Math.PI); k.fill();
      }
    } else if (phase === "alerte") {
      for (const s of [-1, 1]) {                                        // veilleuses : elles grandissent jusqu'à l'embrasement
        const [px, py] = surLigne(s * 0.42), h = e * (0.05 + 0.09 * p) * (0.85 + 0.15 * Math.sin(t / 45 + s));
        tache("255,120,15", px, py - h * 0.6, h, h * 1.7, 0.9); tache("255,225,110", px, py - h * 0.3, h * 0.5, h, 1);
      }
      for (let i = 0; i < 12; i++) {
        const s = (t / 260 + i * 0.37) % 1, cote = i % 2 ? 1 : -1, [px, py] = surLigne(cote * (0.5 - s * 0.5), Math.sin(i * 5) * large * 0.5 * s);
        tache(i % 3 ? "255,170,50" : "255,235,150", px, py, e * 0.035, e * 0.035, (1 - s) * (0.5 + 0.5 * p));
      }
    }
    k.globalAlpha = 1;
    for (const s of [-1, 1]) {                                          // brûleurs
      const [px, py] = surLigne(s * 0.5), a = (horizontal ? 0.35 : 0.5) * large, b = (horizontal ? 0.5 : 0.35) * large;
      k.fillStyle = "#2b2e33"; k.fillRect(px - a, py - b, 2 * a, 2 * b);
      k.fillStyle = phase === "eteinte" ? "#5a3320" : phase === "alerte" ? (Math.floor(t / 100) % 2 ? "#ffb020" : "#7a3a10") : "#ff5a1c";
      k.beginPath(); k.arc(px, py, large * 0.24, 0, 2 * Math.PI); k.fill();
    }
    k.restore();
  }

  // Lave du boss : deux images carrées qui se répètent, calculées une seule fois. « croute » : des plaques sombres
  // séparées par des fissures brûlantes ; « coulee » : des filets de lave claire qui glissent par-dessus.
  let motifsLave = null;
  function motifs() {
    if (motifsLave) return motifsLave;
    const N = 320, G = 10, bosses = periode => (x, y) => {              // relief doux, qui se répète sans raccord
      const g = (i, j) => melange(((i % periode) + periode) % periode * 31.7 + ((j % periode) + periode) % periode * 17.3 + periode);
      const i = Math.floor(x * periode), j = Math.floor(y * periode), u = x * periode - i, v = y * periode - j, f = q => q * q * (3 - 2 * q);
      return (g(i, j) * (1 - f(u)) + g(i + 1, j) * f(u)) * (1 - f(v)) + (g(i, j + 1) * (1 - f(u)) + g(i + 1, j + 1) * f(u)) * f(v);
    };
    const gros = bosses(5), moyen = bosses(11), fin = bosses(29), grain = bosses(80), image = () => { const c = document.createElement("canvas"); c.width = c.height = N; return c; };
    const etapes = [[0, 24, 10, 8], [0.22, 62, 16, 8], [0.42, 150, 26, 4], [0.62, 232, 74, 6], [0.8, 255, 150, 26], [1, 255, 236, 140]];
    const teinte = q => { let i = 1; while (i < etapes.length - 1 && q > etapes[i][0]) i++; const [a, b] = [etapes[i - 1], etapes[i]], u = Math.max(0, Math.min(1, (q - a[0]) / (b[0] - a[0]))); return [1, 2, 3].map(n => a[n] + (b[n] - a[n]) * u); };
    const croute = image(), coulee = image(), kc = croute.getContext("2d"), kl = coulee.getContext("2d"), dc = kc.createImageData(N, N), dl = kl.createImageData(N, N);
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      const u = x / N, v = y / N, m = moyen(u, v), f = fin(u, v), g = gros(u, v);
      const px = u * G + (m - 0.5) * 1.1 + (f - 0.5) * 0.35, py = v * G + (moyen(v, u) - 0.5) * 1.1 + (fin(v, u) - 0.5) * 0.35;
      let d1 = 9, d2 = 9;                                               // distance à la fissure la plus proche
      for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) {
        const ci = Math.floor(px) + i, cj = Math.floor(py) + j, n = ((ci % G) + G) % G * 7.13 + ((cj % G) + G) % G * 91.7;
        const d = Math.hypot(ci + melange(n) - px, cj + melange(n + 0.5) - py);
        if (d < d1) { d2 = d1; d1 = d; } else if (d < d2) d2 = d;
      }
      const fissure = Math.exp(-(d2 - d1) * (9 - 6.5 * g)), i = 4 * (y * N + x);
      const [ro, ve, bl] = teinte(fissure * 0.72 + g * 0.34 + (grain(u, v) - 0.5) * 0.12 + (f - 0.5) * 0.1);
      dc.data[i] = ro; dc.data[i + 1] = ve; dc.data[i + 2] = bl; dc.data[i + 3] = 255;
      const filet = Math.max(0, 1 - Math.abs(gros(v, u) * 0.6 + m * 0.4 - 0.5) * 13);
      dl.data[i] = 255; dl.data[i + 1] = 120 + 110 * filet; dl.data[i + 2] = 20 + 80 * filet; dl.data[i + 3] = 190 * filet * filet;
    }
    kc.putImageData(dc, 0, 0); kl.putImageData(dl, 0, 0);
    return motifsLave = { croute: ctx.createPattern(croute, "repeat"), coulee: ctx.createPattern(coulee, "repeat"), taille: N };
  }
  // Couleur du métal, de sombre (0) à chauffé à blanc (1).
  function metalChaud(q) {
    const e = [[70, 74, 80], [120, 28, 14], [226, 60, 14], [255, 150, 36], [255, 236, 160]], u = Math.max(0, Math.min(0.999, q)) * 4, i = Math.floor(u);
    return `rgb(${e[i].map((n, j) => Math.round(n + (e[i + 1][j] - n) * (u - i))).join()})`;
  }

  // Peindre toute la lave coûte cher : on la peint dans une image réduite, 14 fois par seconde, et on recopie cette image.
  let calque = null;
  function dessinerCoulee(t) {
    if (!combat.inondees) return;
    const L = Math.ceil(innerWidth * 0.7), H = Math.ceil(innerHeight * 0.7);
    if (!calque || calque.image.width !== L || calque.image.height !== H) {
      const image = document.createElement("canvas"); image.width = L; image.height = H;
      calque = { image, k: image.getContext("2d"), quand: null, combat: null };
    }
    if (calque.combat !== combat || calque.quand === null || Math.abs(t - calque.quand) > 70) {
      const k = calque.k;
      k.setTransform(1, 0, 0, 1, 0, 0); k.clearRect(0, 0, L, H); k.setTransform(L / innerWidth, 0, 0, H / innerHeight, 0, 0);
      peindreCoulee(k, t);
      calque.quand = t; calque.combat = combat;
    }
    ctx.drawImage(calque.image, 0, 0, innerWidth, innerHeight);
  }
  // Le contour de la lave se calcule sur une petite grille (FINESSE points par case) : on y pose les cases inondées,
  // on adoucit pour arrondir les angles, puis un peu de hasard ondule le bord. Aucune ligne droite ne survit.
  const FINESSE = 18, BORD = 0.5;                       // BORD : marge autour du plateau, en cases
  let grille = null;
  function preparerGrille() {
    const L = Math.round((zone.colonnes + 2 * BORD) * FINESSE), H = Math.round((zone.lignes + 2 * BORD) * FINESSE);
    if (grille?.L === L && grille.H === H) return grille;
    const image = () => { const c = document.createElement("canvas"); c.width = L; c.height = H; return c; };
    const bruit = (pas, graine) => {                    // bosses douces de « pas » points de large
      const n = new Float32Array(L * H), g = (i, j) => melange(i * 31.7 + j * 17.3 + graine) - 0.5, f = q => q * q * (3 - 2 * q);
      for (let y = 0; y < H; y++) for (let x = 0; x < L; x++) {
        const i = Math.floor(x / pas), j = Math.floor(y / pas), u = f(x / pas - i), v = f(y / pas - j);
        n[y * L + x] = (g(i, j) * (1 - u) + g(i + 1, j) * u) * (1 - v) + (g(i, j + 1) * (1 - u) + g(i + 1, j + 1) * u) * v;
      }
      return n;
    };
    const grosA = bruit(9, 1), fin = bruit(4, 2), grosB = bruit(10, 3);
    for (let i = 0; i < fin.length; i++) grosA[i] = grosA[i] * 0.75 + fin[i] * 0.35;
    const masque = image(), rive = image(), km = masque.getContext("2d"), kr = rive.getContext("2d");
    return grille = { L, H, plein: new Float32Array(L * H), temp: new Float32Array(L * H), grosA, grosB, masque, rive, km, kr, dm: km.createImageData(L, H), dr: kr.createImageData(L, H) };
  }
  // Moyenne de chaque point avec ses voisins, en ligne puis en colonne.
  function adoucir(a, temp, L, H, r) {
    const n = 2 * r + 1;
    for (let y = 0; y < H; y++) { let s = 0; const d = y * L; for (let x = -r; x < L; x++) { if (x + r < L) s += a[d + x + r]; if (x - r - 1 >= 0) s -= a[d + x - r - 1]; if (x >= 0) temp[d + x] = s / n; } }
    for (let x = 0; x < L; x++) { let s = 0; for (let y = -r; y < H; y++) { if (y + r < H) s += temp[(y + r) * L + x]; if (y - r - 1 >= 0) s -= temp[(y - r - 1) * L + x]; if (y >= 0) a[y * L + x] = s / n; } }
  }

  function peindreCoulee(kl, t) {
    const fronts = [], jeunes = [], { lave, voisins, murs, fondus } = combat, C = zone.colonnes, e = echelle, N = preparerGrille(), { L, H, plein } = N;
    plein.fill(0);
    // Remplit un rectangle (en cases) ; « garder » choisit, point par point, ce qui est vraiment inondé
    const rect = (x, y, l, h, garder = null) => {
      const x0 = Math.round((x + BORD) * FINESSE), x1 = Math.round((x + l + BORD) * FINESSE), y0 = Math.round((y + BORD) * FINESSE), y1 = Math.round((y + h + BORD) * FINESSE);
      for (let j = y0; j < y1; j++) for (let i = x0; i < x1; i++) if (!garder || garder((i + 0.5) / FINESSE - BORD, (j + 0.5) / FINESSE - BORD)) plein[j * L + i] = 1;
    };
    lave.forEach((f, i) => {
      if (!f) return;
      const [c, l] = Fonderie.lieu(zone, i), { de, p } = f;
      if (f.age < 12) jeunes.push([c + 0.5, l + 0.5, p * (1 - f.age / 12)]);
      if (de < 0) { if (p >= 1) rect(c + 0.1, l + 0.1, 0.8, 0.8); else rect(c + 0.1, l + 0.1, 0.8, 0.8, (x, y) => Math.hypot(x - c - 0.5, y - l - 0.5) < 0.57 * p); }
      else {
        const [vc, vl] = Fonderie.lieu(zone, de), dc = c - vc, dl = l - vl, s = p - 0.1;       // la case se remplit depuis son entrée
        // Le front avance en langue : le milieu du couloir d'abord, les côtés ensuite
        const retard = (f.debit < 1 ? 3.4 : 2) * Math.min(1, (1 - p) * 3);
        const langue = p >= 1 ? null : (x, y) => {
          const avance = dc ? (dc > 0 ? x - c : c + 1 - x) : dl > 0 ? y - l : l + 1 - y, travers = dc ? y - l - 0.5 : x - c - 0.5;
          return avance < s + 0.05 - retard * travers * travers + 0.05 * Math.sin(travers * 17 + i * 2.1 + t / 900) * Math.min(1, p * 4);
        };
        rect(dc < 0 ? c + 0.1 : dc > 0 ? c - 0.1 : c + 0.1, dl > 0 ? l - 0.1 : l + 0.1, dc ? 1 : 0.8, dl ? 1 : 0.8, langue);
        if (p < 1) fronts.push({ x: dc ? (dc > 0 ? c + s : c + 1 - s) : c + 0.5, y: dl ? (dl > 0 ? l + s : l + 1 - s) : l + 0.5, vertical: !!dc, graine: i * 7 });
      }
      if (p >= 1) for (const [v, k] of voisins[i]) {                      // deux coulées qui se rejoignent
        if (v < i || murs[k] || !(lave[v]?.p >= 1)) continue;
        if (v === i + 1) rect(c + 0.9, l + 0.1, 0.2, 0.8); else rect(c + 0.1, l + 0.9, 0.8, 0.2);
      }
      // Coin commun à 4 cases inondées, dont un mur au moins a fondu : le poteau disparaît aussi
      if (p >= 1 && c + 1 < C && l + 1 < zone.lignes && [i + 1, i + C, i + C + 1].every(v => lave[v]?.p >= 1)) {
        const autour = [2 * i, 2 * i + 1, 2 * (i + C), 2 * (i + 1) + 1];
        if (autour.every(k => !murs[k]) && autour.some(k => fondus[k])) rect(c + 0.9, l + 0.9, 0.2, 0.2);
      }
    });
    adoucir(plein, N.temp, L, H, 2); adoucir(plein, N.temp, L, H, 2);
    const vague = 0.5 + 0.5 * Math.sin(t / 1700), dm = N.dm.data, dr = N.dr.data;
    for (let i = 0; i < plein.length; i++) {
      const o = 4 * i;
      if (plein[i] < 0.02) { dm[o + 3] = dr[o + 3] = 0; continue; }
      const q = plein[i] + (N.grosA[i] * (1.1 - 0.4 * vague) + N.grosB[i] * 0.7 * vague) * 0.75;
      dm[o + 3] = plein[i] > 0.97 ? 255 : Math.max(0, Math.min(255, (q - 0.4) * 1100));
      // La rive refroidit : croûte sombre au bord, qui donne de l'épaisseur
      dr[o] = 38; dr[o + 1] = 9; dr[o + 2] = 5; dr[o + 3] = plein[i] > 0.97 ? 0 : dm[o + 3] * 0.8 * Math.max(0, Math.min(1, (0.78 - q) * 3.2));
    }
    N.km.putImageData(N.dm, 0, 0); N.kr.putImageData(N.dr, 0, 0);
    const gx = ox - BORD * e, gy = oy - BORD * e, gl = L / FINESSE * e, gh = H / FINESSE * e;
    const M = motifs(), z = e * 4.5 / M.taille;                           // une image couvre 4,5 cases
    const remplir = (motif, dx, dy, zoom) => { motif.setTransform(new DOMMatrix([zoom, 0, 0, zoom, ox + dx * e, oy + dy * e])); kl.fillStyle = motif; kl.fillRect(gx, gy, gl, gh); };
    remplir(M.croute, t / 26000 + 0.12 * Math.sin(t / 3100), t / 41000, z);
    kl.save(); kl.globalCompositeOperation = "lighter";
    kl.globalAlpha = 0.5 + 0.15 * Math.sin(t / 900); remplir(M.coulee, t / 9000, t / 14000, z * 1.3);
    const chaud = lueur("255,120,20");                                    // la lave fraîche est plus claire que la croûte ancienne
    for (const [x, y, q] of jeunes) { kl.globalAlpha = 0.6 * q; kl.drawImage(chaud, ox + (x - 0.95) * e, oy + (y - 0.95) * e, 1.9 * e, 1.9 * e); }
    kl.globalAlpha = 1; kl.globalCompositeOperation = "destination-in"; kl.drawImage(N.masque, gx, gy, gl, gh);   // on ne garde que la forme
    kl.globalCompositeOperation = "source-over"; kl.drawImage(N.rive, gx, gy, gl, gh);
    kl.restore();
    for (let n = 0; n < lave.length; n += 3) {                            // grosses bulles qui gonflent et éclatent
      const u = t / 2600 + melange(n) * 9, s = u % 1, i = (n + Math.floor(u) * 7) % lave.length;
      if (!(lave[i]?.p >= 1) || s > 0.5) continue;
      const [c, l] = Fonderie.lieu(zone, i), x = ox + (c + 0.3 + 0.4 * melange(i + Math.floor(u))) * e, y = oy + (l + 0.3 + 0.4 * melange(i * 3 + Math.floor(u))) * e, q = s * 2;
      if (q < 0.75) {
        const r = e * 0.1 * q / 0.75;
        kl.fillStyle = "#ff8a1c"; kl.beginPath(); kl.arc(x, y, r, 0, 2 * Math.PI); kl.fill();
        kl.strokeStyle = "#5a1206"; kl.lineWidth = 1.2; kl.stroke();
        kl.fillStyle = "rgba(255,245,190,0.9)"; kl.beginPath(); kl.arc(x - r * 0.3, y - r * 0.35, r * 0.28, 0, 2 * Math.PI); kl.fill();
      } else { kl.strokeStyle = `rgba(255,225,120,${(1 - q) * 4})`; kl.lineWidth = 2; kl.beginPath(); kl.arc(x, y, e * (0.1 + 0.25 * (q - 0.75)), 0, 2 * Math.PI); kl.stroke(); }
    }
    for (const f of fronts) {                                             // le front éclaire le sol et crache des étincelles
      const x = ox + f.x * e, y = oy + f.y * e, a = e * (f.vertical ? 0.42 : 0.62), b = e * (f.vertical ? 0.62 : 0.42);
      kl.globalAlpha = 0.5; kl.drawImage(lueur("255,120,20"), x - a, y - b, 2 * a, 2 * b);
      kl.globalAlpha = 0.75; kl.drawImage(lueur("255,215,110"), x - a * 0.5, y - b * 0.5, a, b);
      kl.fillStyle = "#fff0a0";
      for (let i = 0; i < 3; i++) {
        const u = t / 700 + i / 3, s = u % 1, d = (melange(Math.floor(u) * 3 + i + f.graine) - 0.5) * 0.7 * e;
        kl.globalAlpha = 1 - s; kl.beginPath(); kl.arc(x + (f.vertical ? 0 : d), y + (f.vertical ? d : 0) - s * e * 0.35, e * 0.016, 0, 2 * Math.PI); kl.fill();
      }
    }
    kl.globalAlpha = 1;
  }
  // Murs du plan au contact de la lave : ils rougissent, puis blanchissent juste avant de fondre.
  function dessinerMursChauds(t) {
    const e = echelle;
    combat.chaleur.forEach((s, k) => {
      if (combat.murs[k] !== 1 || s < 1) return;
      const m = Fonderie.rectangle(zone, k), q = s / Fonderie.REGLAGES.lave.fonte, tremble = q > 0.8 ? Math.sin(t / 30 + k) * e * 0.012 : 0;
      const x = ox + (m.x + m.l / 2) * e + tremble, y = oy + (m.y + m.h / 2) * e;
      const tache = (rvb, long, large, alpha) => { const a = (m.vertical ? large : long) * e, b = (m.vertical ? long : large) * e; ctx.globalAlpha = alpha; ctx.drawImage(lueur(rvb), x - a, y - b, 2 * a, 2 * b); };
      // Des lueurs plutôt qu'un rectangle : on voit encore les briques, le milieu chauffe d'abord
      tache("235,45,10", 0.6, 0.2, 0.9 * q);
      tache("255,125,25", 0.62 * q, 0.16, 0.95 * q);
      if (q > 0.5) tache("255,230,130", 0.6 * q, 0.1, (q - 0.5) * 1.9);
    });
    ctx.globalAlpha = 1;
  }

  // Un mur du bras : plaque d'acier à chevrons, chauffée au rouge (chaud = 1) puis qui refroidit (0). (x, y) = son centre, en pixels.
  function dessinerMurPose(x, y, vertical, chaud, taille = 1) {
    const long = echelle * 1.2 * taille, large = echelle * 0.2 * taille;
    ctx.save(); ctx.translate(x, y); if (vertical) ctx.rotate(Math.PI / 2);
    if (chaud > 0) { ctx.globalAlpha = 0.7 * chaud; ctx.drawImage(lueur("255,90,15"), -long * 0.72, -large * 2.2, long * 1.44, large * 4.4); ctx.globalAlpha = 1; }
    ctx.fillStyle = "#2a2d31"; ctx.fillRect(-long / 2, -large / 2, long, large);
    ctx.save(); ctx.beginPath(); ctx.rect(-long / 2, -large * 0.36, long, large * 0.72); ctx.clip();
    ctx.fillStyle = "#ff8a1c";
    for (let i = -4; i < 5; i++) {
      const u = i * long / 8;
      ctx.beginPath(); ctx.moveTo(u, large / 2); ctx.lineTo(u + long / 16, large / 2); ctx.lineTo(u + long / 16 + large * 0.6, -large / 2); ctx.lineTo(u + large * 0.6, -large / 2); ctx.fill();
    }
    ctx.fillStyle = "rgba(255,255,255,0.25)"; ctx.fillRect(-long / 2, -large * 0.36, long, large * 0.16);
    ctx.restore();
    if (chaud > 0) {                                                      // métal brûlant par-dessus les chevrons
      ctx.globalAlpha = Math.min(1, chaud * 1.8); ctx.fillStyle = metalChaud(0.25 + 0.5 * chaud); ctx.fillRect(-long / 2, -large / 2, long, large);
      ctx.fillStyle = metalChaud(0.45 + 0.54 * chaud); ctx.fillRect(-long * 0.47, -large * 0.22, long * 0.94, large * 0.44);
    }
    ctx.restore();
  }

  function dessinerMursPoses() {
    for (const m of combat.poses) {
      const x = ox + (m.x + m.l / 2) * echelle, y = oy + (m.y + m.h / 2) * echelle, age = combat.depuis - m.instant;
      dessinerMurPose(x, y, m.vertical, Math.max(0, 1 - age / 6, combat.chaleur[m.passage] / Fonderie.REGLAGES.lave.fonte));
    }
  }
  function dessinerBras(t) {
    const px = x => ox + x * echelle, py = y => oy + y * echelle, { phase, p, cible, porte, x, y } = combat.bras, S = combat.socle, K = combat.chaudron, e = echelle;
    if (cible) {                                      // l'endroit visé clignote : on peut réagir
      ctx.globalAlpha = 0.4 + 0.3 * Math.sin(t / 70); ctx.fillStyle = "#ff3b1c";
      ctx.fillRect(px(cible.x), py(cible.y), cible.l * e, cible.h * e); ctx.globalAlpha = 1;
    }
    // Chaudron de métal fondu, posé sur le mur à côté de la sortie
    const kx = px(K.x), ky = py(K.y), rk = e * 0.27;
    ctx.globalAlpha = 0.5 + 0.15 * Math.sin(t / 300); ctx.drawImage(lueur("255,110,20"), kx - rk * 2, ky - rk * 2, rk * 4, rk * 4); ctx.globalAlpha = 1;
    ctx.fillStyle = "#17191c"; ctx.beginPath(); ctx.arc(kx, ky, rk, 0, 2 * Math.PI); ctx.fill();
    ctx.strokeStyle = "#59616a"; ctx.lineWidth = e * 0.035; ctx.stroke();
    const bain = ctx.createRadialGradient(kx, ky, rk * 0.1, kx, ky, rk * 0.75);
    bain.addColorStop(0, "#fff3b0"); bain.addColorStop(0.5, "#ffa62b"); bain.addColorStop(1, "#d93a08");
    ctx.fillStyle = bain; ctx.beginPath(); ctx.arc(kx, ky, rk * 0.75, 0, 2 * Math.PI); ctx.fill();
    if (phase === "trempe") for (let i = 0; i < 8; i++) {                 // éclaboussures quand il trempe un mur
      const s = (p * 2 + i / 8) % 1, a = i * 0.785; ctx.globalAlpha = 1 - s; ctx.fillStyle = "#ffd35c";
      ctx.beginPath(); ctx.arc(kx + Math.cos(a) * rk * (0.5 + 1.2 * s), ky + Math.sin(a) * rk * (0.5 + 1.2 * s) - Math.sin(Math.PI * s) * e * 0.2, e * 0.022, 0, 2 * Math.PI); ctx.fill();
    }
    ctx.globalAlpha = 1;
    // Le bras : deux tubes, toujours pliés du côté où il reste de la place sur le plateau
    const dx = x - S.x, dy = y - S.y, d = Math.hypot(dx, dy) || 1, pli = Math.max(0.8, 1.7 - d * 0.15);
    const mxC = (S.x + x) / 2, myC = (S.y + y) / 2, versCentre = -dy * (zone.colonnes / 2 - mxC) + dx * (zone.lignes / 2 - myC);
    combat.coude = (combat.coude ?? 1) + ((d < 1.5 ? Math.sign(combat.coude ?? 1) : Math.sign(versCentre) || 1) - (combat.coude ?? 1)) * 0.06;   // il change de côté en douceur
    const sx = px(S.x), sy = py(S.y), mx = px(x), my = py(y), cx = px(mxC - dy / d * pli * combat.coude), cy = py(myC + dx / d * pli * combat.coude);
    const haut = phase === "pose" ? 1 - p : phase === "trempe" ? 0.4 : 1, vertical = cible ? cible.vertical : false;
    const ligne = (ex, ey, largeur, couleur) => { ctx.strokeStyle = couleur; ctx.lineWidth = largeur * e; ctx.beginPath(); ctx.moveTo(sx + ex, sy + ey); ctx.lineTo(cx + ex, cy + ey); ctx.lineTo(mx + ex, my + ey); ctx.stroke(); };
    ctx.save(); ctx.lineCap = ctx.lineJoin = "round";
    ligne(e * 0.12 * haut, e * 0.17 * haut, 0.19, "rgba(0,0,0,0.3)");
    if (porte) dessinerMurPose(mx, my, vertical, 1, 1 + 0.12 * haut);
    ligne(0, 0, 0.2, "#23272c"); ligne(0, 0, 0.15, "#f0a11e"); ligne(-e * 0.02, -e * 0.03, 0.04, "#ffd98a");
    ctx.lineCap = "butt";                             // vérins chromés
    for (const [ax, ay, bx, by] of [[sx, sy, cx, cy], [cx, cy, mx, my]]) {
      ctx.strokeStyle = "#d9e0e6"; ctx.lineWidth = e * 0.045; ctx.beginPath(); ctx.moveTo(ax + (bx - ax) * 0.3, ay + (by - ay) * 0.3); ctx.lineTo(ax + (bx - ax) * 0.72, ay + (by - ay) * 0.72); ctx.stroke();
    }
    ctx.translate(mx, my); if (!vertical) ctx.rotate(Math.PI / 2);        // pince
    ctx.strokeStyle = "#23272c"; ctx.lineWidth = e * 0.07; ctx.lineCap = "round";
    const ouvre = porte ? 0.13 : 0.2;
    for (const s of [-1, 1]) { ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(s * e * ouvre, -e * 0.1); ctx.lineTo(s * e * ouvre, e * 0.12); ctx.stroke(); }
    ctx.restore();
    for (const [ax, ay, ra] of [[cx, cy, 0.13], [mx, my, 0.1]]) {
      ctx.fillStyle = "#23272c"; ctx.beginPath(); ctx.arc(ax, ay, ra * e, 0, 2 * Math.PI); ctx.fill();
      ctx.fillStyle = "#aeb7c0"; ctx.beginPath(); ctx.arc(ax, ay, ra * e * 0.55, 0, 2 * Math.PI); ctx.fill();
    }
    // Socle dans le mur, avec un voyant : rouge quand il vise
    ctx.fillStyle = "#23272c"; ctx.beginPath(); ctx.arc(sx, sy, e * 0.19, 0, 2 * Math.PI); ctx.fill();
    ctx.fillStyle = "#f0a11e"; ctx.beginPath(); ctx.arc(sx, sy, e * 0.14, 0, 2 * Math.PI); ctx.fill();
    ctx.fillStyle = cible ? (Math.floor(t / 150) % 2 ? "#ff3b1c" : "#7a1206") : "#4be36a"; ctx.beginPath(); ctx.arc(sx, sy, e * 0.06, 0, 2 * Math.PI); ctx.fill();
  }

  // ---------- Monde des cubes : tout est dessiné en gros pixels (40 par case) ----------
  // Une petite image de l × h pixels ; couleur(x, y) donne la couleur de chacun.
  function pixels(l, h, couleur) {
    const c = document.createElement("canvas"); c.width = l; c.height = h;
    const k = c.getContext("2d");
    for (let y = 0; y < h; y++) for (let x = 0; x < l; x++) { const q = couleur(x, y); if (q) { k.fillStyle = q; k.fillRect(x, y, 1, 1); } }
    return c;
  }
  let lesTuiles = null;
  function tuiles() {
    if (lesTuiles) return lesTuiles;
    const parmi = (liste, graine) => liste[Math.floor(melange(graine) * liste.length)], quatre = f => [0, 1, 2, 3].map(f);
    const CHEMIN = ["#a5854f", "#9a7a45", "#b08f58", "#8f703d", "#a07f49"], HERBE = ["#5fa53a", "#6db544", "#549432", "#79c24e", "#64ab3e"], TERRE = ["#79553a", "#8a6244", "#694830", "#5d3f2a"];
    const chemin = quatre(n => pixels(16, 16, (x, y) => x === 0 || y === 0 ? parmi(["#bb9a62", "#b2915a"], x + y * 16 + n * 301) : x === 15 || y === 15 ? "#7c6034" : parmi(CHEMIN, x * 1.7 + y * 23.1 + n * 91)));
    const herbe = quatre(n => pixels(8, 8, (x, y) => x === 0 || y === 0 ? parmi(["#86cf5a", "#7dc552"], x + y * 9 + n * 77) : x === 7 || y === 7 ? parmi(["#4a852b", "#437a27"], x + y * 5 + n * 31) : parmi(HERBE, x * 3.3 + y * 17.9 + n * 53)));
    const terre = quatre(n => pixels(8, 3, (x, y) => y === 0 && melange(x * 5 + n * 11) < 0.55 ? "#549432" : y === 2 ? "#4d3322" : parmi(TERRE, x * 7 + y * 3.1 + n * 19)));   // des brins d'herbe dépassent
    const planches = pixels(16, 16, (x, y) => x === 0 || y === 0 || x === 15 || y === 15 ? "#2e1a0c" : y % 4 === 3 ? "#4a2a14" : (x + (y >> 2) * 5) % 16 === 0 ? "#532f17" : parmi(["#7d4a26", "#74431f", "#87522c"], (x >> 1) + y * 13));
    const trou = pixels(24, 24, (x, y) => {                    // trou carré : cadre rose, parois de terre de plus en plus sombres
      const d = Math.min(x, y, 23 - x, 23 - y);
      if (d < 2) return parmi(d ? ["#e0489c", "#f05cb0"] : ["#ff8fcb", "#ff78c0"], x * 3 + y * 7);
      return d < 4 ? parmi(["#5d3f2a", "#533725"], x + y * 5) : d < 6 ? parmi(["#38261a", "#302015"], x + y * 5) : d < 8 ? "#170f0a" : "#050304";
    });
    // Eau et lave : 8 images chacune ; des vagues qui bouclent
    const huit = f => Array.from({ length: 8 }, (_, i) => f(i / 8 * 2 * Math.PI));
    const eau = huit(a => pixels(24, 24, (x, y) => {
      const d = Math.min(x, y, 23 - x, 23 - y);
      if (d === 0) return "#6d5330"; if (d === 1) return "#24479e";
      const v = Math.sin(y * 0.9 + Math.sin(x * 0.5 + a) * 1.6 + a) + 0.7 * Math.sin(x * 0.6 - y * 0.35 - a) + (melange(x * 3 + y * 41) - 0.5) * 0.7;
      return v > 1.35 ? "#b5d3ff" : v > 0.75 ? "#6f9ff5" : v > -0.3 ? "#3f76e4" : "#315fc4";
    }));
    const lave = huit(a => pixels(16, 16, (x, y) => {
      const d = Math.min(x, y, 15 - x, 15 - y);
      if (d === 0) return "#4a2412"; if (d === 1) return "#a8330a";
      const v = Math.sin(x * 0.8 + a) + Math.sin(y * 0.75 - a + Math.sin(x * 0.5) * 1.2) + (melange(x * 13 + y * 7) - 0.5) * 0.9;
      return v > 1.15 ? "#ffe36b" : v > 0.45 ? "#ffa627" : v > -0.6 ? "#f0700f" : "#cf4a08";
    }));
    return lesTuiles = { chemin, herbe, terre, planches, trou, eau, lave };
  }
  function peindreChemin(k, z, ox, oy, e) {                    // des blocs de 0,4 case, alignés sur les murs
    const T = 0.4 * e, images = tuiles().chemin;
    k.save(); k.beginPath(); k.rect(ox, oy, z.colonnes * e, z.lignes * e); k.clip(); k.imageSmoothingEnabled = false;
    for (let i = 0; i * 0.4 < z.colonnes + 0.4; i++) for (let j = 0; j * 0.4 < z.lignes + 0.4; j++)
      k.drawImage(images[Math.floor(melange(i * 5.3 + j * 11.7) * 4)], ox + (i * 0.4 - 0.1) * e, oy + (j * 0.4 - 0.1) * e, T + 0.5, T + 0.5);
    k.restore();
  }
  function liquide(k, x, y, cote, quoi, image) {
    k.imageSmoothingEnabled = false; k.drawImage(tuiles()[quoi][image % 8], x - cote / 2, y - cote / 2, cote, cote); k.imageSmoothingEnabled = true;
  }
  function trouCarre(k, x, y, e) { k.imageSmoothingEnabled = false; k.drawImage(tuiles().trou, x - 0.3 * e, y - 0.3 * e, 0.6 * e, 0.6 * e); k.imageSmoothingEnabled = true; }

  // Un zombie vu d'en haut, fait de rectangles : il avance vers +x, les bras tendus devant lui.
  function dessinerZombie(k, x, y, e, angle, t) {
    const pas = Math.sin(t / 230), u = e * 0.025, r = (couleur, x0, y0, l, h) => { k.fillStyle = couleur; k.fillRect(x0 * u, y0 * u, l * u, h * u); };
    k.save(); k.translate(x, y);
    k.fillStyle = "rgba(20,12,4,0.35)"; k.fillRect(-6 * u, -5 * u, 15 * u, 14 * u);
    k.rotate(angle + 0.07 * Math.sin(t / 460));                // il tangue
    r("#3b3a7c", -3 + 4 * pas, -5, 5, 4); r("#34336e", -3 - 4 * pas, 1, 5, 4);                       // jambes
    r("#1d8f8f", -4, -8, 7, 16); r("#26a5a5", -4, -8, 7, 2); r("#177676", -4, 6, 7, 2); r("#177676", -4, -8, 1, 16);   // tee-shirt
    for (const [s, d] of [[-8, pas], [4.5, -pas]]) {             // bras
      r("#26a5a5", 1 + d, s, 4, 3.5); r("#5c9a48", 5 + d, s, 7, 3.5); r("#4a7f39", 5 + d, s + 2.5, 7, 1); r("#6fb258", 10.5 + d, s, 1.5, 2.5);
    }
    r("#4a7f39", -4, -4.5, 9, 9); r("#5c9a48", -4, -4.5, 8, 8); r("#6fb258", -3, -3.5, 3, 2); r("#528c40", 0, 1, 2, 2);   // tête
    r("#121a12", 3.5, -3.2, 1.8, 2.2); r("#121a12", 3.5, 1, 1.8, 2.2); r("#e03020", 4.4, -2.6, 0.9, 1); r("#e03020", 4.4, 1.6, 0.9, 1);   // yeux
    k.restore();
  }

  // ---------- Circuit : piste, boîtes surprises, stands, karts, Croque-Pneus ----------
  let lesBoites = null;
  function boites() {                                          // boîtes jaunes (trois nuances), avec un ruban et un « ? »
    return lesBoites ??= [["#ffc81e", "#ffe88a", "#b87400"], ["#ffd02e", "#ffec9a", "#b87400"], ["#fbbf14", "#ffe27a", "#b87400"]].map(([face, clair, sombre]) => {
      const c = document.createElement("canvas"); c.width = c.height = 64;
      const k = c.getContext("2d");
      k.fillStyle = sombre; k.fillRect(0, 0, 64, 64); k.fillStyle = clair; k.fillRect(0, 0, 60, 60); k.fillStyle = face; k.fillRect(5, 5, 55, 55);
      k.fillStyle = "rgba(255,255,255,0.35)"; k.fillRect(26, 5, 13, 55); k.fillRect(5, 26, 55, 13);       // ruban
      k.font = "900 50px sans-serif"; k.textAlign = "center"; k.textBaseline = "middle";
      k.lineWidth = 9; k.lineJoin = "round"; k.strokeStyle = sombre; k.strokeText("?", 33, 35); k.fillStyle = "#fff"; k.fillText("?", 33, 35);
      return c;
    });
  }
  function peindrePiste(k, z, ox, oy, e) {
    const L = z.colonnes * e, H = z.lignes * e;
    for (let i = 0; i < z.colonnes * z.lignes * 45; i++) {      // grain du bitume
      k.fillStyle = i % 2 ? "rgba(255,255,255,0.07)" : "rgba(0,0,0,0.13)";
      k.fillRect(ox + melange(i) * L, oy + melange(i + 0.5) * H, 1.6, 1.6);
    }
    k.lineCap = "round";
    for (let i = 0; i < z.colonnes * z.lignes / 5; i++) {       // traces de pneus
      const x = ox + melange(i + 700) * L, y = oy + melange(i + 800) * H, a = melange(i + 900) * 6.3, l = e * 0.6;
      k.strokeStyle = "rgba(15,15,20,0.2)"; k.lineWidth = e * 0.04;
      for (const s of [-0.07, 0.07]) { const dx = -Math.sin(a) * s * e, dy = Math.cos(a) * s * e; k.beginPath(); k.moveTo(x + dx, y + dy); k.quadraticCurveTo(x + dx + Math.cos(a) * l, y + dy + Math.sin(a) * l, x + dx + Math.cos(a + 0.5) * l * 1.6, y + dy + Math.sin(a + 0.5) * l * 1.6); k.stroke(); }
    }
    k.lineCap = "butt";
    const B = 0.055 * e, d = 0.1 * e, n = 8;                    // vibreurs rouges et blancs le long des murs
    const vibreur = (x, y, dx, dy) => { for (let i = 0; i < n; i++) { k.fillStyle = i % 2 ? "#f2f2f2" : "#d8322c"; k.fillRect(x + dx * i * e / n, y + dy * i * e / n, dx ? e / n + 0.5 : B, dy ? e / n + 0.5 : B); } };
    for (let c = 0; c < z.colonnes; c++) for (let l = 0; l < z.lignes; l++) {
      const x = ox + c * e, y = oy + l * e, v = voisines(z, c, l).map(String), a = (i, j) => v.includes(`${c + i},${l + j}`);
      if (!a(0, -1)) vibreur(x, y + d, 1, 0); if (!a(0, 1)) vibreur(x, y + e - d - B, 1, 0);
      if (!a(-1, 0)) vibreur(x + d, y, 0, 1); if (!a(1, 0)) vibreur(x + e - d - B, y, 0, 1);
      k.fillStyle = "rgba(255,255,255,0.5)";                    // ligne pointillée au milieu
      for (const [i, j] of [[1, 0], [0, 1]]) if (a(i, j)) for (const s of [0.18, 0.58]) k.fillRect(x + e * (0.5 + i * s) - (j ? 0.018 * e : 0), y + e * (0.5 + j * s) - (i ? 0.018 * e : 0), i ? e * 0.24 : e * 0.036, j ? e * 0.24 : e * 0.036);
    }
  }
  function peindreArrivee(k, z, ox, oy, e) {                    // le damier d'abord, la fente ensuite, en travers de la piste
    const { sx, sy } = fente(z);
    k.save(); k.translate(ox + z.arrivee.x * e, oy + z.arrivee.y * e); k.rotate(Math.atan2(sy, sx));
    k.fillStyle = "#565a63"; k.fillRect(-0.5 * e, -0.4 * e, 0.9 * e, 0.8 * e);
    for (let i = 0; i < 4; i++) for (let j = 0; j < 10; j++) { k.fillStyle = (i + j) % 2 ? "#111" : "#fff"; k.fillRect((-0.46 + i * 0.08) * e, (-0.4 + j * 0.08) * e, 0.08 * e + 0.5, 0.08 * e + 0.5); }
    arrondi(k, -0.06 * e, -0.37 * e, 0.42 * e, 0.74 * e, 0.12 * e); k.fillStyle = "#ffd23f"; k.fill();
    const f = k.createLinearGradient(-0.02 * e, 0, 0.32 * e, 0); f.addColorStop(0, "#000"); f.addColorStop(1, "#26262e");
    arrondi(k, -0.025 * e, -0.335 * e, 0.35 * e, 0.67 * e, 0.1 * e); k.fillStyle = f; k.fill();
    k.restore();
  }
  function stand(k, x, y, e) {                                  // stand de réparation : dalle, auvent rose, clé, pneus
    k.save(); k.translate(x, y);
    k.fillStyle = "rgba(0,0,0,0.35)"; k.fillRect(-0.31 * e, -0.29 * e, 0.66 * e, 0.66 * e);
    k.fillStyle = "#ff5fb4"; k.fillRect(-0.33 * e, -0.33 * e, 0.66 * e, 0.66 * e);
    k.fillStyle = "#23252b"; k.fillRect(-0.28 * e, -0.28 * e, 0.56 * e, 0.56 * e);
    for (let i = 0; i < 8; i++) { k.fillStyle = i % 2 ? "#fff" : "#ff5fb4"; k.fillRect((-0.33 + i * 0.0825) * e, -0.33 * e, 0.0825 * e + 0.5, 0.17 * e); }
    k.save(); k.translate(0, 0.07 * e); k.rotate(-Math.PI / 4);   // clé plate
    k.strokeStyle = "#d5dbe2"; k.lineWidth = 0.075 * e; k.beginPath(); k.moveTo(-0.1 * e, 0); k.lineTo(0.1 * e, 0); k.stroke();
    k.lineWidth = 0.05 * e; for (const s of [-1, 1]) { k.beginPath(); k.arc(s * 0.14 * e, 0, 0.055 * e, s > 0 ? 0.7 : Math.PI + 0.7, s > 0 ? 2 * Math.PI - 0.7 : 3 * Math.PI - 0.7); k.stroke(); }
    k.restore();
    for (const s of [-1, 1]) { k.fillStyle = "#0d0d10"; k.beginPath(); k.arc(s * 0.24 * e, 0.24 * e, 0.075 * e, 0, 2 * Math.PI); k.fill(); k.fillStyle = "#9aa3ad"; k.beginPath(); k.arc(s * 0.24 * e, 0.24 * e, 0.03 * e, 0, 2 * Math.PI); k.fill(); }
    k.restore();
  }

  // Karts vus d'en haut, l'avant vers +x : gros pneus, pare-chocs, pots d'échappement, et un pilote à grosse tête.
  const MODELES = [
    { corps: "#e8342c", sombre: "#96180f", habit: "#2f62d8", coiffe: "casquette", teinte: "#ff8a1c" },
    { corps: "#2fa84a", sombre: "#17642a", habit: "#7a3fd0", coiffe: "oreilles", teinte: "#8a5a34" },
    { corps: "#ff7dc0", sombre: "#b83c80", habit: "#ffffff", coiffe: "couronne", teinte: "#f6d860" },
    { corps: "#2c86ee", sombre: "#124a96", habit: "#ffd23f", coiffe: "casque", teinte: "#f2f2f2" },
  ];
  function dessinerKart(k, x, y, e, angle, modele, t) {
    const m = MODELES[modele % MODELES.length], u = e * 0.0112;
    const boite = (c, a, b, l, h, r) => { k.fillStyle = c; arrondi(k, a * u, b * u, l * u, h * u, r * u); k.fill(); };
    const rond = (c, a, b, r) => { k.fillStyle = c; k.beginPath(); k.arc(a * u, b * u, r * u, 0, 2 * Math.PI); k.fill(); };
    k.save(); k.translate(x, y);
    k.save(); k.translate(3 * u, 5 * u); k.rotate(angle); boite("rgba(0,0,0,0.35)", -22, -17, 44, 34, 8); k.restore();
    k.rotate(angle);
    if (t) for (let i = 0; i < 4; i++) { const p = (t / 380 + i / 4) % 1; k.globalAlpha = 0.45 * (1 - p); rond("#e6e6eb", -24 - 14 * p, i % 2 ? 6 : -6, 2 + 4 * p); k.globalAlpha = 1; }
    boite("#5a5f68", 8, -13, 3, 26, 1); boite("#5a5f68", -16, -14, 4, 28, 1);                         // essieux
    for (const c of [-1, 1]) {                                                                      // pneus : plus gros derrière
      boite("#15161a", -22, c * 14 - 5, 16, 10, 3.5); boite("#8f969f", -17, c * 14 - 2, 6, 4, 1.5);
      boite("#15161a", 4, c * 13 - 4, 12, 8, 3); boite("#8f969f", 8, c * 13 - 1.5, 4, 3, 1);
      boite("#c4cad2", -25, c * 6 - 2, 9, 4, 1.5); rond("#22242a", -24.5, c * 6, 1.3);              // pots d'échappement
    }
    boite(m.sombre, -18, -10, 34, 20, 6); boite(m.corps, -17, -9, 31, 18, 5);                       // châssis
    k.fillStyle = m.corps; k.beginPath(); k.moveTo(8 * u, -8 * u); k.quadraticCurveTo(25 * u, -7 * u, 25 * u, 0); k.quadraticCurveTo(25 * u, 7 * u, 8 * u, 8 * u); k.fill();
    k.strokeStyle = "#dfe3e8"; k.lineWidth = 2.4 * u; k.lineCap = "round"; k.beginPath(); k.arc(12 * u, 0, 14 * u, -0.75, 0.75); k.stroke(); k.lineCap = "butt";   // pare-chocs
    rond("#fff", 19, 0, 3.6); rond(m.sombre, 19, 0, 1.8);                                           // écusson sur le nez
    boite("#26282f", -16, -8, 23, 16, 5);                                                           // siège
    k.strokeStyle = "#111"; k.lineWidth = 2 * u; k.beginPath(); k.ellipse(8 * u, 0, 2.2 * u, 5 * u, 0, 0, 2 * Math.PI); k.stroke();   // volant
    k.lineCap = "round"; k.strokeStyle = m.habit; k.lineWidth = 4 * u;                               // épaules, bras, gants
    for (const c of [-1, 1]) { k.beginPath(); k.moveTo(-6 * u, c * 7 * u); k.lineTo(5 * u, c * 5.5 * u); k.stroke(); rond("#fff", 7, c * 4.8, 2.4); }
    k.lineCap = "butt"; boite(m.habit, -12, -9, 9, 18, 4);
    if (m.coiffe === "oreilles") for (const c of [-1, 1]) { rond(m.teinte, -6, c * 8, 3.6); rond("#f0b98a", -5.4, c * 8, 1.9); }
    rond("#f6c79a", -2, 0, 7.6); rond("#f0b080", 5.4, 0, 1.9);                                       // tête et nez
    if (m.coiffe === "casquette") {                                                                 // visière vers l'avant
      k.fillStyle = "#c85f08"; k.beginPath(); k.ellipse(3 * u, 0, 5 * u, 6.4 * u, 0, -Math.PI / 2, Math.PI / 2); k.fill();
      rond(m.teinte, -3, 0, 7.6); rond("#fff", -3, 0, 2);
    } else if (m.coiffe === "oreilles") rond(m.teinte, -3.4, 0, 7.2);
    else if (m.coiffe === "couronne") {
      rond(m.teinte, -3.6, 0, 7.8); boite(m.teinte, -14, -4, 9, 8, 4);                              // cheveux longs
      k.fillStyle = "#ffb400"; k.strokeStyle = "#a86c00"; k.lineWidth = 0.8 * u; k.beginPath();
      for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5, r = (i % 2 ? 2.8 : 5.2) * u; k.lineTo(-2 * u + Math.cos(a) * r, Math.sin(a) * r); }
      k.closePath(); k.fill(); k.stroke(); rond("#e8342c", -2, 0, 1.5);
    } else {
      rond(m.teinte, -2.6, 0, 8.2); boite("#e8342c", -10.4, -1.7, 12, 3.4, 1);
      k.fillStyle = "#14202e"; k.beginPath(); k.arc(-2.6 * u, 0, 8.2 * u, -0.8, 0.8); k.arc(-2.6 * u, 0, 4.8 * u, 0.8, -0.8, true); k.fill();
    }
    k.fillStyle = "rgba(255,255,255,0.4)"; k.beginPath(); k.arc(-5.5 * u, -3 * u, 1.5 * u, 0, 2 * Math.PI); k.fill();
    k.restore();
  }
  function dessinerKarts(t) {
    for (const f of karts) dessinerKart(ctx, ox + f.x * echelle, oy + f.y * echelle, echelle, angleToupie(f, t), f.modele, t + f.modele * 90);
    for (const f of karts) {                                    // éclat au moment du choc
      const s = (t - f.choc) / 350;
      if (s < 0 || s > 1) continue;
      const x = ox + f.cx * echelle, y = oy + f.cy * echelle, r = echelle * (0.12 + 0.22 * s);
      ctx.globalAlpha = 1 - s; etoile(x, y, r, 8); ctx.fillStyle = "#fff3a0"; ctx.fill(); ctx.strokeStyle = "#ff8a1c"; ctx.lineWidth = 3; ctx.stroke(); ctx.globalAlpha = 1;
    }
  }

  // Le Croque-Pneus, vu d'en haut, la gueule vers +x : une grosse boule de poils bleu nuit cerclée de pneus,
  // avec deux phares en guise d'yeux et une mâchoire en ferraille. Il dort en ronflant dans son repaire.
  function dessinerGlouton(k, x, y, e, angle, t, eveille) {
    const R = GLOUTON.rayon * e * (eveille ? 1 : 0.92 + 0.04 * Math.sin(t / 600)), ouvre = eveille ? 0.28 + 0.24 * Math.sin(t / 130) : 0.05;
    k.save(); k.translate(x, y);
    k.fillStyle = "rgba(0,0,0,0.4)"; k.beginPath(); k.arc(e * 0.04, e * 0.06, R * 1.08, 0, 2 * Math.PI); k.fill();
    k.rotate(angle);
    if (eveille) { k.fillStyle = "rgba(255,240,150,0.18)"; for (const s of [-1, 1]) { k.beginPath(); k.moveTo(R * 0.5, s * R * 0.5); k.lineTo(R * 2.6, s * R * 0.1); k.lineTo(R * 2.6, s * R * 1.3); k.fill(); } }   // phares
    for (const s of [-1, 1]) for (const a of [0.55, -0.6]) {     // quatre pattes-roues
      const p = eveille ? Math.sin(t / 110 + s + a * 3) * R * 0.12 : 0;
      k.fillStyle = "#131318"; arrondi(k, a * R - R * 0.24 + p, s * R * 0.98 - R * 0.16, R * 0.48, R * 0.32, R * 0.12); k.fill();
      k.fillStyle = "#6a6f7a"; k.fillRect(a * R - R * 0.08 + p, s * R * 0.98 - R * 0.06, R * 0.16, R * 0.12);
    }
    k.fillStyle = "#27306e"; k.beginPath();                      // fourrure hérissée
    for (let i = 0; i <= 44; i++) { const a = i / 44 * 2 * Math.PI, d = R * (i % 2 ? 0.9 : 1.07 + 0.03 * Math.sin(t / 160 + i)); k.lineTo(Math.cos(a) * d, Math.sin(a) * d); }
    k.fill();
    k.fillStyle = "#3b479c"; k.beginPath(); k.arc(-R * 0.08, 0, R * 0.8, 0, 2 * Math.PI); k.fill();
    for (const [cx, ra] of [[-0.42, 0.42], [-0.16, 0.3]]) {      // pneus empilés sur le dos
      k.strokeStyle = "#17181d"; k.lineWidth = R * 0.2; k.beginPath(); k.arc(cx * R, 0, ra * R, 0, 2 * Math.PI); k.stroke();
      k.strokeStyle = "#4a4d57"; k.lineWidth = R * 0.05; k.setLineDash([R * 0.08, R * 0.1]); k.beginPath(); k.arc(cx * R, 0, ra * R, 0, 2 * Math.PI); k.stroke(); k.setLineDash([]);
    }
    k.fillStyle = "#5a0f22"; k.beginPath(); k.moveTo(R * 0.3, 0); k.arc(R * 0.3, 0, R * 0.8, -ouvre - 0.45, ouvre + 0.45); k.fill();   // gueule
    for (const s of [-1, 1]) {                                   // mâchoires de ferraille et dents-boulons
      k.save(); k.translate(R * 0.3, 0); k.rotate(s * (ouvre + 0.45));
      k.fillStyle = "#8f98a5"; arrondi(k, 0, -R * 0.1, R * 0.84, R * 0.2, R * 0.08); k.fill();
      k.fillStyle = "#ffe08a"; for (let i = 0; i < 4; i++) { const u = R * (0.2 + i * 0.17); k.beginPath(); k.moveTo(u, -s * R * 0.08); k.lineTo(u + R * 0.13, -s * R * 0.08); k.lineTo(u + R * 0.065, -s * R * 0.25); k.fill(); }
      k.restore();
      k.fillStyle = "#c9ced6"; k.beginPath(); k.arc(R * 0.34, s * R * 0.62, R * 0.2, 0, 2 * Math.PI); k.fill();   // phares
      k.fillStyle = eveille ? "#fff2a0" : "#4d4f3a"; k.beginPath(); k.arc(R * 0.37, s * R * 0.62, R * 0.14, 0, 2 * Math.PI); k.fill();
      if (eveille) { k.fillStyle = "#c2182b"; k.beginPath(); k.arc(R * 0.42, s * R * 0.6, R * 0.06, 0, 2 * Math.PI); k.fill(); }
    }
    k.restore();
    if (!eveille) for (let i = 0; i < 3; i++) {                  // il ronfle
      const s = (t / 2400 + i / 3) % 1;
      k.globalAlpha = Math.sin(Math.PI * s); k.fillStyle = "#fff"; k.font = `700 ${Math.round(e * (0.12 + 0.1 * s))}px sans-serif`;
      k.fillText("z", x + e * (0.15 + 0.12 * Math.sin(s * 5)), y - e * (0.15 + 0.35 * s)); k.globalAlpha = 1;
    }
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

  // Une araignée vue de dessus (r : rayon du corps en pixels), tournée vers la droite avant rotation.
  function dessinerAraignee(x, y, r, angle, t, [corps, contour, yeux], marche = 1) {
    ctx.save(); ctx.translate(x, y);
    ctx.fillStyle = "rgba(0,0,0,0.3)"; ctx.beginPath(); ctx.ellipse(r * 0.15, r * 0.25, r * 1.2, r, angle, 0, 2 * Math.PI); ctx.fill();
    ctx.rotate(angle);
    ctx.strokeStyle = contour; ctx.lineCap = "round"; ctx.lineJoin = "round"; ctx.lineWidth = Math.max(1.5, r * 0.16);
    for (const cote of [-1, 1]) for (let i = 0; i < 4; i++) {       // huit pattes qui marchent en alternance
      const a = cote * (0.55 + i * 0.6 + 0.16 * marche * Math.sin(t / 70 + i * Math.PI + (cote > 0 ? 0 : Math.PI / 2)));
      ctx.beginPath(); ctx.moveTo(r * 0.25 * Math.cos(a), r * 0.25 * Math.sin(a));
      ctx.lineTo(r * 1.05 * Math.cos(a), r * 1.05 * Math.sin(a)); ctx.lineTo(r * 1.55 * Math.cos(a + cote * 0.22), r * 1.55 * Math.sin(a + cote * 0.22)); ctx.stroke();
    }
    ctx.fillStyle = corps; ctx.lineWidth = Math.max(1, r * 0.07);
    ctx.beginPath(); ctx.ellipse(-r * 0.45, 0, r * 0.72, r * 0.6, 0, 0, 2 * Math.PI); ctx.fill(); ctx.stroke();   // abdomen
    ctx.beginPath(); ctx.arc(r * 0.4, 0, r * 0.42, 0, 2 * Math.PI); ctx.fill(); ctx.stroke();                    // tête
    ctx.fillStyle = yeux;
    ctx.beginPath(); ctx.moveTo(-r * 0.75, -r * 0.2); ctx.lineTo(-r * 0.2, r * 0.2); ctx.lineTo(-r * 0.2, -r * 0.2); ctx.lineTo(-r * 0.75, r * 0.2); ctx.closePath(); ctx.fill();   // sablier
    for (const cote of [-1, 1]) { ctx.beginPath(); ctx.arc(r * 0.62, cote * r * 0.17, r * 0.1, 0, 2 * Math.PI); ctx.fill(); }
    ctx.restore();
  }

  // La grande araignée, tournée vers la droite avant rotation. colere : 0 (calme) → 1 (prête à mordre).
  // hauteur : 0 au sol → 1 en haut d'un mur (elle paraît plus grande et son ombre s'éloigne).
  function dessinerGeante(x, y, r, angle, t, colere, accroupie, hauteur = 0) {
    r *= 1 + 0.25 * hauteur;
    const L = (a, d) => [Math.cos(a) * d, Math.sin(a) * d];
    ctx.save(); ctx.translate(x, y);
    ctx.fillStyle = "rgba(0,0,0,0.4)"; ctx.beginPath(); ctx.ellipse(r * (0.18 + 0.4 * hauteur), r * (0.28 + 0.6 * hauteur), r * 1.35, r * 0.95, angle, 0, 2 * Math.PI); ctx.fill();
    ctx.rotate(angle);
    ctx.lineCap = "round"; ctx.lineJoin = "round";
    const rythme = accroupie ? 25 : 55;
    for (const cote of [-1, 1]) for (let i = 0; i < 4; i++) {       // pattes épaisses, coudées, griffe rouge au bout
      const marche = (accroupie ? 0.05 : 0.17) * Math.sin(t / rythme + i * Math.PI + (cote > 0 ? 0 : Math.PI / 2));
      const a = cote * (0.42 + i * 0.62 + marche), portee = accroupie ? 0.82 : 1;
      const [x0, y0] = L(a, r * 0.3), [x1, y1] = L(a - cote * 0.12, r * 1.2 * portee), [x2, y2] = L(a + cote * 0.2, r * 1.72 * portee), [x3, y3] = L(a + cote * 0.28, r * 1.9 * portee);
      ctx.strokeStyle = "#08060a"; ctx.lineWidth = r * 0.2; ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke();
      ctx.lineWidth = r * 0.12; ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
      ctx.strokeStyle = "#b3121a"; ctx.lineWidth = r * 0.07; ctx.beginPath(); ctx.moveTo(x2, y2); ctx.lineTo(x3, y3); ctx.stroke();
      ctx.fillStyle = "#3a1016"; ctx.beginPath(); ctx.arc(x1, y1, r * 0.11, 0, 2 * Math.PI); ctx.fill();
    }
    ctx.strokeStyle = "#08060a"; ctx.lineWidth = Math.max(1, r * 0.05);     // poils hérissés de l'abdomen
    for (let i = 0; i < 22; i++) {
      const a = (i / 22) * 2 * Math.PI, d = 1.16 + 0.07 * Math.sin(i * 5 + t / 90);
      ctx.beginPath(); ctx.moveTo(-r * 0.55 + Math.cos(a) * r * 0.75, Math.sin(a) * r * 0.62); ctx.lineTo(-r * 0.55 + Math.cos(a) * r * 0.8 * d, Math.sin(a) * r * 0.68 * d); ctx.stroke();
    }
    const peau = ctx.createRadialGradient(-r * 0.7, -r * 0.25, r * 0.05, -r * 0.55, 0, r * 0.85);
    peau.addColorStop(0, "#4d2030"); peau.addColorStop(0.5, "#1f0d16"); peau.addColorStop(1, "#070408");
    ctx.fillStyle = peau; ctx.beginPath(); ctx.ellipse(-r * 0.55, 0, r * 0.78, r * 0.66, 0, 0, 2 * Math.PI); ctx.fill();
    // Tête de mort rouge sur le dos
    ctx.fillStyle = "#d3202a";
    ctx.beginPath(); ctx.arc(-r * 0.68, 0, r * 0.27, 0, 2 * Math.PI); ctx.fill(); ctx.fillRect(-r * 0.5, -r * 0.15, r * 0.24, r * 0.3);
    ctx.fillStyle = "#12060b";
    for (const cote of [-1, 1]) { ctx.beginPath(); ctx.arc(-r * 0.62, cote * r * 0.12, r * 0.08, 0, 2 * Math.PI); ctx.fill(); }
    for (const dy of [-0.07, 0.03]) ctx.fillRect(-r * 0.38, r * dy, r * 0.12, r * 0.035);
    // Crochets : ils s'ouvrent et se ferment, de plus en plus vite quand elle est proche
    const ouvre = 0.2 + colere * (0.3 + 0.25 * Math.sin(t / 45));
    for (const cote of [-1, 1]) {
      ctx.save(); ctx.translate(r * 0.72, cote * r * 0.18); ctx.rotate(cote * ouvre);
      ctx.fillStyle = "#e9dcc0"; ctx.strokeStyle = "#2a0a0e"; ctx.lineWidth = Math.max(1, r * 0.04);
      ctx.beginPath(); ctx.moveTo(0, -cote * r * 0.09); ctx.quadraticCurveTo(r * 0.45, cote * r * 0.12, r * 0.52, -cote * r * 0.2); ctx.quadraticCurveTo(r * 0.3, cote * r * 0.28, 0, cote * r * 0.11); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.restore();
    }
    ctx.fillStyle = "#12080d"; ctx.beginPath(); ctx.arc(r * 0.42, 0, r * 0.46, 0, 2 * Math.PI); ctx.fill();   // tête
    // Huit yeux rouges qui luisent
    ctx.save(); ctx.shadowColor = "#ff1a1a"; ctx.shadowBlur = r * (0.2 + 0.2 * colere);
    ctx.fillStyle = colere > 0.7 ? "#ff5a1f" : "#ff2d2d";
    for (const cote of [-1, 1]) for (const [ex, ey, er] of [[0.68, 0.13, 0.1], [0.55, 0.28, 0.075], [0.42, 0.14, 0.055], [0.36, 0.32, 0.05]]) {
      ctx.beginPath(); ctx.arc(r * ex, cote * r * ey, r * er * (1 + 0.1 * colere), 0, 2 * Math.PI); ctx.fill();
    }
    ctx.restore();
    ctx.restore();
  }

  // Les bords de l'écran rougissent et battent quand elle se rapproche (danger : 0 → 1).
  function dessinerDanger(danger, t) {
    if (danger <= 0) return;
    const l = innerWidth, h = innerHeight, force = danger * (0.35 + 0.2 * Math.sin(t / 130));
    const voile = ctx.createRadialGradient(l / 2, h / 2, Math.min(l, h) * 0.45, l / 2, h / 2, Math.hypot(l, h) / 2);
    voile.addColorStop(0, "rgba(170,0,0,0)"); voile.addColorStop(1, `rgba(170,0,0,${force})`);
    ctx.fillStyle = voile; ctx.fillRect(0, 0, l, h);
  }

  // Nids : invisibles, puis fissures, puis trou piégé d'où sort une petite araignée.
  function dessinerNids(t) {
    if (reveilBoss === null) return;
    const tp = tempsPartie();
    for (const n of nids) {
      const x = ox + n.x * echelle, y = oy + n.y * echelle, r = RAYON_PIEGE * echelle, p = 1 - (reveilBoss + n.delai - tp) / PETITE.fissure;
      if (n.ouvert) {
        ctx.fillStyle = "#050505"; ctx.beginPath(); ctx.arc(x, y, r, 0, 2 * Math.PI); ctx.fill();
        ctx.strokeStyle = "#e5482f"; ctx.lineWidth = Math.max(1.5, r * 0.14); ctx.beginPath(); ctx.arc(x, y, r + ctx.lineWidth / 2, 0, 2 * Math.PI); ctx.stroke();
      } else if (p > 0) {
        ctx.fillStyle = `rgba(0,0,0,${0.35 * p})`; ctx.beginPath(); ctx.arc(x + Math.sin(t / 25) * r * 0.06, y, r * p, 0, 2 * Math.PI); ctx.fill();
        ctx.strokeStyle = `rgba(255,110,40,${0.5 + 0.5 * p})`; ctx.lineWidth = Math.max(1.5, r * 0.1); ctx.lineCap = "round";
        for (let i = 0; i < 7; i++) {
          const a = i * 0.9 + n.x, l = r * (0.5 + 0.8 * p);
          ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + Math.cos(a) * l * 0.5, y + Math.sin(a + 0.4) * l * 0.5); ctx.lineTo(x + Math.cos(a + 0.2) * l, y + Math.sin(a + 0.2) * l); ctx.stroke();
        }
      }
    }
  }

  function dessinerAraignees(t) {
    const tp = tempsPartie();
    for (const p of petites) dessinerAraignee(ox + p.x * echelle, oy + p.y * echelle, 0.12 * echelle * Math.min(1, 0.3 + (tp - p.nee) * 1.5), p.angle, t, ["#6b4226", "#120b07", "#ffb020"]);
    if (araignee.phase === "cachee") return;
    const sortie = araignee.phase === "sort" ? Math.min(1, (tp - araignee.depuis) / ARAIGNEE.sortie) : 1;
    const secousse = sortie < 1 ? Math.sin(t / 20) * echelle * 0.03 : 0;
    if (sortie < 1) {                    // lueur rouge : elle se voit même sur la plateforme noire
      const x = ox + araignee.x * echelle, y = oy + araignee.y * echelle, r = echelle * (0.4 + 0.7 * sortie);
      const lueur = ctx.createRadialGradient(x, y, 0, x, y, r);
      lueur.addColorStop(0, "rgba(255,40,30,0.8)"); lueur.addColorStop(1, "rgba(255,40,30,0)");
      ctx.fillStyle = lueur; ctx.beginPath(); ctx.arc(x, y, r, 0, 2 * Math.PI); ctx.fill();
    }
    const b = billes[0], distance = b ? Math.hypot(b.x - araignee.x, b.y - araignee.y) : 99;
    const danger = araignee.phase === "chasse" ? Math.max(0, Math.min(1, (4 - distance) / 3)) : 0;
    const bond = araignee.bond?.phase, tremble = bond === "prepare" ? Math.sin(t / 14) * echelle * 0.02 : 0;
    dessinerGeante(ox + araignee.x * echelle + secousse + tremble, oy + araignee.y * echelle, ARAIGNEE.rayon * echelle * sortie, araignee.angle, t,
      sortie < 1 || bond ? 1 : danger * 0.7, bond === "prepare", araignee.grimpe ? Math.sin(Math.PI * araignee.grimpe.p) : 0);
    dessinerDanger(danger, t);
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
      for (const p of trousAspirants()) {
        const rose = zone.roses.includes(p) || (zone !== principal && p === zone.arrivee);
        dessinerTourbillon(p, p === zone.arrivee || rose ? RAYON_TROU : RAYON_PIEGE, t,
          rose ? "rgba(255,170,220,0.75)" : p === zone.arrivee ? "rgba(255,235,150,0.8)" : "rgba(235,252,255,0.7)");
      }
    }
    for (const m of zone.mobiles) dessinerMobile(m, t);
    if (combat && zone === principal) { dessinerCoulee(t); dessinerMursChauds(t); dessinerMursPoses(); }
    if (T.cubes) {
      const image = Math.floor(t / 160);
      for (const p of zone.pieges) liquide(ctx, ox + p.x * echelle, oy + p.y * echelle, 0.4 * echelle, "lave", Math.floor(image / 2) + Math.round(p.x));
      if (zone === principal && zone.arrivee) liquide(ctx, ox + zone.arrivee.x * echelle, oy + zone.arrivee.y * echelle, 0.6 * echelle, "eau", image);
    }
    if (T.acide) dessinerAcide(t);
    for (const m of zone.electriques) dessinerElectrique(ctx, ox, oy, echelle, m, t, invincible() || billes.some(b => b.traverse));
    for (const f of zone.flammes) dessinerFlamme(ctx, ox, oy, echelle, f, etatFlamme(f, tempsPartie()), t);
    // Étoile du bonus, qui palpite
    if (zone.bonus && !bonusPris && zone.cle) {          // bille de couleur, dans un halo qui palpite
      const x = ox + zone.bonus.x * echelle, y = oy + zone.bonus.y * echelle, r = echelle * 0.17, { rvb, corps } = CLES[zone.cle];
      const halo = ctx.createRadialGradient(x, y, r * 0.8, x, y, r * (2 + 0.4 * pulse));
      halo.addColorStop(0, `rgba(${rvb},0.75)`); halo.addColorStop(1, `rgba(${rvb},0)`);
      ctx.fillStyle = halo; ctx.beginPath(); ctx.arc(x, y, r * 2.4, 0, 2 * Math.PI); ctx.fill();
      billeCouleur(ctx, x, y, r, corps);
    } else if (zone.bonus && !bonusPris) {
      const x = ox + zone.bonus.x * echelle, y = oy + zone.bonus.y * echelle, r = echelle * (0.2 + 0.03 * pulse);
      ctx.fillStyle = "rgba(20,10,40,0.55)";            // disque sombre : l'étoile se voit même sur la lave
      ctx.beginPath(); ctx.arc(x, y, r * 1.45, 0, 2 * Math.PI); ctx.fill();
      ctx.save();
      ctx.shadowColor = "#ffe27a"; ctx.shadowBlur = 12 + 10 * pulse;
      etoile(x, y, r); ctx.fillStyle = "#ffd23f"; ctx.fill();
      ctx.lineWidth = 2; ctx.strokeStyle = "#b8860b"; ctx.stroke();
      ctx.restore();
    }
    // Sortie qui s'ouvre (le trou est déjà peint dessous)
    if (zone === principal && ouvertureDepuis !== null
      && !dessinerOuverture(ctx, ox + zone.arrivee.x * echelle, oy + zone.arrivee.y * echelle, RAYON_TROU * echelle, clesDe(zone), (t - ouvertureDepuis) / 1000))
      ouvertureDepuis = null;
    // Trous roses encore ouverts : halo qui palpite
    if (zone === principal) zone.roses.forEach((r, i) => {
      if (rosesUtilises.has(i)) return;
      const x = ox + r.x * echelle, y = oy + r.y * echelle;
      const cle = zone.salles[i].cle;
      ctx.strokeStyle = `rgba(${cle ? CLES[cle].rvb : "255,95,180"},${0.25 + 0.35 * pulse})`; ctx.lineWidth = 3;
      const halo = RAYON_TROU * echelle * (1.25 + 0.15 * pulse);
      if (T.cubes || T.circuit) { ctx.strokeRect(x - halo, y - halo, 2 * halo, 2 * halo); return; }
      ctx.beginPath(); ctx.arc(x, y, halo, 0, 2 * Math.PI); ctx.stroke();
    });
    // Bouchons de liège sur les trous rouges, avec un anneau qui montre le temps restant
    if (bouchonsActifs()) {
      const reste = Math.min(1, (bouchonsJusqua - t) / (DUREE_BOUCHONS * 1000));
      const clignote = reste < 0.25 && Math.floor(t / 150) % 2;   // les 2,5 dernières secondes
      const percees = T.acide ? zone.pieges.filter((p, n) => etatAcide(n, tempsPartie()).rayon > 0.05) : zone.pieges;
      const bouches = percees.concat(zone.mobiles.filter(m => etatMobile(m, tempsPartie()).mortel));
      for (const p of bouches) {
        const x = ox + p.x * echelle, y = oy + p.y * echelle, r = (RAYON_PIEGE + 0.03) * echelle;
        if (T.cubes) {                                    // planches de bois, et une barre pour le temps restant
          ctx.imageSmoothingEnabled = false; ctx.globalAlpha = clignote ? 0.6 : 1;
          ctx.drawImage(tuiles().planches, x - 0.22 * echelle, y - 0.22 * echelle, 0.44 * echelle, 0.44 * echelle);
          ctx.globalAlpha = 1; ctx.imageSmoothingEnabled = true;
          ctx.fillStyle = "#ffd23f"; ctx.fillRect(x - 0.22 * echelle, y + 0.25 * echelle, 0.44 * echelle * reste, 4);
          continue;
        }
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
    if (zone === principal && araignee) dessinerNids(t);
    if (zone === principal && glouton) dessinerGlouton(ctx, ox + glouton.x * echelle, oy + glouton.y * echelle, echelle, glouton.angle, t, glouton.phase === "chasse");
    for (const b of billes) dessinerBille(b, g);
    if (zone === principal) dessinerKarts(t);
    if (zone === principal && araignee) dessinerAraignees(t);
    if (zone === principal && combat) dessinerBras(t);
    if (zone === principal) for (const f of zombies) dessinerZombie(ctx, ox + f.x * echelle, oy + f.y * echelle, echelle, angleToupie(f, t), t + f.phase * 300);
    if (zone === principal) for (const f of poissons) dessinerPoisson(f, t);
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
    if (invincible()) {                   // bouclier doré ; il clignote les 3 dernières secondes, l'anneau montre le temps restant
      const reste = (invincibleJusqua - maintenant) / 1000;
      if (reste > 3 || Math.floor(maintenant / 150) % 2) {
        const halo = ctx.createRadialGradient(x, y, r * 0.8, x, y, r * 1.9);
        halo.addColorStop(0, "rgba(255,225,90,0.8)"); halo.addColorStop(1, "rgba(255,190,30,0)");
        ctx.fillStyle = halo; ctx.beginPath(); ctx.arc(x, y, r * 1.9, 0, 2 * Math.PI); ctx.fill();
      }
      ctx.strokeStyle = "#fff2a8"; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(x, y, r * 1.45, -Math.PI / 2, -Math.PI / 2 + 2 * Math.PI * Math.min(1, reste / DUREE_INVINCIBLE)); ctx.stroke();
    }
    ctx.globalAlpha = 0.3 + 0.7 * taille;
    ctx.fillStyle = corps; ctx.beginPath(); ctx.arc(x, y, r, 0, 2 * Math.PI); ctx.fill();
    ctx.globalAlpha = 1;
  }

  // ---------- Démarrage ----------
  function demarrer() {
    inclinaison = Inclinaison.demarrer(cv);
    ui.mesures.hidden = !debug;
    ui.rejouer.addEventListener("click", recommencer);
    ui.suivant.addEventListener("click", () => charger(principal.numero + 1 < NIVEAUX.length ? principal.numero + 1 : 1));
    ui.boutonMenu.addEventListener("click", () => montrerMenu(partieDe(principal.numero)));
    ui.menuFin.addEventListener("click", () => montrerMenu(partieDe(principal.numero)));
    ui.retourParties.addEventListener("click", () => montrerMenu());
    ui.boutonHof.addEventListener("click", montrerHof);
    ui.reverrouiller.addEventListener("click", toucherVerrou);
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
    const demande = parseInt((location.hash.match(/niveau(\d+)/) || [])[1], 10);
    if (location.hash.includes("tutoriel")) jouer(0);
    else if (demande >= 1 && demande < NIVEAUX.length) jouer(demande); else montrerMenu();
    requestAnimationFrame(boucle);
  }

  // Accès réservé aux tests automatiques (tests/parcours.html) : lire l'état, poser la bille.
  const pourTests = {
    lire: () => ({ etat, zone: zone.nom, principal: zone === principal, bonusPris, teleports, chutes, reserve: { ...reserve },
                   bouchons: bouchonsActifs(), invincible: invincible(), roses: [...rosesUtilises], cles: [...clesPrises], sortieOuverte: sortieOuverte(), animation: ouvertureDepuis !== null, x: billes[0]?.x, y: billes[0]?.y,
                   billes: billes.length, enAttente: billesEnAttente.length, arrivees, perdues, mangees, fin: derniereFin,
                   poissons: poissons.map(f => ({ x: f.x, y: f.y })) }),
    placer: (x, y, i = 0) => { const b = billes[i]; b.x = x; b.y = y; b.vx = 0; b.vy = 0; },
    // Fait tourner le jeu pendant « secondes », image par image (60 images par seconde).
    avancer: (secondes) => {
      let t = precedent ?? 0;
      for (let i = 0; i < Math.round(secondes * 60); i++) etape(t += 1000 / 60);
    },
    etatFlamme, etatAcide,
    combat: () => combat, zombies: () => zombies, karts: () => karts, glouton: () => glouton,
    boss: () => ({ araignee, petites, nids, reveil: reveilBoss }),
    secret: () => principal.secret, utiliser, aspiration: (x, y) => aspiration({ x, y, ignorer: null }), poissons: () => poissons, principal: () => principal, zone: () => zone, montrerMenu, jouer, etatMobile, lireHof, debloque, calculerPoints,
    temps: () => tempsPartie(),
  };

  return { demarrer, pourTests };
})();
