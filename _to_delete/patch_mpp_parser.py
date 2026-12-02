import sys, io

path = sys.argv[1]
with io.open(path, 'r', encoding='utf-8') as f:
    content = f.read()

def apply(old, new, label):
    global content
    n = content.count(old)
    if n != 1:
        print("ERREUR (%s): trouve %d fois, attendu 1" % (label, n))
        sys.exit(1)
    content = content.replace(old, new)
    print("OK: %s" % label)

OLD = """async function extraireEtStockerPlanningPhasage(file, rjcEntry) {
  var affaire = currentAffaireObj();
  if (!affaire) return;
  var texte;
  try { texte = await extraireTexteFichier(file); } catch (err) { return; }
  if (!texte || texte.replace(/\\s/g, '').length < 30) return;
  // 27/11 (bug trouve en testant sur Pont l'Abbe avec Alain) : "au moins 2
  // lots trouves" ne suffit pas a valider un repli -- le repli par
  // tolerance Y (ci-dessous) peut tres bien trouver 20+ "lots" tout en
  // ayant fusionne des taches differentes, chacun avec un numero de ligne
  // residuel au debut du libelle (ex. "14 Coulage Massifs" au lieu du vrai
  // "Pose Longrine"). Un libelle de lot ne commence normalement jamais par
  // un numero isole suivi d'un espace -- ce test rejette un repli
  // visiblement corrompu plutot que de l'accepter parce qu'il a trouve
  // "assez" de lots, et force l'essai du repli suivant.
  function lotsExploitables(ls) {
    return ls.length >= 2 && ls.every(function (l) { return !/^\\d{1,3}\\s/.test(l.label); });
  }
  var lots = parserPlanningPhasage(texte);
  if (!lotsExploitables(lots)) {
    // Repli : le planning est un Gantt (texte present) mais le format a
    // plat ne contient pas de sauts de ligne exploitables -- on retente
    // avec une reconstruction par position (voir extraireTextePositionPourPlanning).
    var textePos = await extraireTextePositionPourPlanning(file);
    if (textePos) {
      var lotsPos = parserPlanningPhasage(textePos);
      if (lotsExploitables(lotsPos)) lots = lotsPos;
    }
  }
  if (!lotsExploitables(lots)) {
    // 27/11 : 3e repli pour les plannings a hierarchie plus complexe (3
    // niveaux PHASE > lot > tache, lignes tres rapprochees verticalement)
    // ou le regroupement par tolerance Y fusionne des taches differentes --
    // cf. extraireTexteParNumeroLignePourPlanning.
    var texteNum = await extraireTexteParNumeroLignePourPlanning(file);
    if (texteNum) {
      var lotsNum = parserPlanningPhasage(texteNum);
      if (lotsExploitables(lotsNum)) lots = lotsNum;
    }
  }
  if (!lotsExploitables(lots)) return; // pas un planning Gantt exploitable (ou format non reconnu)
  var coactivites = detecterCoactivitesPlanning(lots);"""

