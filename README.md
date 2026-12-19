# Site de Rosacanine

https://rosacanine.fr : site statique (HTML, CSS, JavaScript), sans build, publié par GitHub Pages depuis la branche `main`.

## 1. Modifier le contenu

**Le plus simple :** les formulaires Pages CMS (https://app.pagescms.org), expliqués dans [`docs/guide-editeur.md`](docs/guide-editeur.md). Ils sont décrits dans `.pages.yml`.

**À la main :** tout le contenu est dans `content/*.json`. Règles JSON : guillemets droits `"`, une virgule à la fin de chaque ligne **sauf la dernière**. Contrôle après modification : `node --test test/`.

| Fichier | Contenu |
| --- | --- |
| `content/concerts.json` | Concerts à venir (et récents). Le site classe "à venir" et "passés" seul, avec la date du jour. |
| `content/concerts-archive.json` | Concerts passés rangés (même format). Le site lit les deux fichiers. |
| `content/bio.json` | `short` (toujours visible) et `more` (suite). Un retour à la ligne (`\n`) = un paragraphe. Écrire `RosaCanine` sans mise en forme : le C rose est ajouté. |
| `content/photos.json` | Photos du carrousel, dans l'ordre. |
| `content/player.json` | Albums et morceaux du lecteur. |
| `content/videos.json` | Vidéos YouTube, dans l'ordre d'affichage. |

Un concert : `{ "date": "2026-12-12", "venue": "Festival Panissal", "city": "La Salvetat Peyralès (12)" },`
(`date` au format AAAA-MM-JJ, `endDate` facultatif pour une résidence, `city` peut être `""`).

Affichage des concerts passés : les plus récents sont toujours visibles (ceux des **3 derniers mois**, **5 au maximum**), les autres sont derrière le bouton **+**. Pour changer : `RECENT_MONTHS` et `RECENT_MAX` en haut de `js/concerts.js`.

Une photo : `{ "src": "images/photos/rc-e.webp", "alt": "" },` (déposer d'abord le fichier dans `images/photos/`).

Une vidéo : `{ "url": "https://youtu.be/xeBsfkXbw5A" },` (tous les formats de lien YouTube sont reconnus). `thumbnail` est facultatif : une image du site (`"images/photos/video-1.webp"`) à la place de la vignette YouTube. Sans vignette du site, l'image vient de `i.ytimg.com` (YouTube) dès l'affichage de la page.

Un album du lecteur (`active`, en haut du fichier, est l'`id` de l'album affiché à l'ouverture) :

```json
{ "id": "une-place", "title": "Une place", "cover": "images/photos/pochette-une-place.webp",
  "tracks": [ { "title": "Réponds-moi", "file": "media/music/reponds-moi.mp3" } ] }
```

Les morceaux sont dans l'ordre d'écoute. MP3 dans `media/music/`, noms en minuscules sans espace ni accent. Avec plusieurs albums, des points apparaissent sous la pochette.

**Archiver les concerts passés** (de temps en temps, en local, après `git pull`) :

```bash
python3 scripts/archive_concerts.py --simuler   # voir ce qui serait déplacé
python3 scripts/archive_concerts.py             # déplacer et trier
node --test test/                               # contrôler, puis commit et push
```

Option `--avant 2027-01-01` pour choisir la date limite.

**Liens des plateformes** (sous le lecteur) : dans `index.html`, bloc `<nav class="plateformes">`, un `<li>` par plateforme.

**Images** : réduire d'abord avec `python3 scripts/convert_image.py photo.jpg images/photos/nom.webp 1600` (WebP, moins de 300 Ko, nécessite `pip install pillow`). Originaux haute définition dans `images/hd/` ([`docs/IMAGES.md`](docs/IMAGES.md)).

## 2. Lancer en local

Prérequis : Git, Python 3.7+ (et Node.js 20+ pour les tests).

```bash
git clone https://github.com/Rosacanine/siteweb.git
cd siteweb
python3 serve.py        # Windows : py serve.py
```

Ouvrir http://localhost:8000 (arrêt : `Ctrl+C`). Ne pas ouvrir `index.html` par double-clic. Utiliser `serve.py` et non `python -m http.server` : seul `serve.py` permet de se positionner dans un morceau.

À contrôler : concerts et bio, boutons **+** de la bio et des anciens concerts, vidéos (clic sur la vignette), carrousel, lecteur (clic sur un titre, barre de position, changement d'album), logos des plateformes, console (F12) sans erreur rouge.

## 3. Mettre en ligne

`git pull`, puis `git add -A`, `git commit -m "Description"`, `git push` sur `main` : le site est publié en 1 à 2 minutes (suivi : onglet **Actions** de GitHub, cache jusqu'à 10 minutes, `Ctrl+F5`).
Les enregistrements faits dans Pages CMS sont aussi des commits sur `main` : toujours faire `git pull` avant de travailler.
Domaine chez IONOS (DNS), site chez GitHub Pages. **Ne jamais supprimer le fichier `CNAME`.**

## Dépannage

| Symptôme | Solution |
| --- | --- |
| Liste de concerts "indisponible" | Erreur dans un fichier JSON (virgule, guillemet) : `node --test test/` ou console (F12) |
| Photo envoyée mais absente du site | Elle doit aussi être ajoutée à `content/photos.json` (ou à la liste Photos du CMS) |
| `Address already in use` | Autre port : `python3 serve.py 8001` |
| Page sans mise en forme | Passer par `http://localhost:8000`, pas par double-clic |
| `git push` refusé | Quelqu'un a enregistré dans le CMS : `git pull --rebase`, puis `git push` |

## Contenu du dépôt

`content/` textes et lecteur · `media/music/` morceaux · `images/` · `fonts/` police Oswald · `js/` · `style/` · `test/` · `scripts/` · `docs/` ([audit](docs/AUDIT.md), [backlog](docs/BACKLOG.md)) · `robots.txt`, `sitemap.xml`.
`epk.html` et `musique.html` ne sont que des redirections vers l'accueil, pour les liens déjà publiés : à supprimer quand plus personne n'y renvoie.
Pour les agents (Claude, etc.) : [`AGENTS.md`](AGENTS.md).
