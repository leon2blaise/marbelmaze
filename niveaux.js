// Niveaux du jeu, dessinés comme un plan de labyrinthe :
//   +--+  mur horizontal entre deux cases      |  mur vertical
//   S     départ de la bille                    A  trou d'arrivée
//   O     trou piégé : la bille y tombe et repart du départ (on peut le contourner en longeant un mur)
//   P     trou rose : mène à une salle bonus (la 1re salle de « salles » pour le 1er P lu, etc.)
//   B     bonus à ramasser (dans une salle bonus ; la sortie de la salle est son A)
//   F     poisson (niveau aquatique) : part de cette case et se promène dans les couloirs
//   M     astéroïde (niveau spatial) : fait l'aller-retour dans le plus long couloir droit passant par cette case,
//         et repousse les billes ; il garde sa droite, on le croise en longeant le mur d'en face
//   !  =  passage secret dans un mur (« ! » à la place d'un « | », « == » à la place d'un « -- ») :
//         dessiné comme un mur, mais la bille passe au travers et entre dans la salle « secret »
//   2…9   trou de sortie d'une salle secrète : mène directement au niveau de ce numéro
//   E     effondrement : le sol se fissure, puis un trou s'ouvre un moment, puis se referme
//   R     cratère qui se rebouche : ouvert la plupart du temps, la lave le bouche un moment
// theme (facultatif) : « volcan » (décor volcanique) ou « ocean » (aquatique), « espace » (trous noirs) ; les salles bonus prennent celui du niveau.
// sol (facultatif) : couleurs du sol en haut et en bas du plateau ; par défaut vert émeraude.
// Chaque case fait 3 caractères de large (« +--» ou « |  »), et tous les plans d'un même
// niveau doivent avoir des lignes de même longueur.
const NIVEAUX = [
  {
    nom: "Premiers pas",
    plan: [
      "+--+--+--+--+--+--+--+--+",
      "|S          |           |",
      "+--+--+--+  +  +--+--+  +",
      "|           |  |        |",
      "+  +--+--+--+  +  +--+--+",
      "|  |           |        |",
      "+  +  +--+--+--+--+--+  +",
      "|  |  |                 |",
      "+  +  +  +--+--+--+  +  +",
      "|     |  |A          |  !",
      "+--+--+--+--+--+--+--+--+",
    ],
    // Le « ! » du bord droit est un faux mur : la bille passe au travers et arrive ici.
    secret: {
      nom: "Passage secret",
      theme: "secret",
      plan: [
        "+--+--+--+--+--+--+--+",
        "|S    |      2|     3|",
        "+--+  +  +--+--+  +  +",
        "|     |  |        |  |",
        "+  +--+  +  +--+--+  +",
        "|        |  |       4|",
        "+  +--+--+  +  +--+--+",
        "|           |        |",
        "+--+--+--+--+--+--+--+",
      ],
    },
  },
  {
    nom: "Les pièges",
    plan: [
      "+--+--+--+--+--+--+--+--+--+--+--+--+",
      "|S | O        O|              |     |",
      "+  +--+--+  +--+  +--+--+  +  +  +  +",
      "|        |           |     | O|  |  |",
      "+--+--+  +  +--+--+--+  +--+  +  +  +",
      "|     | O|  |  |    O   | O|  |  |  |",
      "+  +  +  +  +  +  +--+--+  +  +--+  +",
      "|  |     |     |     | P   |        |",
      "+  +--+--+--+  +--+  +--+  +--+--+  +",
      "| O| O            |     |        |  |",
      "+  +--+--+--+--+--+  +  +  +--+--+  +",
      "|           |     | P|  |     |     |",
      "+--+--+--+  +  +  +--+  +  +  +  +--+",
      "|              |    O   |  |       A|",
      "+--+--+--+--+--+--+--+--+--+--+--+--+",
    ],
    // Salles bonus, dans l'ordre des P du plan (de gauche à droite, de haut en bas).
    salles: [
      {
        nom: "Téléporteur",
        bonus: "teleporteur",
        plan: [
          "+--+--+--+--+--+--+",
          "|S |    O  O   | B|",
          "+  +  +--+--+  +  +",
          "|  |  |  |     |  |",
          "+  +  +  +  +--+  +",
          "|     |  |  |     |",
          "+--+--+  +  +  +  +",
          "| A            |  |",
          "+--+--+--+--+--+--+",
        ],
      },
      {
        nom: "Multi-bille",
        bonus: "multibille",
        plan: [
          "+--+--+--+--+--+--+",
          "|S    |     |     |",
          "+--+  +  +  +--+  +",
          "|  |     | O|     |",
          "+  +--+--+  +  +  +",
          "|        |  |  |  |",
          "+  +  +--+  +  +  +",
          "| A|           | B|",
          "+--+--+--+--+--+--+",
        ],
      },
    ],
  },
  {
    nom: "Le volcan",
    theme: "volcan",
    plan: [
      "+--+--+--+--+--+--+--+--+--+--+--+--+--+--+",
      "|S    | P     E         |                 |",
      "+--+  +--+  +--+--+--+  +  +--+--+--+  +  +",
      "|  |     |     | O|     |  |    R      | R|",
      "+  +--+  +--+  +  +  +--+  +  +--+--+--+  +",
      "|     |    E   |  | E|     |  |     |     |",
      "+  +--+--+--+--+  +  +--+--+  +--+  +  +--+",
      "|           |  |     |    E   |     |  |  |",
      "+  +  +--+  +  +  +--+  +--+--+  +--+  +  +",
      "| O|  | O      |     |     | P|    R   |  |",
      "+--+  +--+--+  +--+  +--+  +  +  +--+--+  +",
      "|     |     |     |    E   |     |        |",
      "+  +  +  +  +  +--+--+--+--+  +--+--+--+  +",
      "|  | O|  |  |  |           |     |        |",
      "+  +--+  +  +--+  +--+--+  +--+  +  +--+  +",
      "|        |              |           |    A|",
      "+--+--+--+--+--+--+--+--+--+--+--+--+--+--+",
    ],
    salles: [
      {
        nom: "Bouchons",
        bonus: "bouchons",
        plan: [
          "+--+--+--+--+--+--+",
          "|S |    O   |     |",
          "+  +  +--+  +--+  +",
          "|  |  |  |  |     |",
          "+  +  +  +  +  +  +",
          "|     |  | O|  |  |",
          "+--+--+  +  +  +  +",
          "| A            | B|",
          "+--+--+--+--+--+--+",
        ],
      },
      {
        nom: "Multi-bille",
        bonus: "multibille",
        plan: [
          "+--+--+--+--+--+--+",
          "|S |       O   | B|",
          "+  +  +  +--+  +  +",
          "|  | A|  |  |  |  |",
          "+  +--+  +  +  +  +",
          "|        |  | O|  |",
          "+--+--+--+  +  +  +",
          "|                 |",
          "+--+--+--+--+--+--+",
        ],
      },
    ],
  },
  {
    nom: "L’océan",
    // Sol en eau, murs de glace, trous d’eau qui aspirent la bille, poissons (F) qui mangent les billes.
    theme: "ocean",
    plan: [
      "+--+--+--+--+--+--+--+--+--+--+--+--+--+--+",
      "|     | O                        |       A|",
      "+--+  +--+--+  +  +--+--+--+--+  +  +--+  +",
      "|     | F   |  |  |     |     |  |  | O   |",
      "+  +  +  +  +  +  +  +  +  +  +  +  +--+--+",
      "|  |     |           |     |     |    O   |",
      "+  +  +  +--+--+  +  +--+--+--+--+--+--+  +",
      "|  |  |        | F|    O|              |  |",
      "+  +  +--+--+  +  +  +--+  +  +--+--+  +  +",
      "|              |           |     | P| F   |",
      "+  +--+  +  +--+  +--+  +--+--+  +  +  +  +",
      "|        |     |     |    O|           |  |",
      "+--+--+--+  +  +--+  +  +--+  +--+  +--+  +",
      "|     |     |  |        | F   |        |  |",
      "+  +  +  +--+  +  +--+--+  +--+  +--+  +  +",
      "|S |       P|          O   | O            |",
      "+--+--+--+--+--+--+--+--+--+--+--+--+--+--+",
    ],
    // Salles bonus, dans l’ordre des P du plan.
    salles: [
      {
        nom: "Téléporteur",
        bonus: "teleporteur",
        plan: [
          "+--+--+--+--+--+--+",
          "|S |    O  O   | B|",
          "+  +  +--+--+  +  +",
          "|  |  |  |     |  |",
          "+  +  +  +  +--+  +",
          "|     |  |  |     |",
          "+--+--+  +  +  +  +",
          "| A            |  |",
          "+--+--+--+--+--+--+",
        ],
      },
      {
        nom: "Multi-bille",
        bonus: "multibille",
        plan: [
          "+--+--+--+--+--+--+",
          "|S |       O   | B|",
          "+  +  +  +--+  +  +",
          "|  | A|  |  |  |  |",
          "+  +--+  +  +  +  +",
          "|        |  | O|  |",
          "+--+--+--+  +  +  +",
          "|                 |",
          "+--+--+--+--+--+--+",
        ],
      },
    ],
  },
  {
    nom: "L’espace",
    // Trous noirs qui attirent de loin, astéroïdes (M) qui bousculent les billes.
    theme: "espace",
    plan: [
      "+--+--+--+--+--+--+--+--+--+--+--+--+--+--+",
      "|S         O        O      | P            |",
      "+--+--+--+--+--+--+--+--+  +--+--+--+--+  +",
      "|    M                  |  |    O         |",
      "+  +  +--+  +--+  +--+  +  +  +--+--+--+  +",
      "|  |          P|  |     |  | M|        |  |",
      "+  +  +--+--+--+  +  +  +  +  +  +--+  +  +",
      "| O|              |  | O|  |  |  |     |  |",
      "+  +--+--+--+--+--+  +  +  +  +  +  +  +  +",
      "|    M     O         |  |  |  |  |  |     |",
      "+  +--+--+--+  +--+--+  +  +  +  +  +  +--+",
      "|  |    M                  | O|          A|",
      "+  +  +  +--+--+--+  +  +  +  +--+--+--+--+",
      "|     |  |              |  |              |",
      "+--+  +  +--+--+--+--+--+  +--+--+--+--+  +",
      "|     |    M     O                        |",
      "+--+--+--+--+--+--+--+--+--+--+--+--+--+--+",
    ],
    // Salles bonus, dans l’ordre des P du plan.
    salles: [
      {
        nom: "Téléporteur",
        bonus: "teleporteur",
        plan: [
          "+--+--+--+--+--+--+",
          "|S                |",
          "+--+--+--+--+--+  +",
          "| O         | B|  |",
          "+  +  +  +  +  +  +",
          "|  |  |        | O|",
          "+  +  +  +--+--+  +",
          "| A|              |",
          "+--+--+--+--+--+--+",
        ],
      },
      {
        nom: "Bouchons",
        bonus: "bouchons",
        plan: [
          "+--+--+--+--+--+--+",
          "|S | A|           |",
          "+  +  +  +--+--+  +",
          "|  |          B|  |",
          "+  +--+--+--+--+  +",
          "|              | O|",
          "+  +  +--+--+  +  +",
          "|          O      |",
          "+--+--+--+--+--+--+",
        ],
      },
    ],
  },
];