NEW = """// 30/11 (demande d'Alain : "c'est plus facile pour lire un planning
// Gantt" en .mpp qu'en PDF) : lecture directe d'un fichier MS Project
// (.mpp), deterministe, sans IA, via le lecteur embarque (lib/mpp-reader.js
// -- portage JS de MPXJ, cf. son en-tete pour les licences). Un .mpp porte
// deja la hierarchie exacte (phase > zone > lot > tache) et les vraies
// dates : pas besoin des 3 replis de reconstruction de colonnes ci-dessous,
// qui ne concernent que le texte approximatif extrait d'un PDF.
// Chaque tache FEUILLE (summary=false) devient un "lot", avec son libelle
// prefixe par la chaine complete de ses taches-sommaire ancetres (ex.
// "PHASE 1 > ZONE CANTI AUTOPORTE > VRD > Preparation PLF / Reseaux") --
// indispensable des qu'un meme intitule de lot (VRD, CHARPENTE
// METALLIQUE...) revient dans plusieurs zones/phases du planning (cas reel
// Chalonnes) : sans ce prefixe, deux occurrences distinctes partageant le
// meme libelle brut seraient a tort traitees comme UNE seule tache par
// detecterCoactivitesPlanning() (qui ignore une paire de libelles
// identiques), au lieu de deux co-activites potentiellement reelles.
function parserPlanningMPP(bytes) {
  var resultat;
  try { resultat = CSPS17_MPP.readMpp(bytes, CFB); } catch (err) { return []; }
  var taches = (resultat && resultat.tasks) ? resultat.tasks : [];
  var pile = [], lots = [];
  taches.forEach(function (t) {
    if (!t || t.outlineLevel === 0) return; // niveau 0 = le projet lui-meme
    pile = pile.slice(0, Math.max(0, t.outlineLevel - 1));
    var nom = String(t.name || '').replace(/\\s+/g, ' ').trim();
    if (!nom) return;
    if (t.summary) { pile.push(nom); return; }
    if (!t.start || !t.finish) return;
    var debut = new Date(t.start), fin = new Date(t.finish);
    if (isNaN(debut.getTime()) || isNaN(fin.getTime())) return;
    lots.push({ label: pile.concat([nom]).join(' > '), debut: debut, fin: fin });
  });
  return lots;
}
async function extraireEtStockerPlanningPhasage(file, rjcEntry) {
  var affaire = currentAffaireObj();
  if (!affaire) return;
  var lots;
  if (/\\.mpp$/i.test(file.name || '')) {
    try {
      var abMpp = await file.arrayBuffer();
      lots = parserPlanningMPP(new Uint8Array(abMpp));
    } catch (err) { return; }
    if (!lots.length) return; // .mpp illisible ou sans tache datee exploitable
  } else {
    var texte;
    try { texte = await extraireTexteFichier(file); } catch (err) { return; }
    if (!texte || texte.replace(/\\s/g, '').length < 30) return;
    // 27/11 (bug trouve en testant sur Pont l'Abbe avec Alain) : "au moins 2
    // lots trouves" ne suffit pas a valider un repli -- le repli par
    // tolerance Y (ci-dessous) peut tres bien trouver 20+ "lots" tout en
    // ayant fusionne des taches differentes, chacun avec un numero de ligne
    // residuel au debut du libelle (ex. "14 Coulage Massifs" au lieu du vrai
    // "Pose Longrine"). Un libelle de lot ne commence normalement jamais par
    // un numero isole suivi d'un espace -- ce test rejette un repli
    // visiblement corrompu plutot que de l'accepter parce qu'il a trouve
    // "assez" de lots, et force l'essai du repli suivant.
    var lotsExploitables = function (ls) {
      return ls.length >= 2 && ls.every(function (l) { return !/^\\d{1,3}\\s/.test(l.label); });
    };
    lots = parserPlanningPhasage(texte);
    if (!lotsExploitables(lots)) {
      // Repli : le planning est un Gantt (texte present) mais le format a
      // plat ne contient pas de sauts de ligne exploitables -- on retente
      // avec une reconstruction par position (voir extraireTextePositionPourPlanning).
      var textePos = await extraireTextePositionPourPlanning(file);
      if (textePos) {
        var lotsPos = parserPlanningPhasage(textePos);
        if (lotsExploitables(lotsPos)) lots = lotsPos;
      }
    }
    if (!lotsExploitables(lots)) {
      // 27/11 : 3e repli pour les plannings a hierarchie plus complexe (3
      // niveaux PHASE > lot > tache, lignes tres rapprochees verticalement)
      // ou le regroupement par tolerance Y fusionne des taches differentes --
      // cf. extraireTexteParNumeroLignePourPlanning.
      var texteNum = await extraireTexteParNumeroLignePourPlanning(file);
      if (texteNum) {
        var lotsNum = parserPlanningPhasage(texteNum);
        if (lotsExploitables(lotsNum)) lots = lotsNum;
      }
    }
    if (!lotsExploitables(lots)) return; // pas un planning Gantt exploitable (ou format non reconnu)
  }
  var coactivites = detecterCoactivitesPlanning(lots);"""

apply(OLD, NEW, "extraireEtStockerPlanningPhasage + parserPlanningMPP")

with io.open(path, 'w', encoding='utf-8') as f:
    f.write(content)
print("Patch 2/2 applique.")
