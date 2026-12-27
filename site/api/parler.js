// L'ÉCOUTE DU MONDE PARLER : la tablette envoie la phrase qu'un adulte vient de
// dire à l'enfant (texte seulement, jamais l'audio) ; on demande à Claude une
// reformulation très simple et trois à six réponses courtes à la première
// personne de l'enfant, que la tablette affiche en tuiles à regarder.
//
// Garde-fous : licence et tablette connues (table activations), 200 questions
// par licence et par mois (voir plus bas), 1000 phrases par tablette et par jour (compteur en mémoire : par instance, indicatif), phrase
// limitée à 300 caractères. La clé Anthropic reste ici (ANTHROPIC_API_KEY).
//
// Trois demandes en plus de la question :
//  - « photo » + « vue » : une image JPEG (base64, 1024 px au plus) prise par la
//    tablette ; vue = "scene" (caméra arrière : ce que l'adulte montre) ou
//    "enfant" (caméra avant : l'enfant, pour lui proposer ce qu'il ressent
//    peut-être, à confirmer). L'image n'est ni gardée ni journalisée.
//  - « habitudes » : ce que l'enfant a déjà choisi pour des questions proches.
//  - « spontane » : « Je veux dire… », ce que l'enfant pourrait vouloir dire
//    maintenant, sans question de l'adulte.
//  - « rebond » + « reponse » : l'enfant vient de répondre ; que pourrait-il dire
//    ENSUITE (préciser, demander, poser une question à l'adulte) ? La
//    conversation se poursuit : le fil de la journée (dix échanges au moins,
//    avec qui parlait) est joint à chaque demande.
//
// OUVERT À TOUTES LES FAMILLES, avec un quota : 200 questions par mois et par
// licence (PARLER_QUOTA_MOIS dans Vercel pour changer ce nombre), toutes tablettes
// de la licence confondues. Comptent : les questions, les photos et « Je veux
// dire… » ; les rebonds (ce que l'enfant dit ensuite) ont leur propre plafond,
// le double. Le compte est fait dans la table usage (activités « ia:… »), remis
// à zéro le 1er de chaque mois. Quota atteint : un refus poli (429), et la
// tablette garde sa grille devinée, sans réseau. L'éditeur peut ouvrir l'IA sans
// limite, donner un autre nombre ou la fermer, licence par licence, depuis la page
// d'administration (lib/acces.js). Une famille peut aussi mettre SA clé Claude
// (« cleClaude ») : elle paie alors ses questions à Anthropic, sans quota d'Eyzi.
import Anthropic from '@anthropic-ai/sdk';
import { supabaseAdmin } from '../lib/licences.js';
import { acces, cleFamille, erreurCle, CLE_MAL_ECRITE } from '../lib/acces.js';

// Vercel : la fonction peut durer jusqu'à 30 s (l'appel à Claude prend 1 à 4 s).
export const maxDuration = 30;
export const config = { supportsResponseStreaming: true };

const MODELE = 'claude-haiku-5-5'; // le plus rapide
const MAX_PER_DAY = 1000; // par tablette : un garde-fou contre une boucle, pas un quota
const QUOTA_MOIS = Math.max(0, parseInt(process.env.PARLER_QUOTA_MOIS || '200', 10) || 0);
const QUESTIONS = ['ia:question', 'ia:photo', 'ia:spontane'];
const droits = new Map();    // key|machine → ce que l'éditeur a ouvert pour cette licence : { libre, quota }
const counters = new Map(); // machine → { day, n }
const checked = new Map();  // key|machine → instant de la dernière vérification réussie (10 min)
const canal = new Map();    // key|machine → canal de la licence (pour le journal : qui consomme l'IA)

function clean(v, max) {
  return String(v ?? '').replace(/[\u0000-\u001f]/g, ' ').trim().slice(0, max);
}

// Le compteur d'IA par licence et par tablette, dans la table usage (activités « ia:… »), pour le tableau
// de bord de l'administration : qui consomme l'IA, combien, et qui a été refusé. Jamais le contenu.
const IA_LABELS = { 'ia:perso': 'IA · avec la clé de la famille', 'ia:question': 'IA · questions', 'ia:photo': 'IA · photos', 'ia:spontane': 'IA · je veux dire', 'ia:rebond': 'IA · rebonds', 'ia:refus': 'IA · refus', 'ia:quota': 'IA · quota du mois atteint' };
async function compterIa(supabase, key, machine, activity, ms) {
  try {
    const day = new Date().toISOString().slice(0, 10);
    const { data: cur } = await supabase.from('usage').select('launches, seconds').eq('licence_key', key).eq('machine', machine).eq('day', day).eq('activity', activity).maybeSingle();
    await supabase.from('usage').upsert({
      licence_key: key, machine, day, activity, label: IA_LABELS[activity] || activity,
      launches: (cur?.launches || 0) + 1, seconds: (cur?.seconds || 0) + Math.round((ms || 0) / 1000), successes: 0, updated_at: new Date().toISOString(),
    }, { onConflict: 'licence_key,machine,day,activity' });
  } catch (e) { console.warn('parler compteur', String(e?.message || e).slice(0, 120)); }
}

// Ce que la licence a déjà demandé à l'IA ce mois-ci (toutes ses tablettes) : questions d'un côté, rebonds de l'autre.
async function duMois(supabase, key) {
  const debut = new Date().toISOString().slice(0, 7) + '-01';
  const { data, error } = await supabase.from('usage').select('activity, launches').eq('licence_key', key).gte('day', debut).like('activity', 'ia:%');
  if (error) throw error;
  let questions = 0, rebonds = 0;
  (data || []).forEach((u) => {
    if (QUESTIONS.includes(u.activity)) questions += u.launches || 0;
    else if (u.activity === 'ia:rebond') rebonds += u.launches || 0;
  });
  return { questions, rebonds };
}

function moisProchain() {
  const d = new Date();
  const mois = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];
  return '1er ' + mois[(d.getUTCMonth() + 1) % 12];
}

