// Le programme du cours. Chaque fichier de « chapitres/ » ajoute son contenu dans CHAPITRES ;
// un chapitre annoncé ici mais pas encore écrit apparaît « bientôt » dans le sommaire.
const PROGRAMME = [
  { nom: "Les bases", but: "Parler à l'ordinateur",
    chapitres: ["Ta première page, ton premier programme", "Les variables", "Les conditions", "Les boucles", "Les fonctions", "Les tableaux et les objets"] },
  { nom: "Dessiner et animer", but: "Une bille que tu diriges",
    chapitres: ["Le canvas et les coordonnées", "Dessiner la bille", "L'animer", "Le clavier"] },
  { nom: "La physique", but: "Une bille qui roule et rebondit",
    chapitres: ["Vitesse et accélération", "Le frottement", "Toucher un mur", "Rebondir"] },
  { nom: "Le labyrinthe", but: "Ton mini-jeu complet",
    chapitres: ["Lire un plan en texte", "Dessiner les murs", "Les trous et l'arrivée", "Le chrono et la victoire"] },
  { nom: "Le vrai jeu", but: "Ton niveau dans Marble Maze",
    chapitres: ["Visite des fichiers", "Créer ton niveau", "L'inclinaison de la tablette", "Les ennemis et le plus court chemin", "Les tests"] },
];
const CHAPITRES = {};   // numéro → contenu

if (typeof module !== "undefined") module.exports = { PROGRAMME, CHAPITRES };