// Transforme un plan en données : taille en cases, murs (rectangles en unités de case),
// position du départ et de l'arrivée (centres de case).
// Épaisseur des murs : 1/5 de case, pour que les murs se découpent en blocs carrés réguliers.
function lireNiveau(niveau, epaisseur = 0.2, themeParent = "classique") {
  const plan = niveau.plan;
  const colonnes = (plan[0].length - 1) / 3, lignes = (plan.length - 1) / 2;
  if (!Number.isInteger(colonnes) || !Number.isInteger(lignes))
    throw new Error(`Niveau « ${niveau.nom} » : plan mal formé`);
  const murs = [], e = epaisseur, demi = e / 2;
  let depart = null, arrivee = null;
  const pieges = [], roses = [], mobiles = [], poissons = [], portails = [], secrets = [], casesAsteroides = [];
  let bonus = null;
  // Les morceaux de mur qui se suivent sont fusionnés en un seul mur (dessin sans raccords).
  for (let l = 0; l <= lignes; l++) {
    const ligneMurs = plan[2 * l];
    for (let c = 0; c < colonnes; c++) {
      if (ligneMurs[3 * c + 1] === "=") { secrets.push({ x: c - demi, y: l - demi, l: 1 + e, h: e }); continue; }
      if (ligneMurs[3 * c + 1] !== "-") continue;
      let fin = c;
      while (fin + 1 < colonnes && ligneMurs[3 * (fin + 1) + 1] === "-") fin++;
      murs.push({ x: c - demi, y: l - demi, l: fin - c + 1 + e, h: e });
      c = fin;
    }
  }
  for (let c = 0; c <= colonnes; c++) {
    for (let l = 0; l < lignes; l++) {
      if (plan[2 * l + 1][3 * c] === "!") { secrets.push({ x: c - demi, y: l - demi, l: e, h: 1 + e }); continue; }
      if (plan[2 * l + 1][3 * c] !== "|") continue;
      let fin = l;
      while (fin + 1 < lignes && plan[2 * (fin + 1) + 1][3 * c] === "|") fin++;
      murs.push({ x: c - demi, y: l - demi, l: e, h: fin - l + 1 + e });
      l = fin;
    }
  }
  for (let l = 0; l < lignes; l++) {
    const ligneCases = plan[2 * l + 1];
    for (let c = 0; c < colonnes; c++) {
      const contenu = ligneCases.substr(3 * c + 1, 2);
      if (contenu.includes("S")) depart = { x: c + 0.5, y: l + 0.5 };
      if (contenu.includes("A")) arrivee = { x: c + 0.5, y: l + 0.5 };
      if (contenu.includes("O")) pieges.push({ x: c + 0.5, y: l + 0.5 });
      if (contenu.includes("P")) roses.push({ x: c + 0.5, y: l + 0.5 });
      const numero = contenu.match(/[2-9]/);
      if (numero) portails.push({ x: c + 0.5, y: l + 0.5, niveau: Number(numero[0]) });
      if (contenu.includes("F")) poissons.push({ x: c + 0.5, y: l + 0.5 });
      if (contenu.includes("M")) casesAsteroides.push([c, l]);
      if (contenu.includes("B")) bonus = { x: c + 0.5, y: l + 0.5 };
      // Trous mobiles (leur rythme est géré par le jeu) ; rang = ordre de lecture dans le plan.
      if (contenu.includes("E")) mobiles.push({ x: c + 0.5, y: l + 0.5, type: "effondrement", rang: mobiles.length });
      if (contenu.includes("R")) mobiles.push({ x: c + 0.5, y: l + 0.5, type: "rebouche", rang: mobiles.length });
    }
  }
  if (!depart || (!arrivee && !portails.length)) throw new Error(`Niveau « ${niveau.nom} » : il manque S ou A`);
  if (roses.length !== (niveau.salles || []).length)
    throw new Error(`Niveau « ${niveau.nom} » : ${roses.length} trou(s) rose(s) pour ${(niveau.salles || []).length} salle(s)`);
  const asteroides = casesAsteroides.map(([c, l]) => couloirDroit(plan, colonnes, lignes, c, l, depart));
  // Temps objectif (pour les points) : 1,5 s par case du plus court chemin, arrondi aux 5 s.
  const objectif = !arrivee ? 0 : Math.ceil((longueurChemin(plan, colonnes, lignes, depart, arrivee) * 1.5) / 5) * 5;
  return { nom: niveau.nom, objectif, sol: niveau.sol || ["#50c878", "#3aa862"],   // vert émeraude
           colonnes, lignes, murs, depart, arrivee, pieges, roses, mobiles, poissons, asteroides, portails, secrets, bonus, epaisseur, plan,
           secret: niveau.secret ? lireNiveau(niveau.secret, epaisseur, niveau.theme || themeParent) : null,
           theme: niveau.theme || themeParent, typeBonus: niveau.bonus || null,
           salles: (niveau.salles || []).map(s => lireNiveau(s, epaisseur, niveau.theme || themeParent)) };
}