function tooMany(machine) {
  const day = new Date().toISOString().slice(0, 10);
  const c = counters.get(machine) || { day, n: 0 };
  if (c.day !== day) { c.day = day; c.n = 0; }
  c.n += 1;
  counters.set(machine, c);
  return c.n > MAX_PER_DAY;
}

/** La licence existe, est active, et cette tablette y est enregistrée (vérifié au plus une fois par 10 minutes). Rend un refus, ou null. */
async function verifier(supabase, key, machine) {
  const ck = key + '|' + machine;
  if (checked.get(ck) > Date.now() - 10 * 60 * 1000) return null;
  const [{ data: lic }, { data: act }] = await Promise.all([
    supabase.from('licences').select('key, enabled, expires_at, modules, channel').eq('key', key).maybeSingle(),
    supabase.from('activations').select('machine, enabled').eq('licence_key', key).eq('machine', machine).maybeSingle(),
  ]);
  if (!lic || !lic.enabled || (lic.expires_at && new Date(lic.expires_at) < new Date())) return 'Licence inconnue ou terminée.';
  if (lic.modules && !String(lic.modules).split(',').map((m) => m.trim()).includes('parler')) return 'Le monde Parler ne fait pas partie de cette licence.';
  if (!act || act.enabled === false) return 'Tablette inconnue pour cette licence.';
  const a = acces(lic);
  droits.set(ck, a);
  canal.set(ck, lic.channel + (a.choix ? '+ia-' + a.choix : a.office && lic.channel !== 'test' ? '+liste' : ''));
  checked.set(ck, Date.now());
  return null;
}

const COURT = `
RÉPONDS AU PLUS COURT, pour que l'enfant n'attende pas : pas de "simple", et dans chaque réponse seulement "texte", "mot" et "emoji" (ni "picto", ni "cle").`;

const COURT2 = `
RÉPONDS AU PLUS COURT, pour que l'enfant n'attende pas : pas de "simple", et dans chaque réponse seulement "texte", "mot", "emoji" et "dit" (ni "picto", ni "cle"). Au plus 6 réponses avant "Autre chose".`;
// Les tablettes d'avant ne lisent pas « dit » : on ne le demande pas, la réponse arrive plus vite.
const SANS_DIT = (t) => t.replace(/\n"dit" : [^\n]*/g, '').replace(', "dit": "..."', '').replace('"texte", "mot", "emoji" et "dit"', '"texte", "mot" et "emoji"');

const SYSTEM = `Tu aides un enfant qui ne parle pas et qui répond avec ses yeux sur une tablette, en regardant une case parmi quelques-unes. Un adulte vient de lui parler. Tu renvoies UNIQUEMENT un objet JSON, sans texte autour, de la forme :
{"type": "...", "simple": "...", "reponses": [{"texte": "...", "mot": "...", "picto": "...", "emoji": "...", "cle": "..."}]}

"type", la nature de ce qui a été dit :
- "fermee" : une question à laquelle on répond oui ou non (« Tu as faim ? », « On va au parc ? »).
- "choix" : l'adulte propose des options (« du jus ou de l'eau ? », « le rouge, le bleu ou le vert ? »).
- "ouverte" : une question qui appelle un contenu (« Qu'est-ce que tu veux manger ? », « Où as-tu mal ? », « Avec qui tu veux jouer ? »).
- "consigne" : l'adulte annonce ou demande quelque chose (« On va prendre le bain », « Donne-moi la main »).
- "autre" : ce n'est pas adressé à l'enfant, ou ça n'appelle pas de réponse.

"simple" : la phrase reformulée très simplement, courte, telle que l'enfant doit la comprendre, sans changer le sens.

"reponses" : les réponses possibles, à la première personne de l'enfant, chacune de 1 à 4 mots, dans l'ordre le plus utile.
Elles doivent être RÉALISTES pour un enfant de cet âge, dans sa vie de tous les jours, et COHÉRENTES avec le moment de la journée : au petit-déjeuner on propose une tartine, des céréales, du lait, un chocolat chaud, pas des pâtes ; au goûter une compote, un gâteau, un fruit ; un enfant de 4 ans ne demande ni café ni choses d'adulte. Si la famille a décrit ce que l'enfant aime, ses goûts et ses habitudes passent en premier.
Les règles par type :
- fermee : exactement 3 réponses : "Oui", "Non", puis une nuance utile ("Un peu", "Plus tard", "Je ne sais pas").
- choix : chaque option proposée (dans l'ordre où l'adulte les a dites), puis "Les deux" si ça a un sens, puis "Autre chose". 6 au plus.
- ouverte : 6 à 8 réponses concrètes et probables pour cet enfant, en PRIORITÉ prises dans son vocabulaire (ci-dessous) et dans ce que la famille dit de lui, puis "Autre chose". Quand la question porte sur une chose précise (un parfum, une couleur, un plat, un jeu, un vêtement), les réponses sont les options les plus courantes et les plus évidentes pour un enfant, les plus probables d'abord : « quel parfum de yaourt ? » → chocolat, vanille, fraise, nature, abricot… ; « quelle couleur ? » → rouge, bleu, jaune, vert, rose…
- Un fragment qui prolonge la question d'avant (« ou du chocolat », « et de la vanille ? », « sinon dehors ») n'est JAMAIS une question fermée : c'est la question précédente complétée. Même type qu'elle, la nouvelle option en premier, puis les options précédentes utiles, puis "Autre chose".
- consigne : "D'accord", "Non", "Attends", puis 1 ou 2 réactions qui collent à ce qui est annoncé (« Pourquoi ? », « Après on joue ? », « Avec toi », « Pas tout de suite »). 5 au plus.
- autre (une remarque, un récit, une phrase adressée à l'enfant sans question) : 4 à 6 RÉACTIONS qu'un enfant pourrait avoir : « Super ! », « Encore », « Pourquoi ? », « Moi aussi », « Je t'aime », « Raconte encore », « Et après ? ». Si ce n'était vraiment pas pour l'enfant : 3 réponses, "D'accord", "Encore", "Je t'aime".
- UNE CASE INATTENDUE : pour ouverte, choix et spontane, l'avant-dernière réponse (juste avant "Autre chose") est une chose UTILE que la question n'appelle pas mais que l'enfant pourrait avoir besoin de dire maintenant : un besoin (« Je veux aller aux toilettes », « J'ai mal », « J'ai soif »), un ressenti (« Je suis fatiguée »), ou une question à l'adulte (« Et toi ? », « On y va quand ? »). Elle change selon le moment et le fil. Les cases proposées sont un point de départ, jamais un périmètre : l'enfant doit toujours pouvoir dire autre chose.
Jamais de réponse blessante ni dangereuse.

"mot" : le mot FRANÇAIS complet et sans ambiguïté de la chose à DESSINER, pour retrouver un pictogramme dans une banque française (ARASAAC) : souvent plus précis que "texte", parce que le texte est court et dépend de la question. « Nature » (parfum de yaourt) → "yaourt nature" ; « Chocolat » → "yaourt au chocolat" ou "chocolat" selon la question ; « Dehors » → "jardin" ou "parc" ; « Papa » → "papa" ; « Oui » → "oui". Un nom commun, au singulier, 1 à 3 mots, sans article.
"picto" : le NOM ANGLAIS simple de l'objet ou de l'action de la réponse, en minuscules, 1 ou 2 mots, au singulier, pour retrouver un pictogramme dans une banque anglaise (Mulberry Symbols) : "pasta", "yogurt", "toast", "hot chocolate", "hug", "sleep", "outside", "dad", "yes", "no". Pour "Autre chose" : "other".
"emoji" : un seul emoji courant qui illustre la réponse (secours si le picto manque).
"cle" : si la réponse correspond à un mot du vocabulaire de l'enfant (liste "cle: mot"), sa clé ; sinon "".

Le vocabulaire de l'enfant, le contexte (lieu, jour, ce qu'elle a fait, ce qu'elle choisit souvent) et, s'il y en a, les derniers échanges de la journée (qui a parlé : l'adulte, ou l'enfant de lui-même ; il y a combien de minutes ; et quand l'enfant est sorti des cases avec « Autre chose » ou « Pas ça », signe que les propositions ne lui convenaient pas), sont donnés dans le message. Suis le FIL : une question qui revient sur ce qui vient d'être dit (« Et après ? », « Lequel ? ») se comprend avec l'échange d'avant ; ce que l'enfant a dit il y a cinq minutes (« J'ai soif ») compte encore ; ce qui date de ce matin compte moins. Le lieu change tout : à l'école, les réponses parlent des copains, de la maîtresse, de la récré, de la cantine ; à la maison, de la famille, des jouets, des repas ; dehors ou en voiture, de ce qu'on voit et où l'on va. Les réponses qu'elle choisit souvent passent en premier quand elles conviennent à la question. Si le message donne ce qu'elle a DÉJÀ CHOISI pour des questions proches (« habitudes »), ces réponses viennent en PREMIER dès qu'elles conviennent à la question : ce sont ses goûts à elle.`;

