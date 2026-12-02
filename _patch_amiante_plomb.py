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

# 1. relireChantier() detection amiante/plomb : agregation au lieu d'ecrasement
apply(
"""  var diagDocs = rjc.filter(function (e) { return e.docRef === 'DIAG'; });
  var diagAmiante = null, diagPlomb = null;
  diagDocs.forEach(function (e) {
    var n = normFichierClassement(e.fichierNom || e.objet || '');
    if (/plomb|crep/.test(n)) diagPlomb = e;
    else if (/amiante/.test(n)) diagAmiante = e;
    // un DIAG dont le nom n'evoque ni l'un ni l'autre (ex: une analyse
    // deposee par erreur sous DIAG) n'est pas retenu ici : on ne veut pas
    // qu'il soit pris, a tort, pour le rapport amiante ou plomb.
  });
  if (diagAmiante && !faits.amiante.source) manques.push({ label: 'Amiante (diagnostic depose)', fichier: diagAmiante.fichierNom || diagAmiante.objet, fn: function () { relireDocumentAmianteAuto(diagAmiante); } });
  if (diagPlomb && !faits.plomb.source) manques.push({ label: 'Plomb (diagnostic depose)', fichier: diagPlomb.fichierNom || diagPlomb.objet, fn: function () { relireDocumentPlombAuto(diagPlomb); } });""",
"""  var diagDocs = rjc.filter(function (e) { return e.docRef === 'DIAG'; });
  // 30/11 (bug trouve par Alain sur l'affaire reelle de Chalonnes : "520
  // m2 affiche, pourquoi pas 280 m2 ?") : un chantier peut avoir PLUSIEURS
  // rapports amiante/plomb separes (un par zone + un global -- 7 de
  // chaque sur Chalonnes). L'ancienne version ne gardait que le DERNIER
  // document de chaque type (ecrasement par simple affectation dans le
  // forEach ci-dessus), perdant silencieusement tous les autres. On
  // applique desormais le meme principe que le CBT/PGC et les Plans :
  // chaque document amiante/plomb est suivi individuellement
  // (faits.amiante.documentsLus / faits.plomb.documentsLus, par id
  // d'entree RJC), et "Relire le chantier" propose de relire tout ce qui
  // ne l'a pas encore ete, en fusionnant (jamais en ecrasant) avec ce qui
  // est deja enregistre.
  var diagDocsAmiante = diagDocs.filter(function (e) { return /amiante/.test(normFichierClassement(e.fichierNom || e.objet || '')); });
  var diagDocsPlomb = diagDocs.filter(function (e) { return /plomb|crep/.test(normFichierClassement(e.fichierNom || e.objet || '')); });
  // un DIAG dont le nom n'evoque ni l'un ni l'autre (ex: une analyse
  // deposee par erreur sous DIAG) n'est retenu dans aucune des deux listes.
  var lusAmiante = faits.amiante.documentsLus || [];
  var lusPlomb = faits.plomb.documentsLus || [];
  var nonLusAmiante = diagDocsAmiante.filter(function (e) { return lusAmiante.indexOf(e.id) === -1; });
  var nonLusPlomb = diagDocsPlomb.filter(function (e) { return lusPlomb.indexOf(e.id) === -1; });
  var diagPlomb = diagDocsPlomb.length ? diagDocsPlomb[diagDocsPlomb.length - 1] : null;
  if (nonLusAmiante.length === 1) {
    var eAmianteManq = nonLusAmiante[0];
    manques.push({ label: 'Amiante (diagnostic depose)', fichier: eAmianteManq.fichierNom || eAmianteManq.objet, fn: function () { relireDocumentAmianteAuto(eAmianteManq); } });
  } else if (nonLusAmiante.length > 1) {
    manques.push({ label: nonLusAmiante.length + ' document(s) amiante pas encore relus', fichier: 'tout relire en un clic', fn: function () { relireTousDocumentsAmiante(); } });
  }
  if (nonLusPlomb.length === 1) {
    var ePlombManq = nonLusPlomb[0];
    manques.push({ label: 'Plomb (diagnostic depose)', fichier: ePlombManq.fichierNom || ePlombManq.objet, fn: function () { relireDocumentPlombAuto(ePlombManq); } });
  } else if (nonLusPlomb.length > 1) {
    manques.push({ label: nonLusPlomb.length + ' document(s) plomb pas encore relus', fichier: 'tout relire en un clic', fn: function () { relireTousDocumentsPlomb(); } });
  }""",
"relireChantier detection amiante/plomb")

