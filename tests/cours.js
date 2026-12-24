// Vérifie le cours sans navigateur : node tests/cours.js
const assert = require("assert"), fs = require("fs"), path = require("path");
const racine = path.join(__dirname, ".."), { PROGRAMME, CHAPITRES } = require("../cours/programme.js");
global.CHAPITRES = CHAPITRES;
const fichiers = fs.readdirSync(path.join(racine, "cours/chapitres")).sort();
const accueil = fs.readFileSync(path.join(racine, "cours/index.html"), "utf8");
for (const f of fichiers) {
  require(path.join(racine, "cours/chapitres", f));
  assert(accueil.includes(`chapitres/${f}`), `${f} n'est pas chargé par cours/index.html`);
}
const serre = s => s.replace(/\s+/g, " ").trim(), vus = new Set();
for (const [n, c] of Object.entries(CHAPITRES)) {
  assert(PROGRAMME.flatMap(p => p.chapitres)[n - 1], `chapitre ${n} absent du programme`);
  for (const e of c.etapes) {
    if (e.id) { assert(!vus.has(e.id), `identifiant en double : ${e.id}`); vus.add(e.id); }
    if (e.type === "quiz") for (const q of e.questions) assert(q.choix[q.bonne], `chapitre ${n} : bonne réponse hors des choix`);
    // Les extraits « Dans le vrai jeu » doivent toujours exister dans le jeu.
    for (const x of e.extraits || []) {
      const source = serre(fs.readFileSync(path.join(racine, x.fichier), "utf8"));
      for (const ligne of x.code.split("\n")) assert(source.includes(serre(ligne)), `chapitre ${n} : « ${ligne} » n'est plus dans ${x.fichier}`);
    }
  }
  console.log(`✓ cours, chapitre ${n} : structure correcte, extraits conformes au vrai jeu`);
}
