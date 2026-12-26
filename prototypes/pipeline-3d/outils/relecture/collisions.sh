#!/bin/bash
# Contrôle les collisions au pas fin (collisions.cjs, src/sonde.ts) et les filme : l'onglet « Collisions » de la page de relecture.
# Usage, depuis prototypes/pipeline-3d : outils/relecture/collisions.sh <relevés> [voie…]   (toutes les voies de voies.txt si aucune)
# Une voie rejouée remplace la sienne dans <relevés>/collisions (l'ancienne reste si le robot échoue). Les voies d'une autre mascotte que Plume ne se jouent qu'avec MASCOTTE=<id>, une fois l'accord de Jérémie donné pour elle (24/12).
# SUITE=1 : seulement celles qui n'ont jamais été jouées.
D=$(realpath -m "$1")/collisions; shift; mkdir -p "$D" /tmp/collisions; ICI=$(cd "$(dirname "$0")" && pwd)
for d in $(grep -oh "dist-[a-z][a-z-]*" outils/jouer-*.cjs | sort -u); do [ -e "$d" ] || { ln -s apercus/prologue "$d"; LIENS="$LIENS $d"; }; done
trap '[ -n "$LIENS" ] && rm -f $LIENS' EXIT
export COLLISIONS=$D CHROMIUM=${CHROMIUM:-/opt/pw-browsers/chromium} ICI
une() {
  IFS='|' read -r v c h <<< "$1"
  [ -n "$h" ] && [ "$h" != plume ] && [ "$h" != "$MASCOTTE" ] && { echo "SAUTE $v : la mascotte $h attend l'accord de Jérémie (MASCOTTE=$h)"; exit 0; }
  [ -n "$SUITE" ] && [ -d "$COLLISIONS/$v" ] && exit 0
  rm -rf "/tmp/collisions/avant-$v"; [ -d "$COLLISIONS/$v" ] && mv "$COLLISIONS/$v" "/tmp/collisions/avant-$v"
  t=$(date +%s)
  # Un geste raté arrête un robot (la cloche des grottes) : deux essais, le second garde ce que le premier a vu.
  for essai in 1 2; do
    mkdir -p "$COLLISIONS/$v"
    HEROS=${h:-${HEROS:-plume}} RELECTURE_VOIE=$v NODE_OPTIONS="--require $ICI/collisions.cjs" timeout ${LIMITE:-1800} node outils/$c --captures /tmp/collisions/$v > "/tmp/collisions/$v.log" 2>&1; r=$?
    [ $r = 0 ] || [ $r = 124 ] && break          # arrêté par la limite de temps : un second essai n'irait pas plus loin
  done
  [ -d "$COLLISIONS/$v/films" ] && python3 "$ICI/films.py" "$COLLISIONS/$v/films"
  # Un robot arrêté en route n'a pas tout vu : le contrôle d'avant, s'il allait au bout, reste.
  if [ $r != 0 ]; then
    touch "$COLLISIONS/$v/incomplet"
    [ -d "/tmp/collisions/avant-$v" ] && [ ! -e "/tmp/collisions/avant-$v/incomplet" ] && rm -rf "$COLLISIONS/$v" && mv "/tmp/collisions/avant-$v" "$COLLISIONS/$v"
  fi
  echo "$([ $r = 0 ] && echo OK || echo "ECHEC($r)") $v $(( $(date +%s) - t )) s"
}
export -f une
{ if [ $# = 0 ]; then cat "$ICI/voies.txt"; else for v in "$@"; do grep "^$v|" "$ICI/voies.txt"; done; fi; } | tr '\n' '\0' | xargs -0 -P${PAREIL:-3} -I{} bash -c 'une "$1"' _ {}