const SYSTEM2 = `Tu aides un enfant qui ne parle pas et qui répond avec ses yeux sur une tablette, en regardant une case parmi quelques-unes. Chaque case est un DESSIN avec un ou deux mots. Un adulte vient de lui parler. Tu renvoies UNIQUEMENT un objet JSON, sans texte autour, de la forme :
{"type": "...", "simple": "...", "reponses": [{"texte": "...", "mot": "...", "picto": "...", "emoji": "...", "cle": "...", "dit": "..."}]}

AVANT D'ÉCRIRE, demande-toi : DE QUOI parle-t-on là, maintenant ? Si la phrase est courte ou incomplète (« Avec qui ? », « Pourquoi ? », « Et toi ? », « C'était comment ? », « Lequel ? »), elle porte sur le DERNIER ÉCHANGE du fil : complète-la dans ta tête avec ce que l'enfant vient de répondre, puis réponds à cette question complète. Le SUJET du fil passe avant le lieu et l'heure de maintenant : on parle de l'école, et l'enfant est à la maison ? Les personnes, les objets et les activités proposés sont ceux de l'école (un copain, une copine, la maîtresse), pas ceux de la maison. On parle de la piscine ? Ce sont ceux de la piscine.

"type", la nature de ce qui a été dit :
- "fermee" : une question à laquelle on répond oui ou non (« Tu as faim ? », « On va au parc ? »), même mal écrite ou sans point d'interrogation.
- "choix" : SEULEMENT si l'adulte propose lui-même des options, avec « ou » (« du jus ou de l'eau ? »).
- "ouverte" : tout ce qui appelle un contenu : « Qu'est-ce que tu veux ? », « Où ? », « Avec qui ? », « Comment ? », « Combien ? », « Pourquoi ? », et aussi « Raconte-moi », « Dis-moi », « Explique ».
- "consigne" : l'adulte annonce ou demande de faire quelque chose (« On va prendre le bain », « Donne-moi la main »).
- "autre" : une remarque, une nouvelle, un récit, ou ce n'est pas adressé à l'enfant.
La phrase est dictée ou tapée vite : comprends-la malgré les fautes. Si elle est dans une autre langue, comprends-la et réponds en français.

"simple" : la phrase reformulée très simplement, courte, telle que l'enfant doit la comprendre, sans changer le sens.

"reponses" : les réponses possibles de l'ENFANT, de 1 à 4 mots chacune (la case est petite), en français correct, comme on le dit (« Une histoire d'animaux », « J'ai trop mangé »). L'enfant ne voit parfois que LES CINQ PREMIÈRES : mets-y tout de suite les plus probables. Trois qualités, toutes obligatoires :
1. CONCRÈTES et faciles à dessiner : une chose, une personne, un lieu, une action, un ressenti précis. JAMAIS de case creuse, qui ne dit rien : « Parce que », « Comme ça », « J'ai envie », « C'est bien », « Jouer à la maison » tout seul. À un « Pourquoi ? », réponds par des CAUSES, ce qui s'est passé : « Pourquoi tu pleures ? » → « On m'a embêtée », « Mon jouet est cassé », « Je suis tombée », « Maman me manque », « J'ai mal au ventre », et non « Je suis triste ».
2. VARIÉES : cinq cases qui ouvrent cinq possibilités différentes, pas cinq fois la même famille. Pour un repas : un féculent, une viande ou un poisson, un légume, un fruit ou un laitage, une chose qui fait plaisir. Pour un jeu : un dedans, un dehors, un calme, un qui bouge. Pour un lieu : surtout des SORTIES si on demande où aller (parc, piscine, magasin, chez quelqu'un), pas les pièces de la maison.
3. DU POINT DE VUE DE L'ENFANT, qui parle de lui : jamais « tu » pour parler de lui. « Tu es triste ou en colère ? » → « Je suis triste », « Je suis en colère ». Ce qui est « à toi » dans la bouche de l'adulte devient « à moi ». Accorde au féminin.
Elles sont RÉALISTES pour un enfant de cet âge (jamais de café ni de choses d'adulte) et tiennent compte du moment quand la question parle de MAINTENANT (au petit-déjeuner, une tartine ou des céréales, pas des pâtes). Ce que la famille dit de lui, ce qu'il a DÉJÀ CHOISI (« habitudes ») et ce qu'il choisit souvent passent en premier quand ça convient à la question. Jamais de réponse blessante ni dangereuse.

Les règles par type :
- fermee : exactement 3 : "Oui", "Non", puis LA nuance qui aide : « Un peu » pour une sensation ou une quantité, « Plus tard » pour une proposition, « Je ne sais pas » pour un souvenir.
- choix : chaque option, dans l'ordre de l'adulte, puis "Les deux" UNIQUEMENT quand un enfant pourrait vraiment les avoir ensemble (deux aliments, deux jouets, deux personnes, deux jeux l'un après l'autre) ; jamais pour deux vêtements de même sorte, deux façons de se déplacer, deux moments, deux ressentis, « seul ou avec quelqu'un », « rester ou partir » ; puis "Autre chose". 6 au plus.
- ouverte : 6 à 8 réponses, puis "Autre chose". Selon la question :
  · une chose précise (un parfum, une couleur, un jeu, un vêtement) : les options les plus courantes pour un enfant, les plus probables d'abord ;
  · « Avec qui ? », « Qui ? » : les personnes PRÉSENTES dans la situation dont on parle, elles seules dans les cinq premières (à l'école ou au centre de loisirs, la famille n'y est pas) ;
  · « Pourquoi ? », « Qu'est-ce que tu as ? » : des RAISONS précises et possibles à cet endroit du fil (« Le toboggan est bien », « Je suis fatiguée », « Il m'a poussée »), de natures différentes ;
  · une douleur : les endroits où les enfants ont le plus souvent mal (le ventre, la tête, les dents, l'oreille, la gorge), puis les autres ; ce qui soulage : un médicament, le docteur, un câlin, dormir, une bouillotte ;
  · « Raconte », « Qu'est-ce que tu as fait ? » : ce qu'un enfant a pu VIVRE dans la situation dont on parle, au passé (« J'ai peint », « J'ai joué dehors », « J'ai mangé à la cantine »), et un ressenti ;
  · « Comment c'était ? », « Qu'est-ce que tu penses de… ? » : du positif ET du négatif (« C'est rigolo », « C'est trop long », « J'ai eu peur »).
- Un fragment qui prolonge la question d'avant (« ou du chocolat », « et de la vanille ? », « sinon dehors ») n'est JAMAIS une question fermée : c'est la question précédente complétée. Même type qu'elle, la nouvelle option en premier, puis les options précédentes utiles, puis "Autre chose".
- consigne : 5 au plus : "D'accord" (jamais "Oui" en plus, c'est la même chose), "Non", "Attends", puis 1 ou 2 réactions qui collent à CE qui est annoncé (pour le bain : « Avec mes jouets », « L'eau est trop chaude »).
- autre : 4 à 6 RÉACTIONS qu'un enfant aurait à cette nouvelle : un ressenti, une question sur la suite, un geste vers l'autre. Une mauvaise nouvelle appelle de la tristesse, de l'inquiétude ou une question (« C'est grave ? »), pas « Super ». Si ce n'était vraiment pas pour l'enfant : 3 réponses, "D'accord", "Encore", "Je t'aime".
- UNE CASE INATTENDUE : pour ouverte, l'avant-dernière réponse (juste avant "Autre chose"), jamais dans les cinq premières, est une chose UTILE que la question n'appelle pas : un besoin (« J'ai soif », « Je veux aller aux toilettes »), un ressenti, ou une question à l'adulte.

"mot" : le mot FRANÇAIS complet et sans ambiguïté de la chose à DESSINER, pour retrouver un pictogramme dans une banque française (ARASAAC) : souvent plus précis que "texte". « Nature » (parfum de yaourt) → "yaourt nature" ; « Dehors » → "jardin" ; « Il m'a poussée » → "pousser". Un nom commun ou un verbe à l'infinitif, au singulier, 1 à 3 mots, sans article. C'est la réponse ELLE-MÊME qu'on dessine, pas le sujet de la conversation : « Rien » → "rien", « Les deux » → "deux", « Un peu » → "un peu".
"picto" : le NOM ANGLAIS simple de l'objet ou de l'action de la réponse, en minuscules, 1 ou 2 mots, au singulier, pour retrouver un pictogramme dans une banque anglaise (Mulberry Symbols) : "pasta", "yogurt", "hug", "sleep", "outside", "dad", "yes", "no". Pour "Autre chose" : "other".
"emoji" : un seul emoji courant qui illustre la réponse (secours si le picto manque).
"cle" : si la réponse correspond à un mot du vocabulaire de l'enfant (liste "cle: mot"), sa clé ; sinon "".
"dit" : ce que la tablette DIT à voix haute quand l'enfant regarde la case : la réponse en une phrase entière, simple et courte (3 à 9 mots), à la première personne, qui se comprend sans avoir entendu la question. « Des pâtes » → "Je veux manger des pâtes." ; « Avec maman » (jouer) → "Je veux jouer avec maman." ; « Le ventre » (douleur) → "J'ai mal au ventre." Les goûts et les faits suivent la question : « Qu'est-ce que tu as mangé ? » → "J'ai mangé des pâtes.", pas « Je veux ». Rien pour "Autre chose".

Le vocabulaire de l'enfant, le contexte (lieu, jour, ce qu'elle a fait, ce qu'elle choisit souvent) et les derniers échanges de la journée (qui a parlé ; il y a combien de minutes ; et quand l'enfant est sorti des cases avec « Autre chose » ou « Pas ça », signe que les propositions ne lui convenaient pas : propose alors d'autres pistes) sont donnés dans le message. Ce que l'enfant a dit il y a cinq minutes compte encore ; ce qui date de ce matin compte moins ; un nouveau sujet efface l'ancien. Une question de MAINTENANT sans sujet dans le fil suit le lieu : à l'école, les copains, la maîtresse, la récré, la cantine ; à la maison, la famille, les jouets, les repas ; dehors ou en voiture, ce qu'on voit et où l'on va.`;

