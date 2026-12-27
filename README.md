# Ville absurde : vidéos TikTok automatiques

Chaque jour, GitHub prend le prochain fichier de `episodes/`, fabrique la vidéo (voix, 3D, son, sous-titres) et l'envoie sur TikTok via Buffer. Le PC peut rester éteint.

## Mise en route
1. **Buffer** : crée un compte gratuit sur buffer.com et connecte ton compte TikTok.
2. **Clé** : sur publish.buffer.com/settings/api, crée une clé API avec les droits de lecture du compte, de publication, `assets:read` et `assets:write`.
3. **GitHub** : Settings > Secrets and variables > Actions > *New repository secret*, nom `BUFFER_API_KEY`, valeur : ta clé. Ne la colle nulle part ailleurs.
4. **Test sans publier** : Actions > Vidéo du jour > Run workflow. Télécharge la vidéo en bas de la page du résultat.
5. **Test avec publication** : relance en cochant « Publier sur TikTok », puis vérifie la vidéo sur TikTok.
6. **Activer le quotidien** : même page que les secrets, onglet *Variables*, crée `PUBLICATION_ACTIVE` = `oui`. Mets `non` pour tout arrêter.

L'heure se règle dans `.github/workflows/publier.yml` (`cron`, en heure UTC). `publies.json` garde la liste des vidéos déjà envoyées.
Chaque dimanche, une tâche Claude en ligne écrit 7 nouvelles histoires sur une branche `claude/...`. Le contrôle « Nouveaux épisodes » les vérifie, crée les voix et les ajoute. En cas de souci, une « issue » te prévient. Pour gérer cette tâche : claude.ai/code/routines.
Quand il ne reste que 2 épisodes, une « issue » GitHub te prévient.

## Instagram et YouTube
Relie **un seul** compte Instagram (professionnel) et **une seule** chaîne YouTube dans Buffer : dès la vidéo suivante, elle y part aussi, juste après TikTok. Pour arrêter un réseau, retire-le de Buffer. L'offre gratuite de Buffer accepte 3 comptes.
