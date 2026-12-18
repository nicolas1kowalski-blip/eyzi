# Lancer Eyzi — toutes les étapes, dans l'ordre

*Checklist pour mettre en ligne le site, le serveur et l'application, puis faire vivre la bêta. Compter une soirée pour A à D, puis une heure par semaine.*

## A. Mettre le code en ligne (10 min)

1. Le code et les versions publiées sont sur le dépôt public `eyzi`, branche `main`. Chaque poussée touchant `desktop/` compile et publie une version test ; rien à configurer.
2. Vercel : New Project → importer le dépôt `eyzi` → Root Directory `site` → ajouter les variables `SUPABASE_URL` et `SUPABASE_SERVICE_ROLE_KEY` (les mêmes que le projet des livres) → Deploy. Vérifier dans Vercel → Deployments que le dernier est « Ready ».

## B. Le domaine eyzi.fr (10 min, puis attendre jusqu'à 1 h)

3. **OVH → Noms de domaine → eyzi.fr → Zone DNS** :
   - supprimer les enregistrements A et CNAME de « parking » créés par OVH ;
   - ajouter un enregistrement **A**, sous-domaine vide (`@`), cible `76.76.21.21` ;
   - ajouter un enregistrement **CNAME**, sous-domaine `www`, cible `cname.vercel-dns.com.`
4. **Vercel → le projet du site → Settings → Domains** : ajouter `eyzi.fr`, puis `www.eyzi.fr`. Attendre « Valid Configuration » ; le certificat HTTPS se met en place seul.
5. Tester : https://eyzi.fr (accueil), /licence.html, /retours.html, /guide.html, et le bouton « Télécharger » (il donne 404 tant qu'aucune version n'est promue en prod : voir D).

## C. Le serveur Supabase (20 min)

