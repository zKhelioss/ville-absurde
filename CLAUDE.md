# Écrire un épisode
Copier la structure d'un fichier de `episodes/` (numéro suivant, ex. `09-siffler.json`). Ne jamais modifier un épisode présent dans `publies.json`.
- Règle absurde et inoffensive, 12 à 15 lignes, 40 à 48 s, phrases courtes au présent, « tu ». Humour pince-sans-rire, tout public, aucune personne réelle ni marque.
- Trame : règle, victime d'hier, peine, ce matin, tu craques, alarme, police, chef, **chute propre à cet épisode**, nouvelle règle.
- `plans[].mot` : rang du mot (à partir de 0) où le plan commence, ou `"fin"` pour la pause après la phrase (`pause` d'environ 1 s). Un nouveau plan toutes les 1,5 à 2,5 s.
- Plans disponibles : objet `PLANS` de `moteur/scene.js` ; actions : objet `ACT` ; personnages : objet `WHO`.
- `panneau` : `{"mot": "LIGNE1|LIGNE2"}` ou un visage (`yeux`, `bouche`, `plus`).
Vérifier : `python moteur/voix.py NOM`, `python moteur/son.py NOM`, `node moteur/rendu.mjs images NOM`, puis regarder chaque image de `travail/NOM/images`.
