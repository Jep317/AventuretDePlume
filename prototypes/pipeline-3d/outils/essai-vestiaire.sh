#!/bin/bash
# La boucle de travail d'un objet du vestiaire. Usage (depuis prototypes/pipeline-3d) :
#   outils/essai-vestiaire.sh fabriquer cap,cape              fabrique (4 à la fois) et dit ce qui cloche
#   outils/essai-vestiaire.sh mouvements cap,cape boots …     contrôle les mouvements, une tenue par mot (3 à la fois)
#   outils/essai-vestiaire.sh planche cases.json image.jpg    met les objets à côté de la page d'essai et prend la planche
# Variables : PERSO (plume), PAGES (/tmp/essai : le dossier de la page vestiaire.html, construite au besoin),
#             PYTHON (~/bpyenv/bin/python, où bpy est installé), CHROMIUM.
set -u
export PERSO=${PERSO:-plume} PYTHON=${PYTHON:-$HOME/bpyenv/bin/python} CHROMIUM=${CHROMIUM:-/opt/pw-browsers/chromium}
PAGES=${PAGES:-/tmp/essai}
export JOURNAL=${TMPDIR:-/tmp}/vestiaire-journal
mkdir -p "$JOURNAL"
quoi=$1; shift
case $quoi in
  fabriquer)
    tr ',' '\n' <<< "$1" | xargs -P 4 -I{} sh -c '"$PYTHON" atelier/fabriquer.py vestiaire {} "$PERSO" > "$JOURNAL/{}.log" 2>&1 && echo "ok {}" || { echo "ÉCHEC {}"; tail -5 "$JOURNAL/{}.log"; }; grep -hE "retiré|recouverte|soudée" "$JOURNAL/{}.log"' ;;
  mouvements)
    printf '%s\n' "$@" | xargs -P 3 -I{} sh -c 'npx tsx outils/personnage.ts "$PERSO" "$(echo {} | sed "s/[^,]*/vestiaire\/&/g")" --bref > "$JOURNAL/mvt-{}.log" 2>&1; echo "== {}"; grep -E "DÉFAUTS|essais propres|Error" "$JOURNAL/mvt-{}.log"' ;;
  planche)
    [ -f "$PAGES/vestiaire.html" ] || { PAGE=vestiaire npx vite build > "$JOURNAL/page.log" 2>&1; mkdir -p "$PAGES"; cp dist-vestiaire/vestiaire.html "$PAGES/"; }
    npx tsx outils/vestiaire.ts "$PAGES" "$PERSO" && node outils/planche-vestiaire.cjs "$PAGES" "$2" "$1" ;;
  *) sed -n '2,8p' "$0" ;;
esac
