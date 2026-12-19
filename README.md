# Site de Rosacanine

https://rosacanine.fr · site statique (HTML, CSS, JavaScript), sans build. Audit et plan : [`docs/AUDIT.md`](docs/AUDIT.md).

## 1. Modifier les dates et la bio

Sans toucher aux fichiers : formulaires Pages CMS (https://app.pagescms.org), voir [`docs/guide-editeur.md`](docs/guide-editeur.md).
Les formulaires sont décrits dans `.pages.yml`. Ce qui suit explique les fichiers eux-mêmes.

### Concerts : `content/concerts.json`

Les concerts passés sont rangés dans `content/concerts-archive.json` (même format, non proposé dans le CMS). Le site lit les deux fichiers.
Pour garder la liste courte et triée, de temps en temps (en local, après `git pull`) :

```
python3 scripts/archive_concerts.py --simuler    # voir ce qui serait déplacé
python3 scripts/archive_concerts.py              # déplacer les concerts déjà passés, puis trier
node --test test/                                # contrôle, puis commit et push
```

`--avant 2027-01-01` archive tout ce qui finit avant cette date (pour garder les concerts récents, choisir une date plus ancienne). Rien à installer.

Une ligne par concert :

```json
{ "date": "2026-12-12", "venue": "Festival Panissal", "city": "La Salvetat Peyralès (12)" },
```

- `date` : **AAAA-MM-JJ**. `endDate` (facultatif) : dernier jour d'une résidence. `city` peut être vide (`""`).
- Pas de tri à faire : le site classe "à venir" et "passés" avec la date du jour.
- JSON : guillemets droits `"`, virgule à la fin de chaque ligne **sauf la dernière**.

### Bio : `content/bio.json`

`short` (toujours visible) et `more` (suite) pour l'accueil : un seul texte chacun, un retour à la ligne (`\n` dans le JSON) = un nouveau paragraphe. Dans le CMS, on tape simplement le texte et on passe à la ligne.
Écrire `RosaCanine` en texte simple : le C rose est ajouté par le site.

### Lecteur de musique : `content/player.json`

```json
{
  "active": "une-place",
  "albums": [
    {
      "id": "une-place",
      "title": "Une place",
      "cover": "images/photos/pochette-une-place.webp",
      "tracks": [
        { "title": "Réponds-moi", "file": "media/music/reponds-moi.mp3" },
        { "title": "Des yeux", "file": "media/music/des-yeux.mp3" }
      ]
    }
  ]
}
```

- `tracks` : les morceaux **dans l'ordre d'écoute** (la numérotation 01, 02... est automatique).
- `cover` : image carrée de la pochette. `file` : le MP3, à déposer dans `media/music/` (noms en minuscules, sans espace ni accent).
- `albums` : un bloc par EP. Dès qu'il y en a plusieurs, des points (dans l'ordre de la liste) apparaissent sous la pochette pour changer d'album, comme dans le carrousel de photos. Un seul album : pas de point.
- `active` : l'`id` de l'album affiché à l'ouverture de la page.

### Liens des plateformes d'écoute

Sous le lecteur, dans `index.html`, bloc `<nav class="plateformes">` : une ligne `<li>` par plateforme (adresse du lien dans `href`).

### Photos du carrousel (section Photos) : `content/photos.json`

Une ligne par photo, dans l'ordre d'affichage : `{ "src": "images/photos/rc-e.webp", "alt": "" },` (`alt` : description lue par les lecteurs d'écran, facultative ; virgule à la fin de chaque ligne sauf la dernière).
Déposer la photo dans `images/photos/`, puis l'ajouter à la liste. La photo s'affiche en entier, quel que soit son format.

### Vérifier (facultatif, Node.js 20 ou plus)

```bash
node --test test/
```

## 2. Lancer en local

Prérequis : Git et Python 3.7 ou plus.

```bash
git clone https://github.com/Rosacanine/siteweb.git
cd siteweb
python3 serve.py                   # Windows : py serve.py
```

Ouvrir http://localhost:8000 (arrêt : `Ctrl+C`). Ne pas ouvrir `index.html` par double-clic.
Le site tient sur une seule page. `serve.py` (et non `python -m http.server`) permet de se positionner dans un morceau.
Alternative : extension VS Code "Live Server" (port 5501 déjà réglé).

À contrôler : concerts et bio affichés, bouton **+** de la bio (téléphone) et des concerts passés, vidéos, carrousel Photos, lecteur audio (clic sur un titre, barre de position), logos des plateformes, console (F12) sans erreur rouge.

## 3. Mettre en ligne

`git add -A`, `git commit -m "Description"`, `git push` sur `main` : GitHub Pages publie en 1 à 2 minutes
(suivi : onglet **Actions**). Cache : jusqu'à 10 minutes, `Ctrl+F5` pour forcer.
Domaine chez IONOS (DNS), site chez GitHub Pages. Ne jamais supprimer le fichier `CNAME`.

## Anciennes adresses

`epk.html` et `musique.html` ne sont que des redirections vers l'accueil (`#photos`, `#musique`), pour les liens déjà publiés. À supprimer quand plus personne n'y renvoie.

## Dépannage

| Symptôme | Solution |
| --- | --- |
| Liste de concerts vide ou "indisponibles" | Erreur dans `concerts.json` (virgule, guillemet) : `node --test test/` ou console (F12) |
| `Address already in use` | Autre port : `python3 serve.py 8001` |
| Impossible de se positionner dans un morceau | Utiliser `serve.py` (le serveur Python de base ne le gère pas) |
| Page sans mise en forme | Passer par `http://localhost:8000`, pas par double-clic |

## Contenu du dépôt

`content/` textes et lecteur modifiables · `media/music/` les morceaux · `images/` · `fonts/` police Oswald · `js/` · `style/` · `test/` · `robots.txt`, `sitemap.xml`.
Images : avant d'ajouter une photo, la préparer avec `python3 scripts/convert_image.py photo.jpg images/photos/nom.webp 1600` (WebP, moins de 300 Ko). Les originaux haute définition vont dans `images/hd/` ([`docs/IMAGES.md`](docs/IMAGES.md)). Idées et travaux en attente : [`docs/BACKLOG.md`](docs/BACKLOG.md)..
