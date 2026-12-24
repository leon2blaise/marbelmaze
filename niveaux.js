// Niveaux du jeu, dessinés comme un plan de labyrinthe :
//   +--+  mur horizontal entre deux cases      |  mur vertical
//   S     départ de la bille                    A  trou d'arrivée
//   SA    départ posé sur la sortie : elle est fermée tant qu'il manque une bille de couleur (salles à « cle »)
//   O     trou piégé : la bille y tombe et repart du départ (on peut le contourner en longeant un mur)
//         Le « bonus » écrit dans une salle n'est utilisé que par le tutoriel : ailleurs, jeu.js le tire au sort.
//   P     trou rose : mène à une salle bonus (la 1re salle de « salles » pour le 1er P lu, etc.)
//   B     bonus à ramasser (dans une salle bonus ; la sortie de la salle est son A)
//   F     poisson (niveau aquatique) : part de cette case et se promène dans les couloirs
//   #     plateforme noire (niveau du boss) : la grande araignée surgit dès que la bille en sort
//         (avec « coulee: true » à côté du plan : la lave se met à couler, et un bras mécanique pose des murs)
//   Z     zombie : il déambule autour de cette case, sans jamais s'éloigner ; la bille qu'il attrape repart du départ
//   K     kart : il part de cette case, roule dans tout le labyrinthe et bouscule la bille sans la faire tomber
//   W     repaire du Croque-Pneus : il en sort pour poursuivre la bille
//   N     nid : le sol se fissure, une petite araignée en sort, et le trou devient un trou piégé
//   :  ~  mur de flammes (« : » à la place d'un « | », « ~~ » à la place d'un « -- ») : s'allume et s'éteint en rythme
//   electriques (à côté du plan) : murs électriques, la bille qui les touche repart du départ
//                                 (invincible, elle passe au travers)
//   !  =  passage secret dans un mur (« ! » à la place d'un « | », « == » à la place d'un « -- ») :
//         dessiné comme un mur, mais la bille passe au travers et entre dans la salle « secret »
//   1…9   trou de sortie d'une salle secrète : mène directement au niveau de ce numéro
//   E     effondrement : le sol se fissure, puis un trou s'ouvre un moment, puis se referme
//   R     cratère qui se rebouche : ouvert la plupart du temps, la lave le bouche un moment
// theme (facultatif) : « volcan » (décor volcanique) ou « ocean » (aquatique), « usine », « cubes » (gros pixels), « circuit » (piste de course) ; les salles bonus prennent celui du niveau.
// sol (facultatif) : couleurs du sol en haut et en bas du plateau ; par défaut vert émeraude.
// Chaque case fait 3 caractères de large (« +--» ou « |  »), et tous les plans d'un même
// niveau doivent avoir des lignes de même longueur.
// Le premier de la liste est le tutoriel : la place dans la liste est donc aussi le numéro du niveau.
const NIVEAUX = [
  {
    nom: "Premiers pas",
    // Tutoriel : des conseils s'affichent au fil du parcours (voir « conseil » dans jeu.js).
    tutoriel: true,
    plan: [
      "+--+--+--+--+--+--+--+--+",
      "|S          |    O      |",
      "+--+--+--+  +  +--+--+  +",
      "|    O      | P|        |",
      "+  +--+--+--+  +  +--+--+",
      "|  |           |        |",
      "+  +  +--+--+--+--+--+  +",
      "|  |  |       O         |",
      "+  +  +  +--+--+--+  +  +",
      "|     |  |A          |  |",
      "+--+--+--+--+--+--+--+--+",
    ],
    salles: [
      {
        nom: "Bouchons",
        bonus: "bouchons",
        plan: [
          "+--+--+--+--+",
          "|S    |    B|",
          "+--+  +  +--+",
          "|           |",
          "+  +--+--+--+",
          "| A|        |",
          "+--+--+--+--+",
        ],
      },
    ],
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
    nom: "Les quatre billes",
    // La bille part sur la sortie (« SA »), fermée : il faut rapporter les 4 billes de couleur,
    // une par labyrinthe, pour l’ouvrir.
    plan: [
      "+--+--+--+--+--+--+--+--+--+--+--+--+--+--+",
      "|                               O         |",
      "+  +--+--+  +  +--+  +--+--+--+--+--+--+  +",
      "|  | P      |  | O   | P            |     |",
      "+  +--+--+--+  +  +  +--+--+--+  +  +  +--+",
      "|              |  |              |  |     |",
      "+  +--+--+--+--+  +--+--+--+--+--+--+  +  +",
      "|  |        |     |SA        O        O|  |",
      "+  +  +--+  +  +  +  +--+--+--+--+--+--+  +",
      "|  | O|     |  |                          |",
      "+  +  +  +--+  +--+--+--+--+--+--+--+  +  +",
      "|  |           | P        O      |        |",
      "+  +  +--+--+  +--+--+  +--+--+  +  +--+  +",
      "|     |     |                   O|  | P|  |",
      "+  +--+  +  +--+--+--+--+--+--+--+  +  +  +",
      "|        |                          |     |",
      "+--+--+--+--+--+--+--+--+--+--+--+--+--+--+",
    ],
    // Labyrinthes, dans l’ordre des P du plan ; « cle » : couleur de la bille (B) à y prendre.
    salles: [
      {
        nom: "Labyrinthe violet",
        cle: "violet",
        plan: [
          "+--+--+--+--+--+--+--+--+--+--+",
          "|S             |             O|",
          "+--+--+--+  +  +  +--+--+--+  +",
          "|           |     |       B|  |",
          "+  +--+--+--+--+--+  +  +--+  +",
          "|                          |  |",
          "+  +--+--+--+--+--+--+--+  +  +",
          "|  |        |     |        |  |",
          "+  +  +  +  +  +  +  +--+--+  +",
          "|  |     |  |  |  |       O   |",
          "+  +--+  +  +  +  +--+--+--+--+",
          "|       O|     | O           A|",
          "+--+--+--+--+--+--+--+--+--+--+",
        ],
      },
      {
        nom: "Labyrinthe doré",
        cle: "or",
        plan: [
          "+--+--+--+--+--+--+--+--+--+--+",
          "|S |          O              O|",
          "+  +  +  +--+--+--+--+--+--+  +",
          "|  |  |  |           | O   |  |",
          "+  +  +  +  +--+--+  +  +  +  +",
          "|  |  |  |  |        |  |     |",
          "+  +  +  +  +--+  +  +  +--+  +",
          "|  | B|           |  |  |     |",
          "+  +--+--+--+--+  +  +  +  +--+",
          "|        |        | O|  |  | A|",
          "+--+--+  +  +--+--+  +  +  +  +",
          "|                    |        |",
          "+--+--+--+--+--+--+--+--+--+--+",
        ],
      },
      {
        nom: "Labyrinthe argenté",
        cle: "argent",
        plan: [
          "+--+--+--+--+--+--+--+--+--+--+",
          "|S                     O   | B|",
          "+--+--+--+--+--+--+--+--+  +  +",
          "|        |              |  |  |",
          "+  +  +  +--+--+--+--+  +  +  +",
          "|  |  |             O|     |  |",
          "+  +  +--+  +--+--+  +  +  +  +",
          "|  |  |           |  |  |  |  |",
          "+  +  +  +--+--+--+  +  +  +  +",
          "|  |  |                O|  |  |",
          "+  +  +  +--+--+--+--+--+  +  +",
          "| A|                         O|",
          "+--+--+--+--+--+--+--+--+--+--+",
        ],
      },
      {
        nom: "Labyrinthe orange",
        cle: "orange",
        plan: [
          "+--+--+--+--+--+--+--+--+--+--+",
          "|S          |    O           B|",
          "+  +--+--+  +  +--+--+  +--+--+",
          "|       O|  |        |        |",
          "+  +--+  +  +--+--+  +--+--+  +",
          "|  |     |  | A      |     |  |",
          "+  +--+  +  +--+--+  +  +  +  +",
          "|    O|  |        |  |        |",
          "+  +  +  +--+--+  +  +--+  +  +",
          "|  |  |        |  |        |  |",
          "+  +  +--+--+--+  +--+--+--+  +",
          "|  |       O                  |",
          "+--+--+--+--+--+--+--+--+--+--+",
        ],
      },
    ],
  },
  {
    nom: "L’araignée géante",
    // Boss : aucun piège au départ ; les trous n'apparaissent qu'avec les petites araignées (N).
    theme: "boss",
    plan: [
      "+--+--+--+--+--+--+--+--+--+--+--+--+--+--+",
      "|S# ##|        |        |     |           |",
      "+     +  +  +  +  +  +  +  +  +  +  +--+  +",
      "|## ##|  |  |        |     |     | N   |  |",
      "+  +--+  +  +--+--+--+--+--+--+  +--+  +  +",
      "|     |              |        |  |     |  |",
      "+--+  +--+--+--+--+  +  +--+  +  +  +--+  +",
      "|     |     |     |     |     |  |     |  |",
      "+  +--+  +  +  +  +--+--+  +--+  +--+  +  +",
      "|     |  |     |     |     |     |        |",
      "+--+  +  +--+--+--+  +  +--+  +  +  +--+--+",
      "|     |  |        |     |     |  |        |",
      "+  +  +  +  +--+  +--+--+  +  +  +--+--+  +",
      "| N|  |     |     |    N   |     |        |",
      "+  +  +--+--+  +--+  +--+--+--+--+  +  +  +",
      "|              |                         A|",
      "+--+--+--+--+--+--+--+--+--+--+--+--+--+--+",
    ],
  },
  {
    nom: "L’usine d’acide",
    memoire: "p2-1",   // nom de ses records dans la mémoire de la tablette
    // Flaques d'acide, murs électriques et murs de flammes ; un labyrinthe annexe rend invincible à l'acide, au feu et à l'électricité.
    theme: "usine",
    plan: [
      "+--+--+--+--+--+--+--+--+--+--+--+--+",
      "|S       |        | O               |",
      "+--+--+  +  +  +  +  +  +--+--+--+  +",
      "|     |  |  |     |  |  |        |  |",
      "+  +  +  +  +--+--+  +  +  +--+  +  +",
      "|  |  |  |    O      |  |  | P   |  |",
      "+  +  +~~+--+--+--+--+  +  +--+--+  +",
      "|    O|              :              |",
      "+  +--+--+--+--+--+--+--+  +--+--+--+",
      "|                      P|  |        |",
      "+--+--+--+  +--+--+  +--+  +  +--+  +",
      "|       O   |           |  |    A|  |",
      "+  +--+--+  +  +--+--+  +  +--+--+  +",
      "| O                        :        |",
      "+--+--+--+--+--+--+--+--+--+--+--+--+",
    ],
    // Murs électriques : le mur à droite ou en bas de la case (colonne, ligne). Placés à l'écart du chemin principal ;
    // la bille invincible passe au travers.
    electriques: [
      { c: 1, l: 4, cote: "bas" },
      { c: 5, l: 4, cote: "bas" },
      { c: 9, l: 2, cote: "bas" },        // ces deux-là sont des raccourcis vers la sortie, quand on est invincible
      { c: 10, l: 3, cote: "bas" },
    ],
    salles: [
      {
        nom: "Invincibilité",
        bonus: "invincible",
        plan: [
          "+--+--+--+--+--+--+",
          "|S    | O         |",
          "+  +  +  +--+  +  +",
          "|  |  |  | B|  |  |",
          "+  +  +  +  +  +  +",
          "|  |        |  |  |",
          "+  +  +--+--+  +  +",
          "| O            | A|",
          "+--+--+--+--+--+--+",
        ],
      },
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
    ],
  },
  {
    nom: "La fonderie",
    memoire: "p2-boss",
    // Boss : dès que la bille quitte la zone noire, la lave inonde les couloirs derrière elle ;
    // elle traverse les murs après 10 s de contact. Un bras mécanique pose des murs brûlants devant la bille (règles dans fonderie.js).
    // Le labyrinthe a peu de raccourcis, mais assez de boucles pour que le bras laisse toujours un autre chemin.
    theme: "fonderie",
    coulee: true,
    plan: [
      "+--+--+--+--+--+--+--+--+--+--+--+--+--+--+--+",
      "|S# ##   |           |  |              |     |",
      "+--+--+  +--+  +  +  +  +  +--+  +--+  +  +  +",
      "|        |     |  |     |     |     |     |  |",
      "+  +--+  +  +  +  +--+  +--+  +--+  +--+  +  +",
      "|        |  |           |        |           |",
      "+  +  +--+  +--+  +--+  +  +--+  +  +  +--+  +",
      "|  |  |                    |     |  |        |",
      "+  +  +  +  +--+  +--+--+  +  +--+  +  +  +  +",
      "|     |  |           | A         |     |  |  |",
      "+  +  +  +  +--+--+  +--+  +--+  +--+  +  +  +",
      "|  |  |     |     |                 |  |  |  |",
      "+  +  +  +--+  +  +--+  +--+--+--+  +  +  +  +",
      "|     |  |     |     |  |        |  |  |  |  |",
      "+  +--+--+  +--+  +  +  +  +--+  +  +  +  +  +",
      "|        |  |     |  |  |     |  |  |  |     |",
      "+  +--+  +  +  +  +  +--+  +  +  +--+  +--+  +",
      "|           |  |           |           |     |",
      "+--+--+--+--+--+--+--+--+--+--+--+--+--+--+--+",
    ],
  },
  {
    nom: "Le monde des cubes",
    memoire: "p3-1",
    // Tout en gros pixels : sol en blocs de chemin, murs d'herbe, trous de lave carrés, arrivée dans l'eau.
    // Trois zombies (Z) déambulent, chacun dans son petit coin du labyrinthe.
    theme: "cubes",
    plan: [
      "+--+--+--+--+--+--+--+--+--+--+--+--+",
      "|S    |             O   |           |",
      "+--+  +  +--+--+  +--+  +  +--+--+  +",
      "|  |              |  |  |  |  | Z   |",
      "+  +--+--+  +--+--+  +  +  +  +  +--+",
      "|  |                O   |     |     |",
      "+  +  +--+  +--+  +  +--+  +  +--+  +",
      "|    O      | O   |  |     |     |  |",
      "+  +--+  +  +--+  +  +  +--+  +--+  +",
      "|     |  |  |    O   | O      |     |",
      "+  +  +  +  +  +--+--+--+--+  +  +  +",
      "|  |  |  | P|  |           | A|  |  |",
      "+  +  +  +--+  +  +--+--+  +--+  +  +",
      "| O   |    Z      |          Z   | P|",
      "+--+--+--+--+--+--+--+--+--+--+--+--+",
    ],
    salles: [
      {
        nom: "Bouchons",
        bonus: "bouchons",
        plan: [
          "+--+--+--+--+--+--+",
          "|S       |       B|",
          "+--+--+  +--+--+  +",
          "|        |        |",
          "+  +  +  +--+--+  +",
          "|  | O|     | O   |",
          "+  +--+--+  +  +--+",
          "| A|              |",
          "+--+--+--+--+--+--+",
        ],
      },
      {
        nom: "Téléporteur",
        bonus: "teleporteur",
        plan: [
          "+--+--+--+--+--+--+",
          "|S |        | B   |",
          "+  +  +--+  +--+  +",
          "|  |  | O|     |  |",
          "+  +  +  +--+  +  +",
          "|     |           |",
          "+--+--+--+  +--+  +",
          "| A         | O   |",
          "+--+--+--+--+--+--+",
        ],
      },
    ],
  },
  {
    nom: "Le grand circuit",
    memoire: "p3-2",
    // Une piste de course bordée de boîtes surprises. Les karts (K) roulent partout et bousculent la bille ;
    // le Croque-Pneus (W) sort de son repaire et la poursuit. Trous roses : des stands de réparation.
    // L'arrivée est une fente en travers de la piste, derrière la ligne à damier.
    theme: "circuit",
    plan: [
      "+--+--+--+--+--+--+--+--+--+--+--+--+--+",
      "|S |                         P|        |",
      "+  +  +--+--+  +--+--+  +  +--+  +--+  +",
      "|  | K      |           |        |     |",
      "+  +  +  +  +  +--+--+--+--+--+--+  +--+",
      "|  |  |  |                 | A   |    K|",
      "+  +  +  +  +  +--+--+  +  +--+  +--+  +",
      "|  |        | K   |     |           |  |",
      "+  +--+--+  +--+  +  +--+  +--+--+  +  +",
      "|        |                 |     |  |  |",
      "+  +--+  +--+  +--+  +--+--+  +  +--+  +",
      "| W      | P         |        |     |  |",
      "+  +--+  +--+--+--+--+  +--+  +--+  +  +",
      "|                               K      |",
      "+--+--+--+--+--+--+--+--+--+--+--+--+--+",
    ],
    salles: [
      {
        nom: "Invincibilité",
        bonus: "invincible",
        plan: [
          "+--+--+--+--+--+--+",
          "|S       |        |",
          "+--+--+  +--+--+  +",
          "|    A|           |",
          "+  +--+--+--+  +  +",
          "|              |  |",
          "+  +--+--+--+  +  +",
          "|          B|     |",
          "+--+--+--+--+--+--+",
        ],
      },
      {
        nom: "Multi-bille",
        bonus: "multibille",
        plan: [
          "+--+--+--+--+--+--+",
          "|S |           | B|",
          "+  +--+--+  +  +  +",
          "|           |     |",
          "+  +--+--+--+--+  +",
          "|           |     |",
          "+  +--+--+--+  +--+",
          "|                A|",
          "+--+--+--+--+--+--+",
        ],
      },
    ],
  },
];

