# Les icônes du jeu (src/icones/icones.woff2) : les dessins Twemoji des seuls signes que le jeu écrit, pour qu'ils soient
# les mêmes sur tous les téléphones. Un nouveau signe : l'ajouter à SIGNES, relancer, recopier la ligne unicode-range
# affichée dans src/interface.css.
#   npm pack twemoji-colr-font@15.0.3 && tar xzf twemoji-colr-font-*.tgz    (dans un dossier à part)
#   pip install fonttools brotli && python3 outils/icones.py <dossier>/package/twemoji.woff2
import sys
from fontTools import subset
from fontTools.ttLib import TTFont

SIGNES = '💡🔄✉🌙🏷📬☀📅🔊🌱⛵💧💬🎨🧭🌉🏝🗺🎩🚂👣🏡🍎📖🎭💛✏📜🪵🌊🌿🧺🌲🕯🦫🔔🚪👀📱⏰🏠🎵🎫⏭'
police = TTFont(sys.argv[1])
options = subset.Options(layout_features=['*'], notdef_outline=False, drop_tables=['FFTM'])
s = subset.Subsetter(options)
s.populate(unicodes=[ord(c) for c in SIGNES] + [0xFE0F])
s.subset(police)
police.flavor = 'woff2'
police.save('src/icones/icones.woff2')
print('unicode-range: ' + ', '.join(f'U+{ord(c):X}' for c in SIGNES) + ', U+FE0F;')