# 2. repererPresenceAmiante : zoneHint + helper functions juste avant
apply(
"""function repererPresenceAmiante(texte) {""",
"""// 30/11 (correction agregation multi-documents, cf. relireChantier) :
// extrait un indice de zone depuis le nom de fichier du diagnostic, quand
// la convention de nommage du bureau d'etudes en porte un (ex :
// "52542_stockage_1_-_D2_-_Amiante..." -> "stockage 1" ; un rapport
// "global" sans zone, ex: "52542_-_D2_-_Amiante...", retourne une chaine
// vide -- jamais invente, uniquement ce que le nom de fichier porte deja).
// Sert uniquement a distinguer les zones quand plusieurs rapports du meme
// risque sont agreges -- aucune incidence si la convention ne correspond
// pas (retourne '' et le libelle reste comme avant).
function extraireZoneDepuisNomDiag(nomFichier) {
  var n = (nomFichier || '');
  var m = n.match(/^[0-9]+_(?:(.+?)_)?-_D[12]_-_/i);
  if (m && m[1]) return m[1].replace(/_/g, ' ').trim();
  return '';
}
// Fusionne deux listes de libelles "a ; b ; c" (format utilise par
// repererPresenceAmiante/repererPresencePlomb) sans jamais effacer ce qui
// existe deja -- seulement ajouter les libelles absents (dedoublonnage par
// chaine exacte). Meme esprit que fusionnerPropositionCBT, adapte au
// format liste-a-puces de ces deux risques.
function fusionnerLocalisationListe(existant, nouveau) {
  existant = (existant || '').trim();
  nouveau = (nouveau || '').trim();
  if (!nouveau) return existant;
  if (!existant) return nouveau;
  var labels = existant.split(/\\s*;\\s*/).filter(function (s) { return s; });
  nouveau.split(/\\s*;\\s*/).forEach(function (l) {
    l = l.trim();
    if (l && labels.indexOf(l) === -1) labels.push(l);
  });
  return labels.join(' ; ');
}
function repererPresenceAmiante(texte, zoneHint) {""",
"helpers extraireZoneDepuisNomDiag/fusionnerLocalisationListe + signature repererPresenceAmiante")

# 3. label avec zoneHint dans repererPresenceAmiante
apply(
"""      var label = [zone, quant].filter(function (s) { return s; }).join(' — ');
      if (!label) label = '(zone non precisee)';
      if (zones.indexOf(label) === -1) zones.push(label);""",
"""      var labelCore = [zone, quant].filter(function (s) { return s; }).join(' — ');
      if (!labelCore) labelCore = '(zone non precisee)';
      var label = zoneHint ? (zoneHint + ' : ' + labelCore) : labelCore;
      if (zones.indexOf(label) === -1) zones.push(label);""",
"repererPresenceAmiante label zoneHint")

# 4. ouvrirFaitsAmianteDepuisFichier : entryId + zoneHint
apply(
"""async function ouvrirFaitsAmianteDepuisFichier(file) {
  var proposition = null;
  try {
    var texte = await extraireTexteFichier(file);
    if (texte && texte.replace(/\\s/g, '').length >= 30) proposition = repererPresenceAmiante(texte);
  } catch (err) {
    // Document scanne/illisible : on ouvre quand meme la fiche, vide --
    // Alain peut toujours la remplir a la main en lisant le rapport lui-meme.
  }
  ouvrirFaitsAmiante(file.name, proposition);
}""",
"""async function ouvrirFaitsAmianteDepuisFichier(file, entryId) {
  var proposition = null;
  try {
    var texte = await extraireTexteFichier(file);
    if (texte && texte.replace(/\\s/g, '').length >= 30) proposition = repererPresenceAmiante(texte, extraireZoneDepuisNomDiag(file.name));
  } catch (err) {
    // Document scanne/illisible : on ouvre quand meme la fiche, vide --
    // Alain peut toujours la remplir a la main en lisant le rapport lui-meme.
  }
  ouvrirFaitsAmiante(file.name, proposition, entryId);
}""",
"ouvrirFaitsAmianteDepuisFichier entryId+zoneHint")

