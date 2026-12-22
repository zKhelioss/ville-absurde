# Écrire des épisodes
Un épisode = un fichier `episodes/NN-nom.json` (numéro suivant, minuscules, chiffres et tirets, sans accent). Ne jamais modifier un fichier existant. `reserve/` contient d'anciens épisodes trop semblables entre eux : ne pas les reprendre.

## Le ton
- Première phrase : « Dans cette ville, … » avec une règle ou une bizarrerie absurde et inoffensive. Récit au présent, à « tu », phrases courtes, pince-sans-rire. Accroche dès la première seconde.
- 12 à 15 lignes, environ 115 à 135 mots au total, pour 38 à 50 s. Nombres en toutes lettres, français correct avec accents. Accords neutres pour « tu » (éviter « tu es fatigué »).
- Tout public : pas de violence, sexe, drogue, politique réelle, religion, moquerie d'un groupe, personne réelle, marque, ni conseil dangereux à imiter.
- **Jamais deux fois la même trame.** Lire d'abord les titres et les textes de tous les épisodes. Varier : suspense, tendresse, pouvoir, petit détail du quotidien, grande idée, amitié, mystère, administration, objet perdu… Interdit : victime d'hier, menottes, prison, police (déjà fait par `01-bailler`).
- Sur une série : chaque épisode a un héros, un lieu principal, une ambiance et une chute différents des deux précédents. La chute surprend, elle ne répète pas la règle.
- `legende` : une question courte qui donne envie de commenter, un emoji. `hashtags` : `#histoire #animation #3d #absurde #danscetteville`.

## La mise en scène
Modèles à lire en entier : `episodes/02-minuit.json` à `08-mentir.json`. Reprendre leurs réglages qui marchent (positions, `vers`, `d`) et les combiner autrement.
- `python moteur/valider.py liste` donne tous les noms permis (lieux, caméras, actions, personnages…).
- `mot` = rang du mot (à partir de 0) où le plan commence, ou `"fin"` pour la pause après la phrase. 18 à 24 plans, un toutes les 1,5 à 2,5 s, jamais le même cadrage deux fois de suite.
- Plan `scene` : `lieu`, `cam`, `qui` : `[{q, p:[x, z, rotation], a, bulle, va:[x, z], pose}]`, `foule` : `{n, forme, a, z}`, `d` (distance, 5 à 9). `vers` : `[x, hauteur, z]`, point visé, `[0, 1.95, 0]` par défaut.
- L'image est étroite (vertical) : à `d` = 6, seul x entre -1,2 et 1,2 est visible. Deux personnages côte à côte : x = -0,75 et 0,75, `d` = 7 ou 8. Se regarder de profil : `cam` `profil`, p = [0, -0,8, 0,3] et [0, 0,8, 2,8].
- `gros` : un seul personnage en [0, 0, 0]. Pour les petits (`roi`, `maitresse`, `enfant`, `enfant2`) `vers` = [0, 1.05, 0], pour `mamie` [0, 1.7, 0].
- `epaule` : premier personnage de dos en [-0,7, 1,5, 3,1], l'autre en [0,2, -1, 0].
- `foule` en `cercle` seulement avec `haut` ou `plongee`, sinon elle cache le sujet : utiliser `fond`.
- Lieux : `entree` = porte vue de l'intérieur (`porte` [0, 1] l'ouvre), `mairie` a un bureau en z = -2,6, `classe` a des tables en z = 1,3 et 4,1, `plage` a la mer à partir de z = -8.
- N'annoncer dans le texte que ce qui peut être montré. Objets : `cle`, `lampe`, `ballon`, `pigeon`, `caisse`, `socle`, `telephone`, `lettre`, `tableau` (en classe). `bulle` : 17 caractères au plus.

## Vérifier et envoyer
`python moteur/valider.py NOM...` doit répondre OK partout. Ne créer ni voix ni vidéo, ne toucher à aucun autre fichier : pousser la branche `claude/...`, GitHub contrôle, crée les voix et ajoute les épisodes tout seul.