// Le plus long couloir droit qui passe par une case, sans jamais inclure la case de départ :
// { horizontal, debut, fin (cases, le long du couloir), rang (ligne ou colonne du couloir) }.
function couloirDroit(plan, colonnes, lignes, c, l, depart) {
  const libre = (cc, ll) => cc >= 0 && ll >= 0 && cc < colonnes && ll < lignes
    && !(cc === Math.floor(depart.x) && ll === Math.floor(depart.y));
  const passeH = cc => plan[2 * l + 1][3 * cc] === " ", passeV = ll => plan[2 * ll][3 * c + 1] === " ";
  let g = c, d = c, h = l, b = l;
  while (libre(g - 1, l) && passeH(g)) g--;
  while (libre(d + 1, l) && passeH(d + 1)) d++;
  while (libre(c, h - 1) && passeV(h)) h--;
  while (libre(c, b + 1) && passeV(b + 1)) b++;
  return d - g >= b - h ? { horizontal: true, debut: g, fin: d, rang: l } : { horizontal: false, debut: h, fin: b, rang: c };
}

// Nombre de cases du plus court chemin entre deux points (parcours en largeur).
function longueurChemin(plan, colonnes, lignes, de, a) {
  const ouvert = (c, l, dc, dl) => dc === 1 ? plan[2 * l + 1][3 * (c + 1)] !== "|"
    : dc === -1 ? plan[2 * l + 1][3 * c] !== "|"
    : dl === 1 ? plan[2 * (l + 1)][3 * c + 1] !== "-" : plan[2 * l][3 * c + 1] !== "-";
  const debut = [Math.floor(de.x), Math.floor(de.y)], fin = `${Math.floor(a.x)},${Math.floor(a.y)}`;
  const dist = { [debut.join()]: 1 }, file = [debut];
  while (file.length) {
    const [c, l] = file.shift();
    if (`${c},${l}` === fin) return dist[fin];
    for (const [dc, dl] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const k = `${c + dc},${l + dl}`;
      if (c + dc < 0 || l + dl < 0 || c + dc >= colonnes || l + dl >= lignes || k in dist || !ouvert(c, l, dc, dl)) continue;
      dist[k] = dist[`${c},${l}`] + 1; file.push([c + dc, l + dl]);
    }
  }
  return colonnes * lignes;
}

if (typeof module !== "undefined") module.exports = { NIVEAUX, lireNiveau };