# 5. ouvrirFaitsAmiante : fusion au lieu d'ecrasement conditionnel
apply(
"""function ouvrirFaitsAmiante(fichierNom, proposition) {
  var affaire = currentAffaireObj();
  if (!affaire) { showToast('Ouvrez une affaire avant de saisir ces faits', 'error'); return; }
  var f = affaireFaits(affaire).amiante;
  var finSuggeree = '';
  if (!f.fin_desamiantage) {
    finSuggeree = icCalculerFinDesamiantage(affaire) || '';
    if (finSuggeree) f = Object.assign({}, f, { fin_desamiantage: finSuggeree });
  }
  // La proposition reperee automatiquement dans le document (presence +
  // localisation) ne s'applique que si rien n'a encore ete valide pour
  // cette affaire (f.source vide) -- jamais pour ecraser une fiche deja
  // enregistree par Alain.
  var propUse = (proposition && !f.source) ? proposition : null;
  var presenceAff = propUse ? propUse.presence : f.presence;
  var localisationAff = (propUse && propUse.localisation) ? propUse.localisation : f.localisation;
  var html = '<p style="margin-bottom:10px;font-size:13px;color:var(--text-light);">'
    + (fichierNom ? 'Document depose : <strong>' + icEscAttr(fichierNom) + '</strong>. ' : '')
    + 'Ces faits alimentent automatiquement le PGC, la grille de la fiche IC (§7/§8) et les observations du CSPS. Laissez vide si non concerne.</p>'
    + (propUse ? '<p style="margin-bottom:10px;font-size:13px;color:#B45309;"><strong>Repere automatiquement dans le rapport (a verifier, rien n\\'est juge a votre place) :</strong> '
        + (propUse.presence ? 'presence d\\'amiante relevee' + (propUse.localisation ? ' — ' + icEscAttr(propUse.localisation) : '') : 'aucune presence d\\'amiante relevee dans ce rapport')
        + '. Relisez et corrigez avant d\\'enregistrer.</p>' : '')""",
"""function ouvrirFaitsAmiante(fichierNom, proposition, entryId) {
  var affaire = currentAffaireObj();
  if (!affaire) { showToast('Ouvrez une affaire avant de saisir ces faits', 'error'); return; }
  var f = affaireFaits(affaire).amiante;
  var finSuggeree = '';
  if (!f.fin_desamiantage) {
    finSuggeree = icCalculerFinDesamiantage(affaire) || '';
    if (finSuggeree) f = Object.assign({}, f, { fin_desamiantage: finSuggeree });
  }
  // 30/11 (bug Chalonnes, "520 m2 au lieu de 280 m2") : une proposition
  // reperee automatiquement s'AJOUTE desormais a ce qui est deja enregistre
  // (meme principe que fusionnerPropositionCBT), au lieu de n'etre prise en
  // compte que si rien n'avait encore ete valide -- indispensable des
  // qu'une affaire a plusieurs rapports amiante (un par zone), chacun
  // apportant une info complementaire que l'ancienne version ecrasait.
  var presenceAff = f.presence || (proposition ? !!proposition.presence : false);
  var localisationAff = proposition ? fusionnerLocalisationListe(f.localisation, proposition.localisation) : f.localisation;
  var uneProposition = !!proposition && (presenceAff !== !!f.presence || localisationAff !== (f.localisation || ''));
  var html = '<p style="margin-bottom:10px;font-size:13px;color:var(--text-light);">'
    + (fichierNom ? 'Document depose : <strong>' + icEscAttr(fichierNom) + '</strong>. ' : '')
    + 'Ces faits alimentent automatiquement le PGC, la grille de la fiche IC (§7/§8) et les observations du CSPS. Laissez vide si non concerne.</p>'
    + (uneProposition ? '<p style="margin-bottom:10px;font-size:13px;color:#B45309;"><strong>Repere automatiquement dans le document (a verifier, rien n\\'est juge a votre place) :</strong> '
        + (proposition.presence ? 'presence d\\'amiante relevee' + (proposition.localisation ? ' — ' + icEscAttr(proposition.localisation) : '') : 'aucune presence d\\'amiante relevee dans ce document')
        + '. Relisez et corrigez avant d\\'enregistrer.</p>' : '')""",
"ouvrirFaitsAmiante fusion")

