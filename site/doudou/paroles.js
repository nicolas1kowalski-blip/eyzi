// 💬 LA CONVERSATION : ce que l'enfant peut dire à son doudou, et ce qu'il répond. La même liste sur la tablette et sur le site.
// Six thèmes, huit phrases chacun, toujours à la même place. Une phrase a plusieurs réponses : on ne redit pas la dernière.
// Dans les textes : {prenom} l'enfant, {nom} le doudou, {e} le « e » d'une fille, {|} choisit « garçon|fille » : {gentil|gentille}.
// Une phrase : [clé, ce qui s'écrit et se dit, le mot du pictogramme, un emoji de secours]. « grand » : un adulte doit l'entendre.
export const THEMES = [
  ['bonjour', 'Bonjour', 'bonjour', '👋', [['bonjour', 'Bonjour !', 'bonjour', '👋'], ['cava', 'Comment ça va ?', 'comment ça va', '🙂'], ['nom', "Comment tu t'appelles ?", 'prénom', '🏷️'], ['manque', "Tu m'as manqué", 'penser', '💭'], ['merci', 'Merci !', 'merci', '🙏'], ['pardon', 'Pardon', 'pardon', '😔'], ['aurevoir', 'Au revoir !', 'au revoir', '👋'], ['nuit', 'Bonne nuit !', 'bonne nuit', '🌙']]],
  ['veux', 'Je voudrais', 'désirer', '🙏', [['v_bisou', 'Je voudrais un bisou', 'bisou', '😘'], ['v_calin', 'Je voudrais un câlin', 'câlin', '🤗'], ['v_chanson', 'Je voudrais une chanson', 'chanson', '🎵'], ['v_danse', 'Je voudrais danser', 'danser', '💃'], ['v_histoire', 'Je voudrais une histoire', 'histoire', '📖'], ['v_cache', 'Je voudrais jouer à cache-cache', 'cache-cache', '🙈'], ['v_mer', 'Je voudrais aller à la mer', 'mer', '🌊'], ['v_copain', 'Je voudrais voir ton copain', 'kangourou', '🦘']]],
  ['gentil', 'Des mots gentils', 'gentillesse', '💛', [['bravo', 'Bravo !', 'bravo', '👏'], ['aime', "Je t'aime", 'amour', '❤️'], ['beau', 'Tu es beau', 'beau', '✨'], ['drole', 'Tu es drôle', 'drôle', '😂'], ['fort', 'Tu es fort', 'fort', '💪'], ['gentil', 'Tu es gentil', 'gentil', '😊'], ['doux', 'Tu es tout doux', 'peluche', '🧸'], ['ami', 'Tu es mon ami', 'ami', '🤝']]],
  ['moi', 'Moi, je suis…', 'moi', '🙋', [['contente', 'Je suis {content|contente}', 'content', '😀'], ['triste', 'Je suis triste', 'triste', '😢'], ['fatigue', 'Je suis fatigué{e}', 'fatigué', '😴'], ['colere', 'Je suis en colère', 'en colère', '😠'], ['peur', "J'ai peur", 'peur', '😨'], ['mal', "J'ai mal", 'avoir mal', '🤕'], ['faim', "J'ai faim", 'faim', '🍽️'], ['soif', "J'ai soif", 'soif', '🥤']]],
  ['toi', 'Et toi ?', 'toi', '👉', [['t_faim', 'Tu as faim ?', 'faim', '🍽️'], ['t_fatigue', 'Tu es fatigué ?', 'fatigué', '😴'], ['t_peur', 'Tu as peur ?', 'peur', '😨'], ['t_aime', "Tu m'aimes ?", 'amour', '❤️'], ['t_fais', 'Tu fais quoi ?', 'faire', '❓'], ['t_ou', "Tu viens d'où ?", 'où habites-tu', '🌍'], ['t_couleur', 'Tu aimes quelle couleur ?', 'couleur', '🎨'], ['t_jouer', 'Tu veux jouer ?', 'jouer', '🎲']]],
  ['joue', 'On joue !', 'jouer', '🎲', [['j_saute', 'Saute !', 'sauter', '🤸'], ['j_danse', 'Danse !', 'danser', '💃'], ['j_tourne', 'Tourne !', 'tourner', '🌀'], ['j_vole', 'Envole-toi !', 'voler', '🦸'], ['j_galipette', 'Fais une galipette !', 'gymnastique', '🎪'], ['j_boomerang', 'Lance le boomerang !', 'lancer', '🪃'], ['j_lunettes', 'Mets tes lunettes !', 'lunettes de soleil', '🕶️'], ['j_rire', 'Fais-moi rire !', 'rire', '😂']]],
];
/** Les phrases du moment : elles prennent la place d'une autre, le temps d'une saison. */
const SAISONS = [[(m, j) => m === 12, 'nom', ['noel', 'Joyeux Noël !', 'Noël', '🎄']], [(m, j) => m === 1 && j <= 15, 'nom', ['annee', 'Bonne année !', 'bonne année', '🎉']]];

