#!/bin/bash
# Met à jour la page de relecture. Depuis prototypes/pipeline-3d (npm ci fait), sur la branche du ★ une fois le lot réuni :
#   outils/relecture/maj.sh [voie…]       refait la page ; rejoue d'abord ces voies de voies.txt (images, phrases vues en jeu)
#   -> écrit à la fin l'appel à publish_files : slug et liste des seuls fichiers changés. Publier, PUIS :
#   outils/relecture/maj.sh --ranger      garde les relevés et la liste de ce qui est en ligne dans le partage
# Un texte, une voix, un son : sans voie, moins d'une minute. Une image ou une mise en scène changée : les voies du tableau.
set -e
P=${RELECTURE_PARTAGE:-/mnt/project-files/plume/relecture}/ T=${RELECTURE_DOSSIER:-$HOME/relecture}
SLUG=85826dcd-f079-49f9-8449-30b7beaac383
empreintes() { (cd "$T/site" && find . -type f -printf '%P\n' | sort | xargs -d '\n' sha256sum | sed 's/  /|/'); }
if [ "$1" = --ranger ]; then
  # Un autre fil a pu ranger entre-temps : on repart de ses relevés, et l'on n'y pose que les voies rejouées ici.
  mkdir -p "$T/autre" && tar xf "$P"releves.tar -C "$T/autre"
  for v in $(cat "$T/rejouees.txt" 2>/dev/null); do mkdir -p "$T/autre/images/$v"; cp "$T/releves/$v.jsonl" "$T/autre/"; cp -r "$T/releves/images/$v/." "$T/autre/images/$v/"; done
  tar cf "$T/releves.tar" -C "$T/autre" . && cp "$T/releves.tar" "$P"releves.tar
  empreintes > "$P"en-ligne.txt; : > "$T/rejouees.txt"
  echo "Rangé dans $P"; exit
fi
mkdir -p "$T/releves" "$T/site"
[ -n "$(ls "$T/releves")" ] || tar xf "$P"releves.tar -C "$T/releves"
if [ $# -gt 0 ]; then
  : > "$T/releves/resultats.txt"
  outils/relecture/jouer.sh "$T/releves" "$@"
  cat "$T/releves/resultats.txt"; echo "$@" >> "$T/rejouees.txt"
fi
npx tsx outils/relecture/fabriquer.ts "$T/releves" "$T/site"
empreintes > "$T/ici.txt"
echo; echo "À PUBLIER avec publish_files, slug $SLUG, base_version = celle de get_artifact :"
comm -13 <(sort "$P"en-ligne.txt) <(sort "$T/ici.txt") | cut -d'|' -f2 | while read -r f; do echo "{\"as\":\"$f\",\"path\":\"$T/site/$f\"},"; done
comm -23 <(cut -d'|' -f2 "$P"en-ligne.txt | sort) <(cut -d'|' -f2 "$T/ici.txt" | sort) | sed 's/^/à retirer (remove) : /'
echo "puis : outils/relecture/maj.sh --ranger"