apply(
"""  openDocModal('Faits amiante' + (f.source ? ' — source : ' + icEscAttr(f.source) : ''), html, 'Enregistrer', function () {
    enregistrerFaitsAmiante(affaire, fichierNom);
  });
}""",
"""  openDocModal('Faits amiante' + (f.source ? ' — source : ' + icEscAttr(f.source) : ''), html, 'Enregistrer', function () {
    enregistrerFaitsAmiante(affaire, fichierNom, entryId);
  });
}""",
"ouvrirFaitsAmiante save callback entryId")

# 6. enregistrerFaitsAmiante : documentsLus
apply(
"""function enregistrerFaitsAmiante(affaire, fichierNom) {
  var ff = affaireFaits(affaire);
  ff.amiante = {
    presence: document.getElementById('faits-am-presence').checked,
    localisation: document.getElementById('faits-am-loc').value.trim(),
    raat_date: document.getElementById('faits-am-date').value.trim(),
    bureau: document.getElementById('faits-am-bureau').value.trim(),
    ss4_obligatoire: document.getElementById('faits-am-ss4').checked,
    fin_desamiantage: document.getElementById('faits-am-fin').value.trim(),
    source: (fichierNom ? fichierNom + ' — ' : '') + 'saisi le ' + new Date().toLocaleDateString('fr-FR')
  };""",
"""function enregistrerFaitsAmiante(affaire, fichierNom, entryId) {
  var ff = affaireFaits(affaire);
  var documentsLusAmiante = (ff.amiante && ff.amiante.documentsLus) ? ff.amiante.documentsLus.slice() : [];
  var idsAAmiante = entryId ? (Array.isArray(entryId) ? entryId : [entryId]) : [];
  idsAAmiante.forEach(function (id) { if (id && documentsLusAmiante.indexOf(id) === -1) documentsLusAmiante.push(id); });
  ff.amiante = {
    presence: document.getElementById('faits-am-presence').checked,
    localisation: document.getElementById('faits-am-loc').value.trim(),
    raat_date: document.getElementById('faits-am-date').value.trim(),
    bureau: document.getElementById('faits-am-bureau').value.trim(),
    ss4_obligatoire: document.getElementById('faits-am-ss4').checked,
    fin_desamiantage: document.getElementById('faits-am-fin').value.trim(),
    source: (fichierNom ? fichierNom + ' — ' : '') + 'saisi le ' + new Date().toLocaleDateString('fr-FR'),
    documentsLus: documentsLusAmiante
  };""",
"enregistrerFaitsAmiante documentsLus")

# 7. repererPresencePlomb : zoneHint
apply(
"""function repererPresencePlomb(texte) {""",
"""function repererPresencePlomb(texte, zoneHint) {""",
"repererPresencePlomb signature")

apply(
"""    if (label && points.indexOf(label) === -1) points.push(label + ' (' + m[1] + ' mg/cm²)');""",
"""    if (label && points.indexOf(label) === -1) points.push((zoneHint ? zoneHint + ' : ' : '') + label + ' (' + m[1] + ' mg/cm²)');""",
"repererPresencePlomb label zoneHint")

# 8. ouvrirFaitsPlombDepuisFichier : entryId + zoneHint
apply(
"""async function ouvrirFaitsPlombDepuisFichier(file) {
  var proposition = null;
  try {
    var texte = await extraireTexteFichier(file);
    if (texte && texte.replace(/\\s/g, '').length >= 30) {
      proposition = repererPresencePlomb(texte);
      var elAdr = document.getElementById('chantier-adresse');
      if (elAdr && !elAdr.value.trim()) {
        var adr = extraireAdresseDepuisDiagPlomb(texte);
        if (adr) { elAdr.value = adr; showToast('Adresse du chantier repérée dans ' + file.name + ' — à vérifier.', 'success'); }
      }
    }
  } catch (err) {
    // Document scanne/illisible : on ouvre quand meme la fiche, vide --
    // Alain peut toujours la remplir a la main en lisant le rapport lui-meme.
  }
  ouvrirFaitsPlomb(file.name, proposition);
}""",
"""async function ouvrirFaitsPlombDepuisFichier(file, entryId) {
  var proposition = null;
  try {
    var texte = await extraireTexteFichier(file);
    if (texte && texte.replace(/\\s/g, '').length >= 30) {
      proposition = repererPresencePlomb(texte, extraireZoneDepuisNomDiag(file.name));
      var elAdr = document.getElementById('chantier-adresse');
      if (elAdr && !elAdr.value.trim()) {
        var adr = extraireAdresseDepuisDiagPlomb(texte);
        if (adr) { elAdr.value = adr; showToast('Adresse du chantier repérée dans ' + file.name + ' — à vérifier.', 'success'); }
      }
    }
  } catch (err) {
    // Document scanne/illisible : on ouvre quand meme la fiche, vide --
    // Alain peut toujours la remplir a la main en lisant le rapport lui-meme.
  }
  ouvrirFaitsPlomb(file.name, proposition, entryId);
}""",
"ouvrirFaitsPlombDepuisFichier entryId+zoneHint")

