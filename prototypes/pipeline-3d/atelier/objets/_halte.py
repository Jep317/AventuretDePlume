# Repères de la halte de la rive est (lot RE de la rive est, 21/12), communs à ses objets et à la page
# (src/halte-relief.ts reprend les mêmes nombres). Le « _ » : ce n'est pas un objet, `fabriquer.py tout` le saute.
# Repère du lieu : la voie du petit train arrive de l'ouest (-x, depuis le pont du moulin) le long de x, son axe
# en z = -0,45 (VOIE_Z de pont.py) ; elle finit au butoir en x = BUTOIR. Le quai de bois est au NORD de la voie
# (-z), entre la voie et la montagne : on y attend face à la voie, la montagne du Grand Sapin dans le dos ; la
# caméra regarde depuis le sud (+z). Le sol de la clairière est en y = 0.
QUAI_H = 0.32                       # dessus du quai (le plancher de la voiture du petit train)
QUAI_X = (-5.0, 1.0)                # le quai le long de la voie
QUAI_Z = (-2.6, -1.0)               # du fond (nord) au bord, côté voie
BUTOIR = 1.5                        # le bout des rails