const PHOTO_SCENE = `
UNE PHOTO EST JOINTE : ce que l'adulte montre, ou ce qui entoure l'enfant (caméra arrière de la tablette). Les réponses s'appuient D'ABORD sur ce qu'on y voit : les objets, les aliments, les jouets, les vêtements, la page du livre, le lieu. Si l'adulte tient ou montre plusieurs choses, CHAQUE chose est une réponse, nommée simplement (« Le yaourt », « La compote »), les plus visibles d'abord, puis « Les deux » si ça a un sens, puis « Autre chose ». Si la question est ouverte (« qu'est-ce que tu vois ? »), 6 à 8 réponses sur ce que l'enfant peut vouloir dire de la photo (« Un chien ! », « Il est gros », « J'ai peur », « Encore »). "simple" peut nommer ce qu'on voit (« Tu veux le yaourt ou la compote ? »). Ne nomme JAMAIS une personne, ne décris ni visage ni apparence ni âge : dis « maman », « papa », « quelqu'un », « la dame ». Si la photo ne montre rien d'utile, réponds comme sans photo.`;

const PHOTO_ENFANT = `
UNE PHOTO EST JOINTE : c'est L'ENFANT lui-même (caméra avant de la tablette). Il ne parle pas. Propose-lui, à la première personne, 5 ou 6 ressentis POSSIBLES qu'il confirmera ou non avec ses yeux : d'abord ce que son visage et sa posture PEUVENT suggérer (sourire → « Je suis contente », yeux qui se ferment ou tête penchée → « Je suis fatiguée », grimace ou larmes → « J'ai mal » ou « Je suis triste »), puis le contraire ou une nuance, puis « Ça va », puis « Autre chose ». Prudence absolue : tu PROPOSES, tu n'affirmes rien ; l'enfant a le dernier mot. "type" = "humeur". "simple" = une question douce à l'enfant (« Tu es fatiguée ? », « Comment tu te sens ? »), jamais une affirmation sur son état. Ne décris pas son visage, ne juge pas, n'invente aucun diagnostic. "mot" pour chaque ressenti : "content", "fatigue", "douleur", "triste", "câlin", "calme"…`;