# 9. ouvrirFaitsPlomb : fusion au lieu d'ecrasement conditionnel
apply(
"""function ouvrirFaitsPlomb(fichierNom, proposition) {
  var affaire = currentAffaireObj();
  if (!affaire) { showToast('Ouvrez une affaire avant de saisir ces faits', 'error'); return; }
  var f = affaireFaits(affaire).plomb;
  // La proposition reperee automatiquement (seuil 1,0 mg/cm2) ne s'applique
  // que si rien n'a encore ete valide pour cette affaire (f.source vide).
  var propUse = (proposition && !f.source) ? proposition : null;
  var presenceAff = propUse ? propUse.presence : f.presence;
  var localisationAff = (propUse && propUse.localisation) ? propUse.localisation : f.localisation;
  var html = '<p style="margin-bottom:10px;font-size:13px;color:var(--text-light);">'
    + (fichierNom ? 'Document depose : <strong>' + icEscAttr(fichierNom) + '</strong>. ' : '')
    + 'Ces faits alimentent la grille de la fiche IC (§7) et les observations du CSPS. Laissez vide si non concerne.</p>'
    + (propUse ? '<p style="margin-bottom:10px;font-size:13px;color:#B45309;"><strong>Repere automatiquement dans le rapport (seuil reglementaire 1,0 mg/cm², a verifier, rien n\\'est juge a votre place) :</strong> '
        + (propUse.presence ? 'presence de plomb relevee au-dessus du seuil' + (propUse.localisation ? ' — ' + icEscAttr(propUse.localisation) : '') : 'aucune mesure au-dessus du seuil dans ce rapport')
        + '. Relisez et corrigez avant d\\'enregistrer.</p>' : '')""",
"""function ouvrirFaitsPlomb(fichierNom, proposition, entryId) {
  var affaire = currentAffaireObj();
  if (!affaire) { showToast('Ouvrez une affaire avant de saisir ces faits', 'error'); return; }
  var f = affaireFaits(affaire).plomb;
  // 30/11 (meme correction qu'amiante) : une proposition reperee
  // automatiquement s'AJOUTE a ce qui est deja enregistre, au lieu de
  // n'etre prise en compte que si rien n'avait encore ete valide --
  // indispensable des qu'une affaire a plusieurs rapports plomb (un par
  // zone).
  var presenceAff = f.presence || (proposition ? !!proposition.presence : false);
  var localisationAff = proposition ? fusionnerLocalisationListe(f.localisation, proposition.localisation) : f.localisation;
  var uneProposition = !!proposition && (presenceAff !== !!f.presence || localisationAff !== (f.localisation || ''));
  var html = '<p style="margin-bottom:10px;font-size:13px;color:var(--text-light);">'
    + (fichierNom ? 'Document depose : <strong>' + icEscAttr(fichierNom) + '</strong>. ' : '')
    + 'Ces faits alimentent la grille de la fiche IC (§7) et les observations du CSPS. Laissez vide si non concerne.</p>'
    + (uneProposition ? '<p style="margin-bottom:10px;font-size:13px;color:#B45309;"><strong>Repere automatiquement dans le document (seuil reglementaire 1,0 mg/cm², a verifier, rien n\\'est juge a votre place) :</strong> '
        + (proposition.presence ? 'presence de plomb relevee au-dessus du seuil' + (proposition.localisation ? ' — ' + icEscAttr(proposition.localisation) : '') : 'aucune mesure au-dessus du seuil dans ce document')
        + '. Relisez et corrigez avant d\\'enregistrer.</p>' : '')""",
"ouvrirFaitsPlomb fusion")

