// Exécute tests/cours.html dans un vrai navigateur, en temps réel (le temps simulé se bloque sur
// les boucles sans fin que ce test essaie exprès).
// Utilisation : node tests/cours-navigateur.js /chemin/vers/chrome   (ou /usr/bin/firefox)
const { spawn } = require("child_process"), fs = require("fs"), http = require("http"), os = require("os"), path = require("path");
const navigateur = process.argv[2], firefox = /firefox/.test(navigateur);
// Dossier personnel, pas /tmp : le Firefox d'Ubuntu (snap) n'a pas accès au /tmp commun.
const base = firefox && fs.existsSync(path.join(os.homedir(), "snap/firefox/common")) ? path.join(os.homedir(), "snap/firefox/common") : os.tmpdir();
const profil = fs.mkdtempSync(path.join(base, "test-cours-"));
let processus;
function finir(code, texte) {
  console.log(texte);
  processus.once("exit", async () => {
    // Le navigateur peut encore écrire un instant dans son profil : on réessaie.
    for (let i = 0; i < 20 && fs.existsSync(profil); i++) {
      await new Promise(r => setTimeout(r, 150));
      try { fs.rmSync(profil, { recursive: true, force: true }); } catch { /* prochain essai */ }
    }
    process.exit(code);
  });
  processus.kill();
}
const serveur = http.createServer((demande, reponse) => {
  let texte = "";
  demande.on("data", d => { texte += d; }).on("end", () => { reponse.end(); if (demande.method === "POST") finir(texte.endsWith("COURS BON") ? 0 : 1, texte); });
}).listen(0, "127.0.0.1", () => {
  const adresse = `file://${path.join(__dirname, "cours.html")}?port=${serveur.address().port}`;
  processus = spawn(navigateur, firefox ? ["--headless", "--no-remote", "--profile", profil, adresse]
    : ["--headless=new", "--no-sandbox", "--disable-gpu", "--no-first-run", `--user-data-dir=${profil}`, adresse], { stdio: "ignore" });
  setTimeout(() => finir(1, "Le test du cours n'a pas répondu en 60 s"), 60000);
});
