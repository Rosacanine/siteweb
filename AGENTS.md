# Instructions pour les agents (Rosacanine, site statique)

Lire d'abord [`README.md`](README.md). Site statique (HTML, CSS, JS sans build), une seule page `index.html`, contenu dans `content/*.json` chargé par `fetch`, édité surtout par Pages CMS (`.pages.yml`). Tests : `node --test test/` (à lancer avant chaque commit). Serveur local : `python3 serve.py [port]`.

## Règles du projet

- **Aucun tiret long** (cadratin ou demi-cadratin) dans le site : un test le vérifie. Utiliser `-`.
- **Ne pas modifier un texte du site sans le signaler** (fichier et ligne).
- **Ne jamais supprimer `CNAME`** (domaine rosacanine.fr). Aucune dépendance, aucun build : JavaScript simple, KISS, lisible par un non-spécialiste. Google Analytics et le lecteur audio maison restent.
- Commits : `[type] titre` avec type parmi feat, fix, test, docs, refacto, build, style, ci ; titre en minuscules, 50 caractères au maximum, sans préfixe Jira. Un changement de droit d'exécution va dans son propre commit `[ci]`.
- Ne pas pousser sur `main` ni toucher à `Rosacanine/siteweb` sans demande explicite : passer par une branche et une PR. L'essai du CMS se fait sur une copie (`Kmouille/siteweb`), jamais en production.

## Pièges rencontrés

**Fichiers**
- `index.html` et `style/home.css` ont des fins de ligne **CRLF**. Un script qui les réécrit en LF change tout le fichier dans le diff : ouvrir avec `newline=''` et conserver `\r\n`.
- Les JSON n'acceptent ni commentaire ni virgule finale. Les chemins n'ont **pas de `/` au début** (`images/...`, `media/...`) : sinon le site casse hors du domaine racine (copie de test sous `/siteweb/`).
- Une image affichée doit être en WebP et peser moins de 400 Ko (test). `scripts/convert_image.py` demande Pillow (`uv run --with pillow python ...` si `pip` manque).

**Pages CMS**
- Chaque Save est un **commit sur la branche** : `git pull --rebase` avant de pousser.
- Le CMS réécrit tout le fichier JSON : retrait du retour à la ligne final, champs vides non écrits (d'où `alt` facultatif). Il réécrit aussi les chemins avec `/` si `output` en a un : garder `output: images/photos` et `media/music` sans `/`.
- Une liste racine de chaînes n'est pas gérée proprement : `photos.json` est une liste d'objets `{src, alt}`.
- Envoyer un fichier ne le montre pas : il faut aussi l'ajouter à la liste (photos, morceaux).
- Pas de validateur hors ligne : vérifier `.pages.yml` avec un parseur YAML et l'essai sur la copie.

**Lecteur (`js/player.js`)**
- Changer `audio.src` annule l'événement `pause` en attente : `showAlbum` appelle donc `audio.pause()` puis `showPlayState(false)` à la main.
- La barre de position exige les requêtes HTTP Range : utiliser `serve.py`, pas `python -m http.server`.
- Le bloc `.sticky-player` (colonne de droite, ordinateur) tient dans la fenêtre : `max-height`, pochette qui rétrécit avec la hauteur (`clamp` dans `.player .cover`) et seule la liste des morceaux défile. Ne pas retirer ces limites, sinon les logos des plateformes sortent de l'écran. Si on change la taille d'un bloc du lecteur ou des plateformes, recalculer le `580px`.

**Tests dans un navigateur**
- `scroll-behavior: smooth` fait rater un clic juste après un défilement : utiliser `behavior: 'instant'`.
- Pour les captures et clics réels : Chrome sans interface avec le protocole DevTools (`--headless=new --remote-debugging-port`), pas de `pip` disponible.

**Vidéos (`js/youtube.js`)**
- `videos.json` est une liste d'objets `{url, thumbnail}` (pas de liste de chaînes, voir plus haut). Les vignettes sont construites par le script : ne pas remettre de HTML en dur dans `index.html`.
- Un navigateur affiche une image même si le serveur répond 404. YouTube répond pour une vignette absente (`maxresdefault`) par une image de 120 px : l'événement `error` ne suffit pas, d'où le contrôle de `naturalWidth` au `load`.
- La classe `from-youtube` rogne les bandes noires des vignettes 4/3 de YouTube. Les vignettes du site gardent `height: auto` (aspect d'origine).

**Concerts**
- `concerts.json` peut être vide (`[]`) : le site affiche alors "Aucun concert annoncé". Les concerts passés vont dans `concerts-archive.json` par `scripts/archive_concerts.py`.

## Anciennes adresses

`epk.html` et `musique.html` sont des redirections vers `#photos` et `#musique` : les garder tant que des liens externes existent.