apply(
"""  openDocModal('Faits plomb' + (f.source ? ' — source : ' + icEscAttr(f.source) : ''), html, 'Enregistrer', function () {
    enregistrerFaitsPlomb(affaire, fichierNom);
  });
}""",
"""  openDocModal('Faits plomb' + (f.source ? ' — source : ' + icEscAttr(f.source) : ''), html, 'Enregistrer', function () {
    enregistrerFaitsPlomb(affaire, fichierNom, entryId);
  });
}""",
"ouvrirFaitsPlomb save callback entryId")

# 10. enregistrerFaitsPlomb : documentsLus
apply(
"""function enregistrerFaitsPlomb(affaire, fichierNom) {
  var ff = affaireFaits(affaire);
  ff.plomb = {
    presence: document.getElementById('faits-pb-presence').checked,
    localisation: document.getElementById('faits-pb-loc').value.trim(),
    date_rapport: document.getElementById('faits-pb-date').value.trim(),
    bureau: document.getElementById('faits-pb-bureau').value.trim(),
    source: (fichierNom ? fichierNom + ' — ' : '') + 'saisi le ' + new Date().toLocaleDateString('fr-FR')
  };""",
"""function enregistrerFaitsPlomb(affaire, fichierNom, entryId) {
  var ff = affaireFaits(affaire);
  var documentsLusPlomb = (ff.plomb && ff.plomb.documentsLus) ? ff.plomb.documentsLus.slice() : [];
  var idsAPlomb = entryId ? (Array.isArray(entryId) ? entryId : [entryId]) : [];
  idsAPlomb.forEach(function (id) { if (id && documentsLusPlomb.indexOf(id) === -1) documentsLusPlomb.push(id); });
  ff.plomb = {
    presence: document.getElementById('faits-pb-presence').checked,
    localisation: document.getElementById('faits-pb-loc').value.trim(),
    date_rapport: document.getElementById('faits-pb-date').value.trim(),
    bureau: document.getElementById('faits-pb-bureau').value.trim(),
    source: (fichierNom ? fichierNom + ' — ' : '') + 'saisi le ' + new Date().toLocaleDateString('fr-FR'),
    documentsLus: documentsLusPlomb
  };""",
"enregistrerFaitsPlomb documentsLus")

