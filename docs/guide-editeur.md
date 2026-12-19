# Guide : modifier le site avec Pages CMS

Pages CMS est un site web de formulaires : on y modifie les textes, photos et morceaux sans toucher au code.
Chaque clic sur **Save** (bouton en haut à droite de chaque formulaire, en anglais) met le site en ligne en 1 à 2 minutes (rafraîchir la page avec Ctrl+F5 si besoin).

## Se connecter

1. Ouvrir https://app.pagescms.org et se connecter avec le compte qui a été invité.
2. Le projet **siteweb** s'ouvre (nom et branche en haut à gauche). Le menu de gauche propose, sous **Contenu**, Concerts, Biographie, Lecteur (albums et morceaux) et Photos du carrousel, et sous **Médias**, Photos et pochettes et Morceaux (MP3).

## Biographie

Deux grands champs : **Texte court** (toujours visible) et **Suite** (après le bouton +).
Un retour à la ligne crée un nouveau paragraphe. Écrire RosaCanine en texte simple : le C rose est ajouté par le site.

## Concerts

Ouvrir **Concerts**, cliquer sur **Ajouter un élément** (s'il n'y a aucun concert, la page affiche "Aucun élément" avec ce bouton), puis remplir :
- **Date** (et **Dernier jour** pour une résidence de plusieurs jours), **Lieu**, **Ville** (peut rester vide).
- Pas besoin de trier ni de déplacer les concerts passés : le site les classe tout seul avec la date du jour.

Pour supprimer un concert, cliquer sur la corbeille en haut à droite de sa fiche (**Supprimer l'élément**).
Les concerts passés sont rangés dans un fichier à part par la personne qui gère le dépôt (voir le README, script `archive_concerts.py`) : ils ne sont pas dans cette liste.

## Photos du carrousel

1. Ouvrir **Photos du carrousel**, cliquer sur **Ajouter un élément**.
2. Dans **Photo**, envoyer une image (WebP conseillé, moins de 1 Mo) ou en choisir une déjà envoyée.
3. **Description** (facultative) : une phrase courte pour les personnes qui utilisent un lecteur d'écran.

Les photos s'affichent en entier, quel que soit leur format. L'ordre de la liste est l'ordre du carrousel : on déplace une fiche avec les six points à sa gauche. La corbeille de la fiche (**Supprimer l'élément**) retire la photo du carrousel, pas du dossier.
Envoyer une photo ne suffit pas : elle n'apparaît sur le site qu'une fois ajoutée à cette liste.

## Lecteur : albums et morceaux

1. Ouvrir **Lecteur**. Pour un nouvel album : **Ajouter un élément** dans **Albums**, remplir l'identifiant (court, minuscules, sans espace), le titre, et choisir la pochette (carrée de préférence).
2. Dans **Morceaux**, ajouter une ligne par morceau, dans l'ordre d'écoute : titre, puis fichier MP3 (envoi direct, 20 Mo au maximum).
3. **Album affiché à l'ouverture** : l'identifiant de l'album à montrer en premier.

Dès qu'il y a plusieurs albums, des points apparaissent sous la pochette pour passer de l'un à l'autre.

## Pour la personne qui gère l'accès

Menu **Administration**, puis **Collaborateurs** : inviter une personne avec son adresse e-mail.

## En cas de problème

- Un message rouge à l'enregistrement : lire le champ signalé (date manquante, fichier trop lourd...).
- Une erreur déjà enregistrée : on peut toujours revenir en arrière, chaque enregistrement est conservé dans l'historique du dépôt GitHub.
- Le site ne change pas : attendre 2 minutes, puis Ctrl+F5.