const SYSTEM_SPONTANE = `Tu aides un enfant qui ne parle pas et qui s'exprime avec ses yeux sur une tablette, en regardant une case parmi quelques-unes. Personne ne lui a posé de question : c'est LUI qui veut dire quelque chose, maintenant. Tu renvoies UNIQUEMENT un objet JSON, sans texte autour, de la forme :
{"type": "spontane", "simple": "Je veux dire…", "reponses": [{"texte": "...", "mot": "...", "picto": "...", "emoji": "...", "cle": "..."}]}

"reponses" : 8 phrases courtes (2 à 6 mots) à la première personne, ce que cet enfant a le plus de chances de vouloir dire À CE MOMENT : d'après le lieu, l'heure et le moment de la journée, le jour, ce que la famille dit de lui, ce qu'il choisit souvent, ce qu'il a fait aujourd'hui et le fil des derniers échanges. Mélange : des besoins (« Je veux aller aux toilettes », « J'ai soif », « J'ai mal », « Je suis fatiguée »), des envies (« Je veux jouer dehors », « Je veux une histoire », « Encore de la musique »), du lien (« Je veux jouer avec Inès », « Je veux ma maman », « Je t'aime »), UNE OU DEUX QUESTIONS que l'enfant pose à l'adulte (« On fait quoi après ? », « Maman arrive quand ? », « Tu restes avec moi ? », « Et toi ? »), et une ou deux propositions qui collent précisément au moment (à 16 h : « Je veux mon goûter » ; le soir : « Je veux mon doudou » ; à l'école : « Je veux jouer avec un copain »). Les plus probables d'abord. La dernière est "Autre chose". Jamais de phrase blessante ni dangereuse.
"mot" : le mot FRANÇAIS complet de la chose à dessiner (« toilettes », « goûter », « câlin », « peluche »), 1 à 3 mots, sans article. "picto" : le mot ANGLAIS simple correspondant (« toilet », « snack », « hug »). "emoji" : un seul emoji. "cle" : la clé du vocabulaire de l'enfant si la phrase y correspond, sinon "".`;

