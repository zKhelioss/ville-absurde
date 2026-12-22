# Écrire un épisode
Copier la structure d'un fichier de `episodes/` (numéro suivant, ex. `09-siffler.json`). Ne jamais modifier un épisode présent dans `publies.json`.
- Règle absurde et inoffensive, 12 à 15 lignes, 40 à 48 s, phrases courtes au présent, « tu ». Humour pince-sans-rire, tout public, aucune personne réelle ni marque.
- Toujours « Dans cette ville… » et un récit à « tu ». **Jamais deux épisodes avec la même trame** : varier l'intrigue (suspense, tendresse, pouvoir, petit détail, grande idée), les lieux, le héros, les seconds rôles, la chute. La trame victime / prison / police est déjà prise par `01-bailler`. `reserve/` contient d'anciens épisodes sur cette trame : ne pas les remettre dans `episodes/`.
- Plan libre `scene` : `lieu` (`LIEUX`), `cam` (`CAMS`), `qui` (`WHO`, `PERSOS`), `foule` (`FORMES`), accessoires (`cle`, `lampe`, `ballon`, `pigeon`, `socle`…). Gros plan `objet` : `telephone` ou `lettre`. `heros` : `HEROS`. `ambiance` : `AMB` dans `moteur/son.py`. Changer de cadrage à chaque plan.
- `plans[].mot` : rang du mot (à partir de 0) où le plan commence, ou `"fin"` pour la pause après la phrase (`pause` d'environ 1 s). Un nouveau plan toutes les 1,5 à 2,5 s.
- Plans disponibles : objet `PLANS` de `moteur/scene.js` ; actions : objet `ACT` ; personnages : objet `WHO`.
- `panneau` : `{"mot": "LIGNE1|LIGNE2"}` ou un visage (`yeux`, `bouche`, `plus`).
Vérifier : `python moteur/voix.py NOM`, `python moteur/son.py NOM`, `node moteur/rendu.mjs images NOM`, puis regarder chaque image de `travail/NOM/images`.
