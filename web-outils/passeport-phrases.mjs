// Ce que l'enfant dira de quelqu'un, d'après ce que le parent tape. À relancer dès qu'on touche à site/web/js/passeport.js :
//   node web-outils/passeport-phrases.mjs
globalThis.location ??= { hostname: 'localhost' }; globalThis.localStorage ??= { getItem: () => null, setItem() {}, removeItem() {} };
const P = await import('../site/web/js/passeport.js');
let faux = 0, n = 0;
const voir = (quoi, eu, voulu) => { n++; if (eu !== voulu) { faux++; console.log('✗', quoi, '\n   dit    :', eu, '\n   voulu  :', voulu); } };
const une = (role, f, c) => (P.phrasesPersonne({ role, ...f }).find((p) => p.c === c) || {}).t || '';
// qui c'est
for (const [role, prenom, lien, t] of [
  ['tante', 'Julie', '', 'Voici ma tante Julie.'], ['tante', 'Julie', 'la sœur de maman', 'Voici ma tante Julie, la sœur de maman.'], ['tante', 'Julie', 'soeur de papa', 'Voici ma tante Julie, la soeur de papa.'],
  ['oncle', 'Paul', "C'est le frère de papa.", 'Voici mon oncle Paul, le frère de papa.'], ['oncle', '', '', 'Voici mon oncle.'], ['papa', 'Marc', '', "Voici mon papa. Il s'appelle Marc."], ['maman', '', '', 'Voici ma maman.'],
  ['mamie', 'Jeanne', 'maman de papa', 'Voici ma mamie Jeanne, la maman de papa.'], ['mamie', '', '', 'Voici ma mamie.'], ['frere', 'Tom', 'grand frère', 'Voici mon frère Tom, grand frère.'], ['cousin', 'Léo', 'le fils de Julie', 'Voici mon cousin Léo, le fils de Julie.'],
  ['chien', 'Rex', 'un berger australien', 'Voici mon chien Rex, un berger australien.'], ['chat', 'Filou', '', 'Voici mon chat Filou.'], ['aesh', 'Karine', '', 'Voici Karine, mon AESH.'], ['aesh', 'Karine', "celle qui m'aide en classe", "Voici Karine, mon AESH. C'est celle qui m'aide en classe."],
  ['kine', 'Anne', '', 'Voici Anne, mon kiné.'], ['maitresse', 'Sophie', '', 'Voici Sophie, ma maîtresse.'], ['nounou', 'Fatou', '', 'Voici ma nounou Fatou.'], ['copine', 'Inès', 'une amie de l’école', "Voici ma copine Inès, une amie de l'école."], ['marraine', 'Léa', 'Amie de maman', "Voici ma marraine Léa, l'amie de maman."],
]) voir(`${role}/${prenom}/${lien}`, une(role, { prenom, lien }, 'qui'), t);
// son surnom
for (const [v, t] of [['Tata Ju', "Son surnom, c'est Tata Ju."], ['« tata ju »', "Son surnom, c'est Tata ju."], ["on l'appelle Nonna", "Son surnom, c'est Nonna."], ['', '']]) voir('surnom ' + v, une('tante', { surnom: v }, 'surnom'), t);
// ce qu'elle fait, ce qu'il fait
for (const [role, v, t] of [
  ['tante', 'infirmière', 'Elle est infirmière.'], ['tante', 'Infirmière', 'Elle est infirmière.'], ['tante', 'elle est infirmière à l’hôpital', "Elle est infirmière à l'hôpital."], ['tante', "travaille à l'hôpital", "Elle travaille à l'hôpital."], ['oncle', 'il conduit des camions', 'Il conduit des camions.'], ['oncle', 'conduit un bus.', 'Il conduit un bus.'],
  ['oncle', 'boulanger', 'Il est boulanger.'], ['oncle', 'pompier', 'Il est pompier.'], ['oncle', 'policier', 'Il est policier.'], ['oncle', 'ouvrier', 'Il est ouvrier.'], ['papi', 'retraité', 'Il est retraité.'], ['papi', 'à la retraite', 'Il est à la retraite.'], ['cousin', 'au collège', 'Il est au collège.'], ['frere', 'en CE2', 'Il est en CE2.'],
  ['mamie', 'des gâteaux', 'Elle fait des gâteaux.'], ['mamie', 'la cuisine, le jardin', 'Elle fait la cuisine et le jardin.'], ['tante', "s'occupe des chevaux", "Elle s'occupe des chevaux."], ['aesh', "m'aide à manger", "Elle m'aide à manger."], ['aesh', "elle m'aide à l'école", "Elle m'aide à l'école."], ['kine', 'me masse les jambes', 'Il me masse les jambes.'],
  ['oncle', 'soigner les gens', "Ce qu'il fait, c'est soigner les gens."], ['tante', 'Métier : coiffeuse', 'Elle est coiffeuse.'], ['chien', 'dort sur mon lit', 'Il dort sur mon lit.'], ['tante', 'la maîtresse de Tom', 'Elle est la maîtresse de Tom.'], ['tante', 'aide-soignante', 'Elle est aide-soignante.'], ['oncle', 'chef de chantier', 'Il est chef de chantier.'], ['tante', 'garde des enfants', 'Elle garde des enfants.'], ['oncle', 'du vélo', 'Il fait du vélo.'], ['oncle', 'a un tracteur', 'Il a un tracteur.'], ['tante', 'les courses avec moi', 'Elle fait les courses avec moi.'], ['tante', 'le ménage', 'Elle fait le ménage.'], ['oncle', 'son métier c’est plombier', 'Il est plombier.'], ['tante', 'à l’université', "Elle est à l'université."], ['chat', 'il ronronne', 'Il ronronne.'], ['aesh', 'reste avec moi en classe', 'Elle reste avec moi en classe.'],
]) voir(`${role} fait ${v}`, une(role, { fait: v }, 'fait'), t);
// ce que j'aime avec elle
for (const [role, v, t] of [
  ['tante', 'faire des gâteaux', "Avec elle, j'aime faire des gâteaux."], ['papa', 'jouer au ballon, lire, danser', "Avec lui, j'aime jouer au ballon, lire et danser."], ['mamie', 'ses câlins', "J'aime ses câlins."], ['tante', 'les câlins', "Avec elle, j'aime les câlins."], ['oncle', 'il me fait rire', 'Il me fait rire.'], ['oncle', 'me fait rire', 'Il me fait rire.'],
  ['mamie', 'quand elle chante', "J'aime quand elle chante."], ['papi', 'on va au parc', 'Avec lui, on va au parc.'], ['tante', "j'aime bien se promener", "Avec elle, j'aime me promener."], ['tante', "J'aime jouer avec elle", "Avec elle, j'aime jouer avec elle."], ['chien', 'le caresser', "Avec lui, j'aime le caresser."], ['frere', 'son rire', "J'aime son rire."], ['tante', 'la piscine', "Avec elle, j'aime la piscine."],
]) voir(`${role} avec ${v}`, une(role, { avec: v }, 'avec'), t);
// où il habite
for (const [v, t] of [['à Lyon', 'Elle habite à Lyon.'], ['Lyon', 'Elle habite à Lyon.'], ['elle habite Lyon', 'Elle habite à Lyon.'], ['Le Mans', 'Elle habite au Mans.'], ['La Rochelle', 'Elle habite à La Rochelle.'], ['tout près', 'Elle habite tout près.'], ['avec nous', 'Elle habite avec nous.'], ['une ferme', 'Elle habite dans une ferme.'], ['Pas loin de chez nous', 'Elle habite pas loin de chez nous.'], ['en Bretagne', 'Elle habite en Bretagne.'], ['dans la même rue', 'Elle habite dans la même rue.'], ['à côté', 'Elle habite à côté.']]) voir('habite ' + v, une('tante', { habite: v }, 'habite'), t);
voir('plus', une('tante', { plus: 'elle a un grand chien noir' }, 'plus'), 'Elle a un grand chien noir.');
voir('elle, kiné', une('kine', { genre: 'f', fait: 'me masse' }, 'fait'), 'Elle me masse.');
voir('corrigée', une('tante', { fait: 'infirmière', corr: { fait: 'Elle soigne les bébés.' } }, 'fait'), 'Elle soigne les bébés.');
// le mot à dessiner
for (const [c, v, t] of [['fait', 'infirmière', 'infirmière'], ['fait', "travaille à l'hôpital", 'hôpital'], ['fait', 'conduit des camions', 'camions'], ['fait', 'boulanger', 'boulanger'], ['fait', 'des gâteaux', 'gâteaux'], ['avec', 'faire des gâteaux', 'gâteaux'], ['avec', 'jouer au ballon', 'ballon'], ['avec', 'la piscine', 'piscine'], ['habite', 'à Lyon', 'maison']]) voir('mot ' + v, P.phrasesPersonne({ role: 'tante', [c]: v }).find((p) => p.c === c).m, t);
// une fiche d'avant les détails : le prénom revient, la phrase écrite à la main reste
const r = (f) => { const x = P.reprendre(f); return `${x.prenom}|${JSON.stringify(x.corr)}|${P.phrasesPersonne(x)[0].t}`; };
voir('reprise tante', r({ role: 'tante', titre: 'Julie', sous: 'ma tante', texte: "C'est Julie, ma tante." }), 'Julie|{}|Voici ma tante Julie.');
voir('reprise papa', r({ role: 'papa', titre: 'Papa', sous: 'Marc', texte: "C'est mon papa. Il s'appelle Marc." }), "Marc|{}|Voici mon papa. Il s'appelle Marc.");
voir('reprise mamie', r({ role: 'mamie', titre: 'Mamie Jeanne', sous: '', texte: "C'est Mamie Jeanne." }), 'Jeanne|{}|Voici ma mamie Jeanne.');
voir('reprise sans prénom', r({ role: 'oncle', titre: 'Mon oncle', sous: '', texte: "C'est mon oncle." }), '|{}|Voici mon oncle.');
voir('phrase à la main', r({ role: 'tante', titre: 'Julie', sous: 'ma tante', texte: 'Tata Julie me fait rire !' }), 'Julie|{"qui":"Tata Julie me fait rire !"}|Tata Julie me fait rire !');
// une phrase n'est jamais coupée au milieu
const long = P.phrasesPersonne({ role: 'tante', prenom: 'Julie', lien: 'la sœur de maman', surnom: 'Tata Ju', fait: "travaille à l'hôpital avec les bébés qui viennent de naître", avec: 'faire des gâteaux au chocolat et regarder les livres', habite: 'à Lyon', plus: 'elle a un grand chien noir qui court partout dans le jardin' });
voir('bout à bout', String(P.bout(long).length <= 220 && /\.$/.test(P.bout(long))), 'true');
// ce que le parent tape d'un seul coup
for (const [dit, rub, t] of [['ma tante Julie', 'famille', 'Voici ma tante Julie.'], ['Tata Sophie', 'famille', 'Voici ma tante Sophie.'], ['papa', 'famille', 'Voici mon papa.'], ['Mamie Jeanne', 'famille', 'Voici ma mamie Jeanne.'], ['mon AESH Karine', 'ecole', 'Voici Karine, mon AESH.'], ['ma nounou Marie', 'aides', 'Voici ma nounou Marie.'], ['la piscine', 'aime', "J'aime la piscine."], ["je n'aime pas le bruit", 'pas', "Je n'aime pas le bruit."]]) { const f = P.deviner(dit, { prenom: 'Laura', age: '4' }); voir('deviner ' + dit, f.rub + ' ' + f.texte, rub + ' ' + t); }
console.log(`${n - faux} / ${n} phrases justes`); process.exit(faux ? 1 : 0);