# 11. relireDocumentAmianteAuto / relireDocumentPlombAuto : zoneHint + entry.id, + nouvelles fonctions relireTousDocuments*
apply(
"""async function relireDocumentAmianteAuto(entry) {
  var proposition = null;
  try {
    if (!entry || !entry.fichierPath) throw new Error('fichier absent');
    var donnee = await FichiersLocaux.lire(entry.fichierPath);
    if (!donnee) throw new Error('fichier absent');
    var blob = dataUrlVersBlob(donnee);
    var file = new File([blob], entry.fichierNom || 'document.pdf', { type: entry.fichierType || blob.type });
    var texte = await extraireTexteFichier(file);
    if (texte && texte.replace(/\\s/g, '').length >= 30) proposition = repererPresenceAmiante(texte);
  } catch (err) {
    showToast('Lecture impossible (' + (entry && (entry.fichierNom || 'document')) + ') : fiche ouverte vide', 'error');
  }
  ouvrirFaitsAmiante(entry && entry.fichierNom, proposition);
}
async function relireDocumentPlombAuto(entry) {
  var proposition = null;
  try {
    if (!entry || !entry.fichierPath) throw new Error('fichier absent');
    var donnee = await FichiersLocaux.lire(entry.fichierPath);
    if (!donnee) throw new Error('fichier absent');
    var blob = dataUrlVersBlob(donnee);
    var file = new File([blob], entry.fichierNom || 'document.pdf', { type: entry.fichierType || blob.type });
    var texte = await extraireTexteFichier(file);
    if (texte && texte.replace(/\\s/g, '').length >= 30) {
      proposition = repererPresencePlomb(texte);
      var elAdr = document.getElementById('chantier-adresse');
      if (elAdr && !elAdr.value.trim()) {
        var adr = extraireAdresseDepuisDiagPlomb(texte);
        if (adr) { elAdr.value = adr; showToast('Adresse du chantier repérée dans ' + file.name + ' — à vérifier.', 'success'); }
      }
    }
  } catch (err) {
    showToast('Lecture impossible (' + (entry && (entry.fichierNom || 'document')) + ') : fiche ouverte vide', 'error');
  }
  ouvrirFaitsPlomb(entry && entry.fichierNom, proposition);
}""",
"""async function relireDocumentAmianteAuto(entry) {
  var proposition = null;
  try {
    if (!entry || !entry.fichierPath) throw new Error('fichier absent');
    var donnee = await FichiersLocaux.lire(entry.fichierPath);
    if (!donnee) throw new Error('fichier absent');
    var blob = dataUrlVersBlob(donnee);
    var file = new File([blob], entry.fichierNom || 'document.pdf', { type: entry.fichierType || blob.type });
    var texte = await extraireTexteFichier(file);
    if (texte && texte.replace(/\\s/g, '').length >= 30) proposition = repererPresenceAmiante(texte, extraireZoneDepuisNomDiag(entry.fichierNom));
  } catch (err) {
    showToast('Lecture impossible (' + (entry && (entry.fichierNom || 'document')) + ') : fiche ouverte vide', 'error');
  }
  ouvrirFaitsAmiante(entry && entry.fichierNom, proposition, entry && entry.id);
}
// 30/11 (meme principe que relireTousDocumentsCBT/relireTousDocumentsPlans)
// : relit en un seul clic TOUS les rapports amiante pas encore incorpores
// (faits.amiante.documentsLus) et fusionne leurs propositions -- plus
// d'ecrasement par le dernier document traite (bug Chalonnes).
async function relireTousDocumentsAmiante() {
  var affaire = currentAffaireObj();
  if (!affaire) return;
  var faits = affaireFaits(affaire);
  var lus = faits.amiante.documentsLus || [];
  var rjc = affaire.rjc || [];
  var aLire = rjc.filter(function (e) { return e.docRef === 'DIAG' && /amiante/.test(normFichierClassement(e.fichierNom || e.objet || '')) && lus.indexOf(e.id) === -1; });
  if (!aLire.length) { showToast('Tous les rapports amiante sont deja relus', 'info'); return; }
  showToast('Relecture de ' + aLire.length + ' rapport(s) amiante en cours...', 'info');
  var proposition = null;
  var ids = [];
  var nomsLus = [];
  for (var i = 0; i < aLire.length; i++) {
    var entry = aLire[i];
    ids.push(entry.id);
    if (!entry.fichierPath) continue;
    try {
      var donnee = await FichiersLocaux.lire(entry.fichierPath);
      if (!donnee) continue;
      var blob = dataUrlVersBlob(donnee);
      var file = new File([blob], entry.fichierNom || 'document.pdf', { type: entry.fichierType || blob.type });
      var texte = await extraireTexteFichier(file);
      if (texte && texte.replace(/\\s/g, '').length >= 30) {
        var propDoc = repererPresenceAmiante(texte, extraireZoneDepuisNomDiag(entry.fichierNom));
        if (propDoc) {
          if (!proposition) proposition = { presence: false, localisation: '' };
          proposition.presence = proposition.presence || propDoc.presence;
          proposition.localisation = fusionnerLocalisationListe(proposition.localisation, propDoc.localisation);
        }
        nomsLus.push(entry.fichierNom);
      }
    } catch (err) { /* document illisible : ignore, reste dans la liste des non-lus */ }
  }
  var libelle = nomsLus.length ? (nomsLus.length + ' rapport(s) amiante relu(s) : ' + nomsLus.join(', ')) : (aLire.length + ' rapport(s) amiante');
  ouvrirFaitsAmiante(libelle, proposition, ids);
}
async function relireDocumentPlombAuto(entry) {
  var proposition = null;
  try {
    if (!entry || !entry.fichierPath) throw new Error('fichier absent');
    var donnee = await FichiersLocaux.lire(entry.fichierPath);
    if (!donnee) throw new Error('fichier absent');
    var blob = dataUrlVersBlob(donnee);
    var file = new File([blob], entry.fichierNom || 'document.pdf', { type: entry.fichierType || blob.type });
    var texte = await extraireTexteFichier(file);
    if (texte && texte.replace(/\\s/g, '').length >= 30) {
      proposition = repererPresencePlomb(texte, extraireZoneDepuisNomDiag(entry.fichierNom));
      var elAdr = document.getElementById('chantier-adresse');
      if (elAdr && !elAdr.value.trim()) {
        var adr = extraireAdresseDepuisDiagPlomb(texte);
        if (adr) { elAdr.value = adr; showToast('Adresse du chantier repérée dans ' + file.name + ' — à vérifier.', 'success'); }
      }
    }
  } catch (err) {
    showToast('Lecture impossible (' + (entry && (entry.fichierNom || 'document')) + ') : fiche ouverte vide', 'error');
  }
  ouvrirFaitsPlomb(entry && entry.fichierNom, proposition, entry && entry.id);
}
// 30/11 (meme principe que relireTousDocumentsAmiante ci-dessus, applique
// au plomb).
async function relireTousDocumentsPlomb() {
  var affaire = currentAffaireObj();
  if (!affaire) return;
  var faits = affaireFaits(affaire);
  var lus = faits.plomb.documentsLus || [];
  var rjc = affaire.rjc || [];
  var aLire = rjc.filter(function (e) { return e.docRef === 'DIAG' && /plomb|crep/.test(normFichierClassement(e.fichierNom || e.objet || '')) && lus.indexOf(e.id) === -1; });
  if (!aLire.length) { showToast('Tous les rapports plomb sont deja relus', 'info'); return; }
  showToast('Relecture de ' + aLire.length + ' rapport(s) plomb en cours...', 'info');
  var proposition = null;
  var ids = [];
  var nomsLus = [];
  for (var i = 0; i < aLire.length; i++) {
    var entry = aLire[i];
    ids.push(entry.id);
    if (!entry.fichierPath) continue;
    try {
      var donnee = await FichiersLocaux.lire(entry.fichierPath);
      if (!donnee) continue;
      var blob = dataUrlVersBlob(donnee);
      var file = new File([blob], entry.fichierNom || 'document.pdf', { type: entry.fichierType || blob.type });
      var texte = await extraireTexteFichier(file);
      if (texte && texte.replace(/\\s/g, '').length >= 30) {
        var propDocP = repererPresencePlomb(texte, extraireZoneDepuisNomDiag(entry.fichierNom));
        if (propDocP) {
          if (!proposition) proposition = { presence: false, localisation: '' };
          proposition.presence = proposition.presence || propDocP.presence;
          proposition.localisation = fusionnerLocalisationListe(proposition.localisation, propDocP.localisation);
        }
        var elAdr2 = document.getElementById('chantier-adresse');
        if (elAdr2 && !elAdr2.value.trim()) {
          var adr2 = extraireAdresseDepuisDiagPlomb(texte);
          if (adr2) { elAdr2.value = adr2; showToast('Adresse du chantier repérée dans ' + entry.fichierNom + ' — à vérifier.', 'success'); }
        }
        nomsLus.push(entry.fichierNom);
      }
    } catch (err) { /* document illisible : ignore, reste dans la liste des non-lus */ }
  }
  var libelle = nomsLus.length ? (nomsLus.length + ' rapport(s) plomb relu(s) : ' + nomsLus.join(', ')) : (aLire.length + ' rapport(s) plomb');
  ouvrirFaitsPlomb(libelle, proposition, ids);
}""",
"relireDocumentAmianteAuto/PlombAuto zoneHint + nouvelles relireTousDocuments*")

# 12. deposit call site : passer created.id
apply(
"""        if (/plomb|crep/.test(nomDiagNorm)) ouvrirFaitsPlombDepuisFichier(file);
        else ouvrirFaitsAmianteDepuisFichier(file);""",
"""        if (/plomb|crep/.test(nomDiagNorm)) ouvrirFaitsPlombDepuisFichier(file, created && created.id);
        else ouvrirFaitsAmianteDepuisFichier(file, created && created.id);""",
"deposerPieceDossier DIAG entryId")

with io.open(path, 'w', encoding='utf-8') as f:
    f.write(content)
print("Patch applique avec succes.")
