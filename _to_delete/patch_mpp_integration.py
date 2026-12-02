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

# 1. Charger le lecteur MPP (fichier local lib/mpp-reader.js, meme
# emplacement que pizzip.js/docxtemplater.js).
apply(
"""<script src="lib/pizzip.js"></script>""",
"""<script src="lib/mpp-reader.js"></script>
<script src="lib/pizzip.js"></script>""",
"script lib/mpp-reader.js")

# 2. accept .mpp sur le depot manuel par type PLAN
apply(
"""<input type="file" id="piece-input-PLAN" accept=".pdf,.docx" style="display:none;" multiple onchange="handlePieceUpload(event,'PLAN')">""",
"""<input type="file" id="piece-input-PLAN" accept=".pdf,.docx,.mpp" style="display:none;" multiple onchange="handlePieceUpload(event,'PLAN')">""",
"accept piece-input-PLAN")

# 3. Note du type PLAN : mentionner le .mpp
apply(
"""{ ref: 'PLAN', title: 'Plannings (entreprises)', icon: '&#128197;', note: 'Deposez le planning de phasage (Gantt) — alertes mots-cles + chevauchements de dates par lot calcules au depot, pour la fiche IC (pas d\\'IA)' },""",
"""{ ref: 'PLAN', title: 'Plannings (entreprises)', icon: '&#128197;', note: 'Deposez le planning de phasage (Gantt), en PDF ou directement en .mpp (MS Project) — alertes mots-cles + chevauchements de dates par lot calcules au depot, pour la fiche IC (pas d\\'IA)' },""",
"note PLAN mentionne .mpp")

with io.open(path, 'w', encoding='utf-8') as f:
    f.write(content)
print("Patch 1/2 (script + accept + note) applique.")
