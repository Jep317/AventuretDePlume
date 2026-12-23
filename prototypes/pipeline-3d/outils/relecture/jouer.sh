#!/bin/bash
# Joue les robots de voies.txt sous l'espion (espion.cjs) : ce qu'ils voient sert à la page de relecture.
# Usage, depuis prototypes/pipeline-3d : outils/relecture/jouer.sh <dossier> [voie…]   (toutes les voies si aucune ; 3 à la fois)
# PAREIL=n : n robots à la fois. SUITE=1 : saute les voies déjà jouées jusqu'au bout.
D=$(realpath -m "$1"); shift; mkdir -p "$D/journaux"; ICI=$(cd "$(dirname "$0")" && pwd)
# Les robots ouvrent dist-<page>/, une page construite d'un seul tenant : ici, celles du lien (apercus/prologue) suffisent.
for d in $(grep -oh "dist-[a-z][a-z-]*" outils/jouer-*.cjs | sort -u); do [ -e "$d" ] || { ln -s apercus/prologue "$d"; LIENS="$LIENS $d"; }; done
trap '[ -n "$LIENS" ] && rm -f $LIENS' EXIT
export RELECTURE=$D CHROMIUM=${CHROMIUM:-/opt/pw-browsers/chromium} ICI
une() {
  IFS='|' read -r v c h <<< "$1"
  [ -n "$SUITE" ] && grep -q "^OK $v " "$RELECTURE/resultats.txt" 2>/dev/null && exit 0
  rm -rf "$RELECTURE/$v.jsonl" "$RELECTURE/images/$v"
  export HEROS=${h:-${HEROS:-plume}} RELECTURE_VOIE=$v NODE_OPTIONS="--require $ICI/espion.cjs"
  t=$(date +%s); timeout 5400 node outils/$c --captures /tmp/relecture-$v > "$RELECTURE/journaux/$v.log" 2>&1; r=$?
  echo "$([ $r = 0 ] && echo OK || echo "ECHEC($r)") $v $(( $(date +%s) - t )) s" >> "$RELECTURE/resultats.txt"
}
export -f une
{ if [ $# = 0 ]; then cat "$ICI/voies.txt"; else for v in "$@"; do grep "^$v|" "$ICI/voies.txt"; done; fi; } | tr '\n' '\0' | xargs -0 -P${PAREIL:-3} -I{} bash -c 'une "$1"' _ {}