/** Une réponse : [ce qu'il dit, ce qu'il fait, la suite]. Suite : { oui, non } s'il pose une question ; { puis: [...] } s'il a plusieurs choses à dire. */
const REPONSES = {
  bonjour: (c) => [[`${c.heure < 18 ? 'Bonjour' : 'Bonsoir'} {prenom} ! Je suis content de te voir.`, 'coucou'], [`Coucou {prenom} ! Tu vas bien ?`, 'coucou', { oui: 'cava_oui', non: 'cava_non' }], [`Coucou {prenom} ! C'est moi !`, 'coucou'], [`Oh, {prenom} ! Je t'attendais !`, 'saute']],
  cava: () => [['Ça va très bien ! Et toi, ça va ?', 'oui', { oui: 'cava_oui', non: 'cava_non' }], ["Je suis en pleine forme ! Et toi, ça va ?", 'saute', { oui: 'cava_oui', non: 'cava_non' }]],
  cava_oui: () => [['Super ! Alors moi aussi !', 'saute'], ["Youpi ! J'aime quand tu vas bien.", 'danse']], cava_non: () => [['Oh… Je suis là. Tu veux un câlin ?', 'console', { oui: 'v_calin', non: 'reste' }]],
  nom: () => [["Je m'appelle {nom}. Et toi, tu es {prenom} !", 'coucou'], ["Moi, c'est {nom} ! C'est joli, {prenom}.", 'merci']],
  manque: () => [["Toi aussi, tu m'as manqué. Viens là !", 'calin'], ["Oh… moi, j'ai pensé à toi tout le temps.", 'timide']],
  merci: () => [['De rien, {prenom} !', 'merci'], ["Avec plaisir ! C'est toi que je remercie.", 'merci']], pardon: () => [["Ce n'est pas grave. On reste copains !", 'calin'], ["C'est oublié. Un petit bisou ?", 'console', { oui: 'v_bisou', non: 'reste' }]],
  aurevoir: () => [['Au revoir {prenom} ! À bientôt !', 'coucou'], ["À tout à l'heure ! Je t'attends ici.", 'bisou']], nuit: () => [['Bonne nuit {prenom}. Fais de beaux rêves.', 'dodo'], ['Dors bien. Je dors tout près de toi.', 'dodo']],
  noel: () => [['Joyeux Noël {prenom} ! Regarde, il neige !', 'noel'], ['Joyeux Noël ! Tu crois que le Père Noël va venir ?', 'noel']], annee: () => [['Bonne année {prenom} ! Plein de bisous !', 'saute'], ['Bonne année ! On fait la fête ?', 'danse']],

  v_bisou: () => [['Oh oui ! Un gros bisou pour toi !', 'bisou'], ['Mmmoua ! Et encore un !', 'bisou']], v_calin: () => [['Viens dans mes bras !', 'calin'], ['Un gros, gros câlin !', 'calin']], v_chanson: () => [['Je prends mon ukulélé. Écoute !', 'chanson'], ['Une chanson, rien que pour toi !', 'chanson']],
  v_danse: () => [['On danse ! Bouge avec moi !', 'danse'], ['Musique !', 'danse']], v_histoire: () => HISTOIRES.map((h) => ["Assieds-toi bien. Je te raconte.", 'histoire', { puis: h }]), v_cache: () => [['Je me cache ! Où je suis ?', 'cache'], ['Un, deux, trois… je me cache !', 'cache']],
  v_mer: () => [["À l'eau !", 'surf'], ['À la mer ! Je prends ma planche !', 'surf'], ['Tu entends les vagues ? On y va !', 'surf']], v_copain: () => [["Je l'appelle ! Kangourou !", 'copain'], ['Oh oui ! Le voilà qui arrive !', 'copain']],

  bravo: () => [['Merci {prenom} ! Je suis fier !', 'merci'], ['Bravo à toi aussi !', 'bravo'], ['Youpi ! On est les champions !', 'saute']], aime: () => [["Oh ! Moi aussi, je t'aime. Très, très fort.", 'timide'], ["Moi aussi, je t'aime {prenom}. Très, très fort.", 'calin'], ["Oh… mon cœur fait boum boum. Je t'aime aussi.", 'timide'], ["Je t'aime grand comme le ciel !", 'bisou']],
  beau: () => [['Oh… tu me fais rougir !', 'timide'], ['Merci ! Toi aussi, tu es {beau|belle}.', 'merci'], ['Attends, je prends la pose !', 'lunettes']], drole: () => [["Hi hi hi ! C'est toi qui me fais rire !", 'rigole'], ['Attends, regarde ça !', 'galipette']],
  fort: () => [['Regarde comme je suis fort !', 'courage'], ['Assez fort pour te protéger !', 'courage']], gentil: () => [['Toi aussi, tu es {gentil|gentille}. Très {gentil|gentille}.', 'timide'], ["Merci {prenom}. Ça me fait plaisir.", 'merci']],
  doux: () => [["C'est mon poil ! Tu peux me caresser.", 'timide'], ['Viens, on se fait un câlin tout doux.', 'calin']], ami: () => [["Et toi, tu es {mon ami|mon amie}. Pour toujours.", 'calin'], ['Oui ! Copains pour la vie !', 'saute']],

  contente: () => [['Youpi ! Moi aussi, je suis content !', 'saute'], ['Quand tu es {content|contente}, je danse !', 'danse']], triste: () => [['Je suis là. Tu veux un câlin ?', 'console', { oui: 'v_calin', non: 'reste' }], ['Oh, {prenom}… Je suis là. Tu veux un câlin ?', 'console', { oui: 'v_calin', non: 'reste' }], ["C'est dur, parfois. Je reste avec toi. Tu veux un bisou ?", 'console', { oui: 'v_bisou', non: 'reste' }]],
  fatigue: () => [['Tu es fatigué{e}. On se repose ensemble ?', 'oui', { oui: 'repos', non: 'doucement' }]], colere: () => [["Tu es en colère. Ça arrive. On souffle ensemble ?", 'console', { oui: 'souffle', non: 'reste' }], ["Je comprends. Tu as le droit. On respire tous les deux ?", 'oui', { oui: 'souffle', non: 'reste' }]],
  peur: () => [["N'aie pas peur, {prenom}. Je te protège !", 'courage'], ['Je suis là, avec ma force de super-doudou !', 'courage']], mal: () => [['Oh non… Un bisou magique ! Et on le dit à un grand.', 'bisou']], faim: () => [["Moi aussi, j'ai faim ! On le dit à un grand.", 'mange']], soif: () => [["Moi aussi ! On boit ? On le dit à un grand.", 'boit']],
  repos: () => [['Chut… On ferme les yeux.', 'dodo']], doucement: () => [["D'accord. Alors, tout doucement.", 'console']], souffle: () => [['On gonfle le ventre… et on souffle. Avec moi !', 'respire']], reste: () => [["D'accord. Je reste près de toi.", 'console']],

  t_faim: (c) => [[c.aime === 'miel' ? "Oh oui ! J'ai envie de miel !" : "Oh oui ! J'ai envie d'eucalyptus !", 'mange']], t_fatigue: () => [['Un petit peu… Je bâille.', 'dodo'], ['Non, pas du tout ! Regarde !', 'saute']], t_peur: () => [["La nuit, un petit peu. Mais pas avec toi !", 'courage'], ["Moi ? Jamais ! Enfin… presque jamais.", 'non']],
  t_aime: (c) => [[c.pays === 'australie' ? "Oh oui ! Grand comme toute l'Australie !" : 'Oh oui ! Grand comme toute la forêt !', 'calin'], ['Bien sûr ! De tout mon cœur de doudou.', 'bisou']], t_fais: () => [["Je t'attendais. Tu veux jouer ?", 'coucou', { oui: 'v_cache', non: 'reste' }], ['Je regardais le ciel, et je pensais à toi.', 'reflechit']],
  t_ou: (c) => [[c.pays === 'australie' ? "Je viens d'Australie. C'est très, très loin, là où sautent les kangourous." : 'Je viens de la forêt, là où il y a du miel.', 'raconte']], t_couleur: () => [["J'aime le bleu. Le bleu de la mer !", 'reflechit'], ["J'aime toutes les couleurs. Comme l'arc-en-ciel !", 'reflechit']],
  t_jouer: () => [['Oh oui ! On joue à cache-cache ?', 'saute', { oui: 'v_cache', non: 'j_danse' }], ['Toujours ! On va surfer ?', 'saute', { oui: 'v_mer', non: 'v_cache' }]],

  j_saute: () => [['Et hop ! Et hop !', 'saute'], ['De plus en plus haut !', 'saute']], j_danse: () => [['Regarde-moi danser !', 'danse'], ['Allez, musique !', 'danse']], j_tourne: () => [['Ouh là là, ça tourne !', 'tourne']], j_vole: () => [["Super-doudou s'envole !", 'super'], ['Accroche-toi, je décolle !', 'super']],
  j_galipette: () => [['Attention… galipette !', 'galipette']], j_boomerang: () => [['Il part… et il revient !', 'boomerang']], j_lunettes: () => [['Alors, je suis comment ?', 'lunettes'], ['La classe, non ?', 'lunettes']], j_rire: () => BLAGUES.map((b) => [b[0], 'reflechit', { puis: [b[1]], fin: 'rigole' }]),
  oui: () => [['Oui !', 'oui'], ['Oh oui, oui, oui !', 'oui']], non: () => [["Non ? D'accord !", 'non']], stop: () => [["D'accord, j'arrête.", 'stop']], ecoute: () => [["Je t'écoute !", 'oui'], ['Oh, raconte-moi !', 'oui'], ["Ah bon ? C'est intéressant !", 'reflechit']],
};
const BLAGUES = [['Que dit un escargot sur le dos d\'une tortue ?', 'Youhou, ça va vite !'], ['Que fait une fraise sur un cheval ?', 'Tagada, tagada, tagada !'], ['Quel animal est toujours content ?', 'Le hibou, parce que sa femme est chouette !'], ["Qu'est-ce qui est jaune et qui attend ?", 'Jonathan !'], ["Que dit un citron qui fait un hold-up ?", 'Plus un zeste !']];
const HISTOIRES = [
  ['Il était une fois, une petite étoile.', 'Elle habitait tout en haut du ciel, et elle voulait un ami.', 'Un soir, elle a vu une fenêtre allumée.', 'Derrière, il y avait un enfant, avec son doudou.', 'Depuis, chaque soir, ils se disent bonne nuit.'],
  ['Il était une fois une petite étoile qui avait peur du noir.', 'Toute la nuit, elle fermait les yeux.', 'Un soir, un enfant lui a dit : bonsoir, petite étoile !', 'Alors elle a ouvert les yeux, et elle a brillé très fort.', "Depuis, le noir n'est plus jamais tout noir."],
  ['Il était une fois un petit kangourou qui ne savait pas sauter.', 'Il essayait, et boum, il tombait.', 'Son ami lui a dit : saute dans mes bras !', 'Il a sauté… haut, très haut, jusqu\'à son ami.', "Et depuis, il n'a plus jamais arrêté."],
  ['Il était une fois une petite vague qui cherchait une amie.', "Elle a demandé au poisson, mais il dormait.", 'Elle a demandé au bateau, mais il partait.', 'Sur la plage, elle a trouvé un coquillage.', "Colle ton oreille : tu entends ? Ils se parlent encore."],
];
export const GRANDS = { mal: 'a mal', faim: 'a faim', soif: 'a soif' };