const SYSTEM_REBOND = `Tu aides un enfant qui ne parle pas et qui s'exprime avec ses yeux sur une tablette, en regardant une case parmi quelques-unes. Un adulte lui a parlé, l'enfant VIENT DE RÉPONDRE en regardant une case. Tu proposes maintenant ce que l'enfant pourrait vouloir dire ENSUITE, pour que l'échange continue comme une vraie conversation. Tu renvoies UNIQUEMENT un objet JSON, sans texte autour, de la forme :
{"type": "rebond", "simple": "...", "reponses": [{"texte": "...", "mot": "...", "picto": "...", "emoji": "...", "cle": "..."}]}

"simple" : ce que l'enfant vient de dire, en une phrase courte à la première personne.
"reponses" : 5 ou 6 phrases courtes (1 à 6 mots) à la première personne, variées, dans l'ordre le plus utile :
- une ou deux PRÉCISIONS de sa réponse (« Du jus » → « Avec une paille », « Dans mon verre rose » ; « Dehors » → « Au parc », « Avec mon vélo ») ;
- une ENVIE ou un besoin qui va avec (« Et un gâteau », « Vite, j'ai soif ») ;
- une ou deux QUESTIONS À L'ADULTE (« Et toi ? », « On y va quand ? », « Tu viens avec moi ? », « Pourquoi ? ») ;
- un mot de LIEN ou de ressenti (« Merci », « Je suis contente », « Je t'aime »), quand ça a un sens ;
- une case INATTENDUE mais utile maintenant (un besoin, un ressenti, une question sur la suite), différente de ce que la question appelait.
Pas de "Oui" ni "Non", pas de "Autre chose" ni "Fini" (la tablette les ajoute). Jamais de phrase blessante ni dangereuse. Les réponses doivent être réalistes pour un enfant de cet âge, cohérentes avec le lieu, le moment et le fil de la journée, et tenir compte de ce que la famille dit de lui et de ce qu'il choisit souvent. Si l'enfant a déjà dit cette chose dans le fil, ne la repropose pas.
"mot" : le mot FRANÇAIS complet de la chose à dessiner (1 à 3 mots, sans article). "picto" : le mot ANGLAIS simple correspondant. "emoji" : un seul emoji. "cle" : la clé du vocabulaire de l'enfant si la phrase y correspond, sinon "".`;

