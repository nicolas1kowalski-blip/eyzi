# Le mode ado

**La règle, demandée par Nicolas le 30 décembre 2026 : le mode ado ne doit avoir aucun effet sur le mode enfant.**

- Tout le mode ado est ici, dans `Ado/` (code, police, images, sons, textes). Il est **éteint par défaut**.
- Il a son fichier de réglages, `ado.ini`. Il n'écrit jamais dans ceux de l'enfant.
- Éteint, il ne crée rien, sauf une carte dans l'administration, page « Enfant & jeux ».
- Allumé, il se pose par-dessus l'application de l'enfant, qui est cachée telle quelle. Éteint à nouveau, elle revient comme elle était.
- Les regards faits en mode ado ne vont pas dans le carnet de l'enfant et ne règlent pas sa durée de fixation (`GazeStats.EnPause`).
- Rien de ce que fait l'ado n'est noté : ni ses phrases, ni ses réponses, ni ses leçons.
- Une erreur à l'ouverture éteint le mode ado et rend le mode enfant.

`MainWindow.Ado.cs` est la seule porte entre les deux. La garde `desktop/tools/cloison.py` tourne à chaque compilation : elle refuse
toute autre ligne qui relierait les deux modes. Pour en ajouter une, il faut l'inscrire dans sa liste, donc y réfléchir.

## D'où viennent les images et les sons

- Les dessins des leçons et des décors sont fabriqués par `desktop/ado` (`fabrique.js`, `decors.js`), les sons par `desktop/ado/sons.py`.
- Contours des pays : Natural Earth, domaine public. Police Kanit : licence OFL (`Fonts/OFL.txt`).
- Pictogrammes de « Parler » : ARASAAC (Sergio Palao, Gouvernement d'Aragon), licence CC BY-NC-SA.
