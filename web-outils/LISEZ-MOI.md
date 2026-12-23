# Eyzi, version web

En ligne sur https://eyzi.fr/web (fichiers dans `site/web/`), sans lien depuis l'accueil et hors des moteurs de recherche.

Le monde Parler d'Eyzi dans un navigateur (iPad, Android, téléphone, ordinateur),
installable comme une application (PWA) et utilisable sans réseau.

- **Parle-moi** : l'adulte écrit ou dicte sa question ; Eyzi devine son type
  (oui/non, « A ou B », question ouverte, consigne) et propose 2 à 8 grandes cases
  avec des pictogrammes ARASAAC. La même question redonne la même page ; ce que
  l'enfant choisit le plus passe en premier.
- **La rangée du bas** : Oui, Non, Encore, Fini, Pas ça, toujours au même endroit.
- **La réponse** : en grand, dite à la première personne avec une voix de femme
  (« Du jus » → « Je veux du jus »), puis des rebonds (Encore, Et toi ?, Pourquoi ?…).
- **Je veux dire…** (avec un petit carillon), **Mes mots**, **Autre chose** (16 thèmes),
  **Ma journée** (le planning de la semaine rempli par l'adulte).
- **Le regard** : les règles de l'application Windows (fixation 0,9 s, cercle au
  centre de la case, réarmement à 95 px, pause de 0,5 s, temps de découverte,
  curseur figé ignoré, aimant de 80 px). Le doigt marche toujours.
- **Modifier** : chaque case (mot, phrase dite, picto, photo de l'appareil, emoji, barré).
- **Tout reste sur l'appareil** (localStorage + IndexedDB) ; sauvegarde dans un fichier.
- **L'IA (facultative)** : avec le numéro de licence EYZ-…, le navigateur s'enregistre
  comme un appareil de la licence (`activate_licence`, nom « Web-iPad-XXXX », version
  `web-1`) ; une NOUVELLE question part sur `/api/parler` (200 questions par mois pour
  la licence, toutes les tablettes ensemble). **L'IA est éteinte au départ** : la
  famille coche un consentement explicite (ce qui est envoyé, données de santé,
  liens vers la confidentialité) avant qu'elle ne s'active. Une question déjà posée redonne la même
  page, sans compter. Page d'attente immobile ; au-delà du quota, sans réseau ou après
  12 s, les réponses devinées. Le pied de l'accueil montre ce qui reste ce mois-ci.
  « ✨ D'autres cases » redemande à l'IA ; « Retirer cet appareil » rend la place.

Hébergement : sur eyzi.fr (même origine), `/api/parler` marche tel quel. Ailleurs
(autre domaine), il faudra ajouter les en-têtes CORS à `site/api/parler.js` pour ce domaine.

Essai local : `cd site && python3 -m http.server 8765`, puis http://localhost:8765/web/.

Données : `data/pictos-fr.json` est fabriqué par `web-outils/index_pictos.py` à partir de
https://api.arasaac.org/api/pictograms/all/fr.
Pictogrammes : Sergio Palao, ARASAAC (Gouvernement d'Aragon), CC BY-NC-SA.
Polices Fredoka et Baloo 2 : SIL Open Font License (fichiers dans `fonts/`).