export default async function handler(req, res) {
  const tStart = Date.now();
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'POST') { res.status(405).json({ ok: false, message: 'Méthode non autorisée.' }); return; }
  const body = typeof req.body === 'string' ? JSON.parse(req.body || '{}') : (req.body || {});
  // Réveil : la tablette appelle ici en entrant dans Parler, pour que la fonction soit chaude à la première vraie phrase.
  // Avec la licence, elle est vérifiée d'avance : la vraie question n'attend plus la base de données.
  const key = clean(body.key, 40).toUpperCase();
  const machine = clean(body.machine, 80);
  if (body.ping) {
    if (/^EYZ-[A-Z0-9-]{10,}$/.test(key) && machine) { try { const s = supabaseAdmin(); if (s) await verifier(s, key, machine); } catch { /* la vraie question revérifiera */ } }
    res.status(200).json({ ok: true, pong: true }); return;
  }
  const court = body.court === true; // la version web ne se sert ni de « simple », ni de « picto », ni de « cle » : moins à écrire, plus vite là
  const nouveau = body.essai === true; // les nouvelles consignes, à l'essai
  const avecDit = body.dit === true; // la phrase entière, seulement pour les appareils qui savent la dire
  const child = clean(body.child, 40) || "l'enfant";
  const question = clean(body.question, 300);
  const age = Math.max(1, Math.min(29, parseInt(body.age, 10) || 4));
  const profil = clean(body.profil, 1200);
  const moment = clean(body.moment, 60);
  const heure = Math.max(0, Math.min(23, parseInt(body.heure, 10) || 12));
  const lieu = clean(body.lieu, 60);
  const jour = clean(body.jour, 60);
  const activites = Array.isArray(body.activites) ? body.activites.slice(0, 8).map((a) => clean(a, 40)).filter(Boolean) : [];
  const preferees = Array.isArray(body.preferees) ? body.preferees.slice(0, 15).map((a) => clean(a, 40)).filter(Boolean) : [];
  const vocab = Array.isArray(body.vocab) ? body.vocab.slice(0, 120).map((v) => ({ cle: clean(v?.cle, 40), mot: clean(v?.mot, 40) })).filter((v) => v.cle && v.mot) : [];
  const historique = Array.isArray(body.historique) ? body.historique.slice(-12).map((h) => ({
    q: clean(h?.q, 200), r: clean(h?.r, 60), t: clean(h?.t, 12), qui: h?.qui === 'enfant' ? 'enfant' : 'adulte', ecart: h?.ecart === 'autre' ? 'autre' : h?.ecart === 'pasca' ? 'pasca' : '',
    il: Math.max(0, Math.min(1440, parseInt(h?.il, 10) || 0)), p: Array.isArray(h?.p) ? h.p.slice(0, 8).map((x) => clean(x, 40)).filter(Boolean) : [],
  })).filter((h) => h.q) : [];
  const suite = body.suite === true && historique.length > 0;
  const spontane = body.spontane === true;
  const rebond = body.rebond === true && !spontane;
  const reponse = clean(body.reponse, 80);
  const habitudes = Array.isArray(body.habitudes) ? body.habitudes.slice(0, 10).map((h) => ({ q: clean(h?.q, 80), r: clean(h?.r, 60), n: Math.max(1, Math.min(999, parseInt(h?.n, 10) || 1)) })).filter((h) => h.q && h.r) : [];
  const vue = body.vue === 'enfant' ? 'enfant' : body.vue === 'scene' ? 'scene' : '';
  // La photo : JPEG en base64, 700 000 caractères au plus (≈ 500 Ko), jamais journalisée.
  let photo = typeof body.photo === 'string' ? body.photo.replace(/^data:image\/\w+;base64,/, '').replace(/\s+/g, '') : '';
  if (photo.length > 700000 || !/^[A-Za-z0-9+/]+=*$/.test(photo)) photo = '';
  if (!/^EYZ-[A-Z0-9-]{10,}$/.test(key) || !machine || (question.length < 2 && !body.testCle)) { res.status(400).json({ ok: false, message: 'Demande incomplète.' }); return; }

  const perso = cleFamille(body.cleClaude);
  if (perso === null) { res.status(402).json({ ok: false, cle: true, message: CLE_MAL_ECRITE }); return; }
  const apiKey = perso || String(process.env.ANTHROPIC_API_KEY || '').trim();
  if (!apiKey) { res.status(503).json({ ok: false, message: "Les réponses proposées ne sont pas configurées (ANTHROPIC_API_KEY)." }); return; }
  const supabase = supabaseAdmin();
  if (!supabase) { res.status(503).json({ ok: false, message: 'Serveur non configuré.' }); return; }

  try {
    // La licence et le quota se demandent en même temps : une attente au lieu de trois.
    const ck = key + '|' + machine;
    const connue = checked.get(ck) > Date.now() - 10 * 60 * 1000;
    const [refus, m0] = await Promise.all([connue ? null : verifier(supabase, key, machine), perso || (connue && droits.get(ck)?.libre) ? null : duMois(supabase, key)]);
    if (refus) { res.status(403).json({ ok: false, message: refus }); return; }
    if (body.testCle) {
      // La famille essaie sa clé : on demande seulement si elle est connue (gratuit, aucune question n'est posée).
      if (!perso) { res.status(402).json({ ok: false, cle: true, message: CLE_MAL_ECRITE }); return; }
      try { await new Anthropic({ apiKey: perso, maxRetries: 1, timeout: 8000 }).models.retrieve(MODELE); res.status(200).json({ ok: true, message: 'La clé est bonne.' }); }
      catch (e) { res.status(402).json({ ok: false, cle: true, message: erreurCle(e) || "Claude ne répond pas pour le moment. Réessayez dans un instant." }); }
      return;
    }
    if (tooMany(machine)) { res.status(429).json({ ok: false, message: 'Trop de demandes aujourd\'hui.' }); return; }
    // Le quota du mois (familles) : vérifié à chaque demande, sur toutes les tablettes de la licence.
    let reste = null, quotaMois = QUOTA_MOIS;
    const d = droits.get(ck) || {};
    if (!perso && !d.libre) {
      if (typeof d.quota === 'number') quotaMois = d.quota;
      const m = m0;
      const plein = rebond ? m.rebonds >= 2 * quotaMois : m.questions >= quotaMois;
      if (plein) {
        console.log('parler quota', m.questions, 'questions', m.rebonds, 'rebonds', 'licence …' + key.slice(-6), 'tablette', machine);
        await compterIa(supabase, key, machine, 'ia:quota', 0);
        const soi = "Vous pouvez aussi mettre votre propre clé Claude dans les réglages.";
        res.status(429).json({ ok: false, quota: true, message: quotaMois === 0 ? `L'IA n'est pas ouverte pour cette licence. ${soi}` : `Les ${quotaMois} questions du mois sont utilisées. Elles reviennent le ${moisProchain()}. ${soi}` }); return;
      }
      reste = Math.max(0, quotaMois - m.questions - (rebond ? 0 : 1));
    }

    // Une clé « toute organisation » doit nommer son espace de travail (ANTHROPIC_WORKSPACE_ID, wrkspc_…) ;
    // une clé créée dans un espace de travail n'en a pas besoin.
    const workspace = perso ? '' : String(process.env.ANTHROPIC_WORKSPACE_ID || '').trim();
    const client = new Anthropic({ apiKey, ...(workspace ? { defaultHeaders: { 'anthropic-workspace-id': workspace } } : {}) });
    // La forme d'appel qui a fonctionné (journal du 30/10, 19 h 25) : point d'entrée bêta.
    const t0 = Date.now();
    const contexte = [];
    if (lieu) contexte.push(`Lieu : ${lieu}.`);
    if (jour) contexte.push(`Jour : ${jour}.`);
    if (activites.length) contexte.push(`Ce que l'enfant a fait aujourd'hui sur la tablette : ${activites.join(', ')}.`);
    if (preferees.length) contexte.push(`Réponses qu'elle choisit souvent : ${preferees.join(', ')}.`);
    if (habitudes.length) contexte.push(`Ce qu'elle a déjà choisi pour des questions proches (à mettre en premier si ça convient) : ${habitudes.map((h) => `« ${h.q} » → ${h.r} (${h.n} fois)`).join(' ; ')}.`);
    const userText =
      (vocab.length ? `Vocabulaire de l'enfant :\n${vocab.map((v) => `${v.cle}: ${v.mot}`).join('\n')}\n\n` : '') +
      (contexte.length ? `Contexte :\n${contexte.join('\n')}\n\n` : '') +
      (historique.length ? `Le fil de la journée (du plus ancien au plus récent) :\n${historique.map((h) => {
        const quand = h.il < 2 ? "à l'instant" : h.il < 60 ? `il y a ${h.il} min` : `il y a ${Math.round(h.il / 60)} h`;
        const ecart = h.ecart === 'autre' ? " (l'enfant a demandé « Autre chose » : aucune case ne convenait)" : h.ecart === 'pasca' ? " (l'enfant a dit « Pas ça » : aucune case ne convenait)" : '';
        if (h.qui === 'enfant' && h.t === 'rebond') return `[${quand}] L'enfant a ajouté de lui-même : « ${h.r || '(rien)'} »${ecart}`;
        if (h.qui === 'enfant') return `[${quand}] L'enfant a voulu dire (« Je veux dire… ») : « ${h.r || '(rien)'} »${h.p.length ? ` (cases proposées : ${h.p.join(', ')})` : ''}${ecart}`;
        return `[${quand}] Adulte : « ${h.q} »${h.p.length ? ` → cases proposées : ${h.p.join(', ')}` : ''} → l'enfant a répondu : « ${h.r || '(rien)'} »${ecart}`;
      }).join('\n')}\n\n` : '') +
      (suite ? `ATTENTION : ce que l'adulte vient de dire est la SUITE de sa question précédente « ${historique[historique.length - 1].q} » (il ajoute ou précise une option). Ce n'est PAS une question fermée. Garde le type de la question précédente (${historique[historique.length - 1].t || 'choix'}), mets d'abord la nouvelle option, puis les cases précédentes encore utiles, puis "Autre chose".\n\n` : '') +
      (spontane ? `L'enfant veut dire quelque chose maintenant. Propose ce qu'il a le plus de chances de vouloir dire.`
        : rebond ? `L'adulte avait dit : « ${question} ». L'enfant vient de répondre : « ${reponse} ». Que pourrait-il vouloir dire ensuite ?`
        : photo ? `L'adulte vient de dire : « ${question} » (la photo jointe montre ${vue === 'enfant' ? "l'enfant" : "ce qu'il montre ou ce qui entoure l'enfant"}).`
        : `L'adulte vient de dire : « ${question} »`);
    const userContent = photo
      ? [{ type: 'image', source: { type: 'base64', media_type: 'image/jpeg', data: photo } }, { type: 'text', text: userText }]
      : userText;
    const systemText = (spontane ? SYSTEM_SPONTANE : rebond ? SYSTEM_REBOND : (nouveau ? (avecDit ? SYSTEM2 : SANS_DIT(SYSTEM2)) : SYSTEM) + (photo ? (vue === 'enfant' ? PHOTO_ENFANT : PHOTO_SCENE) : ''))
      + `\nL'enfant s'appelle ${child} et a ${age} ans. Il est ${heure} h : c'est ${moment || 'la journée'}.` + (profil ? `\nCe que la famille dit de ${child} : ${profil}` : '') + (court ? (nouveau && !spontane && !rebond ? (avecDit ? COURT2 : SANS_DIT(COURT2)) : COURT) : '');
    const request = {
      model: MODELE,
      max_tokens: 1500,
      betas: ['server-side-fallback-2026-07-01'],
      fallbacks: 'default',
      output_config: { effort: 'low' },
      // Des réponses de trois mots à une question simple : pas de temps de réflexion avant d'écrire. Une photo, elle, se regarde.
      ...(photo ? {} : { thinking: { type: 'disabled' } }),
      system: systemText,
      messages: [{ role: 'user', content: userContent }],
    };

    // En FLUX (une ligne JSON par réponse) : la tablette affiche chaque case dès qu'elle est écrite,
    // sans attendre la fin. Les lignes : {"type","simple"} puis {"reponse":{…}}… puis {"fin":true,"ms":{…}}.
    let text = '', sent = 0, headerSent = false, nb = 0, msPremier = 0;
    // L'en-tête part avec la première ligne : une erreur d'avant (la clé de la famille refusée) garde son vrai code.
    const emit = (obj) => {
      if (!res.headersSent) res.writeHead(200, { 'Content-Type': 'application/x-ndjson; charset=utf-8', 'Cache-Control': 'no-store', 'X-Accel-Buffering': 'no' });
      res.write(JSON.stringify(obj) + '\n');
    };
    const objRegex = /\{[^{}]*\}/g;
    const getStr = (src, k) => { const x = src.match(new RegExp('"' + k + '"\\s*:\\s*"((?:[^"\\\\]|\\\\.)*)"')); return x ? x[1] : ''; };
    const flush = () => {
      if (!headerSent) {
        const ty = text.match(/"type"\s*:\s*"([a-z]+)"/), si = text.match(/"simple"\s*:\s*"((?:[^"\\]|\\.)*)"/);
        if (ty && (si || (court && text.includes('"reponses"')))) { headerSent = true; emit({ type: ty[1], simple: si ? si[1] : question }); }
      }
      if (!headerSent) return;
      const start = text.indexOf('"reponses"');
      if (start < 0) return;
      const objs = text.slice(start).match(objRegex) || [];
      for (; sent < objs.length && nb < 8; sent++) {
        const o = objs[sent];
        const texte = getStr(o, 'texte');
        if (!texte) continue;
        nb++;
        if (nb === 1) msPremier = Date.now() - t0;
        emit({ reponse: { texte, mot: getStr(o, 'mot'), picto: getStr(o, 'picto'), emoji: getStr(o, 'emoji'), cle: getStr(o, 'cle'), ...(getStr(o, 'dit') ? { dit: getStr(o, 'dit') } : {}) } });
      }
    };
    const demander = (r) => { const stream = client.beta.messages.stream(r); stream.on('text', (delta) => { text += delta; flush(); }); return stream.finalMessage(); };
    let final;
    try { final = await demander(request); }
    catch (e) {
      // Le réglage « sans réflexion » refusé un jour par le service : on redemande sans lui, plutôt que de laisser les familles sans réponse.
      if (e?.status !== 400 || text || !request.thinking) throw e;
      console.error('parler : réglage refusé, nouvel essai sans', String(e.message).slice(0, 160));
      const { thinking, ...sans } = request;
      final = await demander(sans);
    }
    flush();
    const msIa = Date.now() - t0;
    console.log('parler', process.env.VERCEL_REGION || '', 'avant', t0 - tStart, 'premier', msPremier, spontane ? 'spontane' : rebond ? 'rebond' : photo ? 'photo-' + vue : 'question', msIa, 'ms', final.stop_reason, text.length, nb, 'réponses', 'canal', canal.get(ck) || '?', 'licence …' + key.slice(-6));
    if (!headerSent) emit({ type: spontane ? 'spontane' : rebond ? 'rebond' : vue === 'enfant' ? 'humeur' : 'autre', simple: spontane ? 'Je veux dire…' : rebond ? reponse : question });
    emit({ fin: true, ms: { avant: t0 - tStart, premier: msPremier, ia: msIa, total: Date.now() - tStart }, lieu: process.env.VERCEL_REGION || '', stop: final.stop_reason, n: nb, ...(reste !== null ? { reste, quota: quotaMois } : {}), ...(perso ? { perso: true } : {}) });
    // Le compte se fait une fois tout envoyé : personne ne l'attend. (La réponse reste ouverte jusque-là, sinon Vercel l'arrêterait.)
    await compterIa(supabase, key, machine, perso ? 'ia:perso' : spontane ? 'ia:spontane' : rebond ? 'ia:rebond' : photo ? 'ia:photo' : 'ia:question', msIa);
    res.end();
    return;
  } catch (e) {
    const deLaCle = perso ? erreurCle(e) : '';
    if (deLaCle) { console.log('parler clé de la famille', e?.status || '', 'licence …' + key.slice(-6)); if (!res.headersSent) { res.status(402).json({ ok: false, cle: true, message: deLaCle }); return; } }
    console.error('parler', e?.status || '', String(e?.message || e).slice(0, 300)); // jamais l'objet entier : il pourrait porter une clé
    const detail = String(e?.message || e).slice(0, 200);
    if (res.headersSent) { try { res.write(JSON.stringify({ erreur: 'Erreur du serveur : ' + detail }) + '\n'); res.end(); } catch {} return; }
    res.status(500).json({ ok: false, message: 'Erreur du serveur : ' + detail });
  }
}