const dernieres = new Map();
/** Les mots mis à la bonne personne : prénom, fille ou garçon. */
export function accorder(t, c = {}) { let s = t.replace(/\{([^{}|]*)\|([^{}|]*)\}/g, (_, g, f) => (c.garcon ? g : f)).replace(/\{e\}/g, c.garcon ? '' : 'e').replace(/\{nom\}/g, c.nom || 'Doudou'); return c.prenom ? s.replace(/\{prenom\}/g, c.prenom) : s.replace(/,? ?\{prenom\}(?=[ .!?…,]|$)/g, '').replace(/^ /, ''); }
/** Les thèmes d'aujourd'hui, avec les bons accords : [clé, nom, mot, emoji, [[clé, phrase, mot, emoji], …]]. */
export function themes(c = {}) { const d = c.date || new Date(), m = d.getMonth() + 1, j = d.getDate(), S = SAISONS.filter(([q]) => q(m, j)); return THEMES.map(([k, nom, mot, emo, l]) => [k, nom, mot, emo, l.map((p) => { const s = S.find((x) => x[1] === p[0]); const q = s ? s[2] : p; return [q[0], accorder(q[1], c), q[2], q[3]]; })]); }
/** Ce qu'il répond : { cle, texte, geste, oui, non, puis, fin, grand }. */
export function repondre(cle, c = {}) { const l = (REPONSES[cle] || REPONSES.ecoute)({ heure: new Date().getHours(), ...c }); let i = Math.floor(Math.random() * l.length); if (l.length > 1 && i === dernieres.get(cle)) i = (i + 1) % l.length; dernieres.set(cle, i); const [texte, geste, plus = {}] = l[i]; return { cle, texte: accorder(texte, c), geste, ...plus, puis: (plus.puis || []).map((x) => accorder(x, c)), grand: GRANDS[cle] || '' }; }