6. **Supabase → le projet déjà utilisé par le site** (celui dont l'URL est dans Vercel → Settings → Environment Variables → `SUPABASE_URL`) → **SQL Editor** → New query → coller tout le fichier `desktop/docs/supabase.sql` → **Run**. Il crée : `licences`, `activations`, `usage`, `licence_requests`, les fonctions, les vues (`tablettes`, `usage_par_famille`, `usage_30_jours`, `usage_resume`) et le bucket `familles`. Vérifier dans Table Editor que les tables sont là.
7. L'URL du projet et la clé publique (publishable) sont embarquées dans l'application depuis la version 2026.10.22.105 (`Lib/Cloud.cs`). Rien à saisir sur les tablettes ; le réglage ☁️ Le nuage ne sert qu'à les remplacer.
8. **Créer ta propre licence de famille** (la licence maître ne connaît pas le serveur, donc pas de nuage avec elle) : SQL Editor → `select public.create_licence('Famille Kowalski', 'test', 3);` → noter le numéro EYZ-… → sur chaque tablette, réglages → 🔑 Changer la licence → entrer le numéro et le mot de passe famille (le même partout).
9. **Vérifier les variables Vercel** : `SUPABASE_URL` et `SUPABASE_SERVICE_ROLE_KEY` existent déjà pour les livres ; sinon les ajouter (Settings → Environment Variables), puis « Redeploy ».
   **E-mails du formulaire** : ajouter `SMTP_USER` = `contact@eyzi.fr` et `SMTP_PASS` = le mot de passe de la boîte (OVH, serveur `ssl0.ovh.net` port 465 par défaut ; `SMTP_HOST`/`SMTP_PORT`/`NOTIFY_TO` facultatifs), puis « Redeploy ». À chaque demande : un e-mail à contact@eyzi.fr avec le détail et un bouton « Valider ou refuser », et un accusé de réception à la famille. Sans ces variables, la demande est quand même enregistrée dans Supabase, simplement sans e-mail.
   **Page des demandes** : https://eyzi.fr/admin.html (non référencée). Ajouter dans Vercel `ADMIN_TOKEN` = une longue phrase secrète (12 caractères minimum, par exemple 30 lettres au hasard), Redeploy, puis l'entrer sur la page. Onglets En attente / Validées / Refusées ; **Valider** crée la licence (2 tablettes pour une famille, jusqu'à 10 pour un établissement, fin `BETA_UNTIL`, défaut 2027-06-30, avec les mondes cochés : Jouer, Apprendre, Parler, tous cochés par défaut pour la bêta) et l'envoie à la famille ; sur une demande validée, les cases + « Enregistrer les mondes » changent la licence à la carte ; **Refuser** envoie une réponse polie (avec un mot facultatif) ou rien ; « Renvoyer le numéro » et « Remettre en attente » sur les demandes traitées. Le compteur « Places bêta » compare les licences prod existantes à `BETA_PLACES` (défaut 10) : c'est un repère, la validation reste possible au-delà.
   **L'écoute (monde Parler)** : pour que la tablette propose des réponses à la phrase entendue, ajouter dans Vercel `ANTHROPIC_API_KEY` (clé API Anthropic, console.anthropic.com) et Redeploy. Si la clé n'est pas rattachée à un espace de travail (erreur 400 « not scoped to a workspace »), ajouter aussi `ANTHROPIC_WORKSPACE_ID` (console → Settings → Workspaces → l'identifiant `wrkspc_…` du Default Workspace), ou créer la clé dans un espace de travail. **Réservé à l'éditeur pour l'instant** : seules les licences du canal `test` (les tiennes) et les numéros listés dans la variable `PARLER_LICENCES` (séparés par des virgules) obtiennent les réponses de Claude ; les familles gardent la grille devinée hors ligne. Pour ouvrir à tout le monde plus tard, il suffira de retirer ce garde-fou dans `api/parler.js`. Sans la variable `ANTHROPIC_API_KEY`, la tablette affiche des réponses de secours (oui, non, les deux côtés d'un « ou », encore, autre chose). L'API `/api/parler` vérifie la licence et la tablette (table `activations`), limite à 300 phrases par tablette et par jour, et n'envoie que le texte de la phrase. Modèle utilisé : Haiku 5.5 (environ 0,02 centime par question). Le mot-clé « Dis Eyzi » : fichier `desktop/MesPremiersJeux/Voix/eyzi.table` fabriqué dans Speech Studio (Custom Keyword, modèle de base), livré dans l'application.
   **L'accès Azure prêté par Eyzi** (voix naturelle et écoute sans clé de la famille) : ajouter dans Vercel `AZURE_SPEECH_KEY` (une clé de ta ressource Azure Speech, de préférence la CLÉ 2 : la CLÉ 1 reste sur la tablette de la famille, et régénérer la CLÉ 2 coupe l'accès prêté sans la toucher), éventuellement `AZURE_SPEECH_REGION` (`francecentral` par défaut), puis Redeploy. Y ont droit les licences du canal `test`, celles de `PARLER_LICENCES` (l'écoute va avec les réponses de Claude) et celles d'une liste `AZURE_LICENCES` (la voix et l'écoute seules), numéros séparés par des virgules. La tablette sans clé demande à `/api/azure` un jeton de dix minutes (licence active, tablette enregistrée, 400 jetons par tablette et par jour) : la clé ne quitte jamais le serveur. Une clé saisie dans la page Voix passe toujours avant. Sur la tablette, « Tester la clé Azure » sans clé dit si l'accès prêté est ouvert. Le tableau de bord marque ces licences « Azure d'Eyzi » (colonne Écoute). Attention au quota : en niveau gratuit F0, toutes les tablettes servies partagent les 5 heures d'écoute et le demi-million de caractères de voix du mois ; au-delà, passer la ressource en S0 (facturée à l'usage).
   **Option automatique** : `AUTO_LICENCE` = `1` dans Vercel → le formulaire crée et envoie la licence tout seul tant qu'il reste des places (désactivé par défaut : validation manuelle).
10. **Tester le formulaire** : remplir https://eyzi.fr/licence.html avec tes coordonnées → Supabase → Table Editor → `licence_requests` : la ligne est là. Idem pour /retours.html.

## D. Publier la version prod (2 min)

11. GitHub → dépôt `eyzi` → Releases → la version test la plus récente (après l'étape 7, pour qu'elle contienne le serveur) → **Edit** → décocher « Set as a pre-release » → cocher « Set as the latest release » → Update. Dès lors : le bouton « Télécharger » du site marche, et les tablettes en canal prod se mettent à jour.
12. Ta licence est en canal `test` : tes tablettes reçoivent toutes les versions. Les familles reçoivent la prod.

## E. Traiter une demande de licence (5 min par demande)

13. Supabase → Table Editor → `licence_requests` → filtrer `status = new` et `topic = licence`, par ordre de `created_at`.
14. Créer la licence : SQL Editor → `select public.create_licence('Famille Martin', 'prod', 2);` (nom, canal, nombre de tablettes). Tant que les 10 premières places ne sont pas toutes données, on donne ; après, on laisse en `new` et on prévient que la demande est gardée.
15. Envoyer l'e-mail (modèle ci-dessous), puis dans `licence_requests` : `status` → `done`, `licence_key` → le numéro.
16. Les retours (`topic = retour`) : lire, répondre sous une semaine si un e-mail est donné, noter ce qui va dans la version suivante.

**Modèle d'e-mail**

> De : contact@eyzi.fr · Objet : Votre licence Eyzi
>
> Bonjour,
> voici votre numéro de licence Eyzi : **EYZ-XXXX-XXXX-XXXX-XXXX** (valable pour N tablettes).
> 1. Téléchargez l'application sur https://eyzi.fr et installez-la (si Windows affiche « Windows a protégé votre ordinateur » : Informations complémentaires → Exécuter quand même).
> 2. Au premier lancement, entrez ce numéro et choisissez un mot de passe famille, le même sur toutes vos tablettes.
> 3. Le guide complet : https://eyzi.fr/guide.html
> Eyzi est en version bêta et gratuite : vos remarques comptent, https://eyzi.fr/retours.html, ou en répondant à cet e-mail (contact@eyzi.fr).
> Bonne découverte !

## F. Chaque semaine (30 min)

17. `usage_resume` : qui utilise, combien ; `usage_30_jours` : ce qui marche et ce qui ne sert pas ; `tablettes` : versions installées.
18. GitHub → `eyzi` → Actions : les versions test compilent ; promouvoir en prod ce qui a été essayé sur tes tablettes.
19. Les fichiers `plantage-*.txt` et les lignes `[plantage]` du journal que les familles envoient : me les transmettre.

## G. Avant d'ouvrir plus largement

20. **Double authentification** sur GitHub, Supabase, Vercel et OVH : celui qui contrôle ces comptes contrôle ce que les tablettes installent.
21. **Mentions légales** sur le site (obligatoires en France pour un site qui collecte des données) : nom de l'éditeur, adresse de contact, hébergeur (Vercel), ce qu'on fait des données du formulaire. Me donner le nom et l'adresse e-mail à afficher, j'ajoute la page.
22. **Un test sur un Windows neuf** (ou une session Windows vierge) : installation, essai 10 jours, activation d'une licence, mise à jour automatique.
23. **Les premières familles** : 5 à 10 choisies, plus un ou deux thérapeutes. Puis la fiche au Techlab APF France handicap, la communauté GazePlay, les associations, les missions CAA départementales.

## H. Plus tard, quand ce sera le moment

- Déposer la marque Eyzi (INPI, classes 9, 41, 42).
- Signer l'installeur (certificat de signature de code) pour faire disparaître l'écran bleu de Windows.
- Envoi d'e-mail automatique à la réception d'une demande.
- La question de l'iPad.