// Le menu range les niveaux dans des dossiers ; le tutoriel (0) a sa propre carte, à côté des dossiers.
const PARTIES = [
  { nom: "Première partie", niveaux: [1, 2, 3, 4, 5] },
  { nom: "Deuxième partie", niveaux: [6, 7] },
  { nom: "Troisième partie", niveaux: [8, 9] },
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
  const pieges = [], roses = [], mobiles = [], poissons = [], portails = [], secrets = [], plateforme = [], nids = [], zombies = [], karts = [], repaires = [], flammes = [];
  let bonus = null;
  // Les morceaux de mur qui se suivent sont fusionnés en un seul mur (dessin sans raccords).
  for (let l = 0; l <= lignes; l++) {
    const ligneMurs = plan[2 * l];
    for (let c = 0; c < colonnes; c++) {
      if (ligneMurs[3 * c + 1] === "=") { secrets.push({ x: c - demi, y: l - demi, l: 1 + e, h: e }); continue; }
      if (ligneMurs[3 * c + 1] === "~") { flammes.push({ x: c + demi, y: l - demi, l: 1 - e, h: e, horizontale: true, rang: flammes.length }); continue; }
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
      if (plan[2 * l + 1][3 * c] === ":") { flammes.push({ x: c - demi, y: l + demi, l: e, h: 1 - e, horizontale: false, rang: flammes.length }); continue; }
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
      const numero = contenu.match(/[1-9]/);
      if (numero) portails.push({ x: c + 0.5, y: l + 0.5, niveau: Number(numero[0]) });
      if (contenu.includes("F")) poissons.push({ x: c + 0.5, y: l + 0.5 });
      if (contenu.includes("#")) plateforme.push([c, l]);
      if (contenu.includes("K")) karts.push({ x: c + 0.5, y: l + 0.5 });
      if (contenu.includes("W")) repaires.push({ x: c + 0.5, y: l + 0.5 });
      if (contenu.includes("Z")) zombies.push({ x: c + 0.5, y: l + 0.5 });
      if (contenu.includes("N")) nids.push({ x: c + 0.5, y: l + 0.5 });
      if (contenu.includes("B")) bonus = { x: c + 0.5, y: l + 0.5 };
      // Trous mobiles (leur rythme est géré par le jeu) ; rang = ordre de lecture dans le plan.
      if (contenu.includes("E")) mobiles.push({ x: c + 0.5, y: l + 0.5, type: "effondrement", rang: mobiles.length });
      if (contenu.includes("R")) mobiles.push({ x: c + 0.5, y: l + 0.5, type: "rebouche", rang: mobiles.length });
    }
  }
  if (!depart || (!arrivee && !portails.length)) throw new Error(`Niveau « ${niveau.nom} » : il manque S ou A`);
  if (roses.length !== (niveau.salles || []).length)
    throw new Error(`Niveau « ${niveau.nom} » : ${roses.length} trou(s) rose(s) pour ${(niveau.salles || []).length} salle(s)`);
  // Murs électriques : la partie dangereuse s'arrête avant les coins, pour ne pas mordre sur les couloirs voisins.
  const electriques = (niveau.electriques || []).map(({ c, l, cote }) => cote === "droite"
    ? { x: c + 1 - demi, y: l + 0.2, l: e, h: 0.6, vertical: true } : { x: c + 0.2, y: l + 1 - demi, l: 0.6, h: e, vertical: false });
  // Les mêmes murs, percés à l'endroit des murs électriques : c'est ce que rencontre une bille invincible.
  let mursPerces = murs;
  for (const m of electriques) mursPerces = mursPerces.flatMap(w => {
    if (m.x < w.x || m.y < w.y || m.x + m.l > w.x + w.l + 1e-9 || m.y + m.h > w.y + w.h + 1e-9 || (m.vertical ? w.h <= w.l : w.l <= w.h)) return [w];
    return m.vertical ? [{ ...w, h: m.y - w.y }, { ...w, y: m.y + m.h, h: w.y + w.h - m.y - m.h }]
      : [{ ...w, l: m.x - w.x }, { ...w, x: m.x + m.l, l: w.x + w.l - m.x - m.l }];
  });
  // Temps objectif (pour les points) : 1,5 s par case du plus court chemin, arrondi aux 5 s.
  let objectif = !arrivee ? 0 : Math.ceil((longueurChemin(plan, colonnes, lignes, depart, arrivee) * 1.5) / 5) * 5;
  if (niveau.coulee) objectif = Math.ceil(objectif * 1.6 / 5) * 5;      // le bras oblige à faire des détours
  const salles = (niveau.salles || []).map(s => lireNiveau(s, epaisseur, niveau.theme || themeParent));
  if (salles.some(s => s.cle)) {
    // Sortie à ouvrir : aller-retour du départ à chaque trou, et chemin par la bille dans chaque labyrinthe.
    const chemin = (z, a, b) => longueurChemin(z.plan, z.colonnes, z.lignes, a, b);
    const ici = { plan, colonnes, lignes };
    const cases = salles.reduce((t, s, i) => t + 2 * chemin(ici, depart, roses[i]) + chemin(s, s.depart, s.bonus) + chemin(s, s.bonus, s.arrivee), 0);
    objectif = Math.ceil((cases * 1.5) / 5) * 5;
  }
  return { nom: niveau.nom, tutoriel: !!niveau.tutoriel, coulee: !!niveau.coulee, objectif, sol: niveau.sol || ["#50c878", "#3aa862"],   // vert émeraude
           colonnes, lignes, murs, mursPerces, depart, arrivee, pieges, roses, mobiles, poissons, plateforme, nids, zombies, karts, repaire: repaires[0] || null, flammes, electriques, portails, secrets, bonus, epaisseur, plan,
           secret: niveau.secret ? lireNiveau(niveau.secret, epaisseur, niveau.theme || themeParent) : null,
           theme: niveau.theme || themeParent, typeBonus: niveau.bonus || null, cle: niveau.cle || null,
           salles };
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

if (typeof module !== "undefined") module.exports = { NIVEAUX, PARTIES, lireNiveau };