/** Une phrase libre (dite avec le grand tableau « Parler ») : de quoi elle parle. '' si on ne sait pas. */
const COMPRIS = [[/\b(au revoir|a bientot|a demain|salut on y va)\b/, 'aurevoir'], [/\b(bonne nuit|dormir|dodo)\b/, 'nuit'], [/joyeux noel|\bnoel\b/, 'noel'], [/bonne annee/, 'annee'], [/\b(bonjour|bonsoir|coucou|salut|hello)\b/, 'bonjour'], [/\b(ca va|comment vas)\b/, 'cava'], [/t'?appelles|ton nom|ton prenom/, 'nom'], [/\bmerci\b/, 'merci'], [/\b(pardon|desole|excuse)/, 'pardon'], [/manque/, 'manque'],
  [/j'?ai mal|\bmal\b|douleur|bobo/, 'mal'], [/pas (peur|triste|fatigue|en colere|faim|soif)/, 'ecoute'], [/\bpeur\b/, 'peur'], [/\btriste\b|pleure/, 'triste'], [/colere|enerve|fache/, 'colere'], [/fatigue/, 'fatigue'], [/\bfaim\b|manger|gouter/, 'faim'], [/\bsoif\b|boire|de l'eau/, 'soif'], [/content|heureu|joyeu|\bjoie\b/, 'contente'],
  [/bisou/, 'v_bisou'], [/calin/, 'v_calin'], [/histoire|livre|\blire\b/, 'v_histoire'], [/chans|chante|musique/, 'v_chanson'], [/danse/, 'v_danse'], [/cache/, 'v_cache'], [/\bmer\b|plage|vague|surf|nager|piscine/, 'v_mer'], [/kangourou|copain|copine/, 'v_copain'], [/je t'?aime|\baime\b.*\btoi\b/, 'aime'], [/bravo/, 'bravo'], [/\bbeau\b|\bbelle\b|joli/, 'beau'], [/drole|\brire\b|blague|rigol/, 'j_rire'], [/\bfort\b/, 'fort'], [/gentil/, 'gentil'], [/doux/, 'doux'], [/\bami/, 'ami'], [/saute/, 'j_saute'], [/tourne/, 'j_tourne'], [/vole/, 'j_vole'], [/galipette/, 'j_galipette'], [/lunettes/, 'j_lunettes'], [/jouer|\bjeu/, 't_jouer'], [/\b(stop|arrete)/, 'stop'], [/^oui\b/, 'oui'], [/^non\b/, 'non']];
export function comprendre(texte) { const t = String(texte || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[’‘]/g, "'").replace(/[!?.,;:«»"…]+/g, ' ').replace(/\s+/g, ' ').trim(); return t ? COMPRIS.find(([r]) => r.test(t))?.[1] || '' : ''; }
export const CLES = Object.keys(REPONSES), GESTES_PARLES = () => [...new Set(CLES.flatMap((k) => REPONSES[k]({ heure: 10 }).flatMap((r) => [r[1], r[2]?.fin]).filter(Boolean)))];

/**
 * La conversation, tour par tour. L'enfant dit une phrase ; il écoute, la main à l'oreille ; il finit ce qu'il faisait ; il répond,
 * en gestes et en mots ; et parfois il pose une question. Une nouvelle phrase de l'enfant passe toujours devant.
 * o : D (le doudou), contexte() ; dire(texte) → promesse, quand c'est dit ; bulle(texte) ; question(oui, non) ou question() ; grand(quoi)
 */
export class Dialogue {
  constructor(o) { Object.assign(this, o); this.jeton = 0; this.avant = ''; this.D.bulle((t) => { this.bulle(t); this.dire(t); }); }
  async attendre(ms) { await new Promise((ok) => setTimeout(ok, ms)); }
  /** cle : la phrase ; enfant : une promesse, tenue quand la tablette a fini de la dire à voix haute. */
  async dit(cle, enfant = null) {
    const j = ++this.jeton, D = this.D; this.question(); D.parler(0); clearTimeout(this.fin); if (cle === 'encore') cle = this.avant || 'ecoute';
    if (cle === 'stop') { D.arreter(); this.bulle(''); await enfant; if (j === this.jeton) await this.repond(cle, j); return; }
    if (D.occupe) this.bulle('…'); else { this.bulle(''); D.ecouter(14); } await enfant; await this.attendre(250);
    for (let i = 0; i < 160 && D.occupe && j === this.jeton; i++) await this.attendre(150); if (j === this.jeton) await this.repond(cle, j);
  }
  async replique(t, j) { this.bulle(t); this.D.parler(1.2 + t.length * 0.085); await this.dire(t); if (j === this.jeton) this.D.parler(0); return j === this.jeton; }
  async repond(cle, j) {
    const D = this.D, c = this.contexte(), r = repondre(cle, c); if (!['oui', 'non', 'stop', 'ecoute', 'reste'].includes(cle)) this.avant = cle; if (r.grand) this.grand(`${c.prenom || "L'enfant"} ${r.grand}.`);
    if (cle !== 'stop') { if (['lunettes', 'casquette', 'chapeau'].includes(r.geste)) { D.porter(r.geste, true); this.habits?.(); D.faire('style'); } else D.faire(r.geste); }
    if (r.puis.length) D.tenir(90); if (r.oui) this.question(r.oui, r.non); if (!await this.replique(r.texte, j)) return; for (const t of r.puis) { await this.attendre(350); if (j !== this.jeton || !await this.replique(t, j)) return; }
    D.tenir(0); if (r.fin) D.faire(r.fin); if (r.oui) { for (let i = 0; i < 60 && D.occupe && j === this.jeton; i++) await this.attendre(150); if (j === this.jeton) D.ecouter(9); } this.fin = setTimeout(() => { if (j === this.jeton) this.bulle(''); }, r.oui ? 9000 : 2600);
  }
}
