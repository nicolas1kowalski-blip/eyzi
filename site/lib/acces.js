// QUI PAIE L'IA ET LA VOIX EN LIGNE, licence par licence.
//
//  1) La famille a mis SA clé Claude : c'est elle qui sert, sans limite d'Eyzi. Elle arrive avec chaque question, sert le
//     temps de la poser, et n'est ni enregistrée ni journalisée.
//  2) Sinon, ce que l'éditeur a ouvert pour cette licence, depuis la page d'administration : sans limite, tant de
//     questions par mois, ou rien. Par défaut, le quota commun (PARLER_QUOTA_MOIS).
//
// Ce choix est rangé dans la colonne « modules » de la licence, à côté des mondes : « ia-libre », « ia-0 », « ia-500 »,
// « azure » (la voix et l'écoute prêtées par Eyzi). L'application ne regarde là que les mondes : elle ignore ces mots.
// Les licences du canal « test » (l'éditeur) et les anciennes listes PARLER_LICENCES / AZURE_LICENCES restent ouvertes.
const liste = (v) => String(v || '').toUpperCase().split(',').map((k) => k.trim()).filter(Boolean);
const mots = (modules) => String(modules || '').toLowerCase().split(/[,; ]+/).filter(Boolean);
const estAcces = (m) => m === 'azure' || /^ia-(libre|\d{1,5})$/.test(m);

/** lic : { key, channel, modules }. Rend { libre, quota (null : le quota commun), azure, choix ('' | 'libre' | '0' | '500'…), office }. */
export function acces(lic) {
  const m = mots(lic.modules), key = String(lic.key || '').toUpperCase();
  const ia = (m.find((x) => x.startsWith('ia-') && estAcces(x)) || '').slice(3);
  const listee = liste(process.env.PARLER_LICENCES).includes(key), office = lic.channel === 'test' || listee;
  return {
    libre: office || ia === 'libre',
    quota: ia && ia !== 'libre' ? parseInt(ia, 10) : null,
    azure: office || m.includes('azure') || liste(process.env.AZURE_LICENCES).includes(key),
    choix: ia, office,
  };
}

/** Les mondes seuls, sans les accès (pour les montrer). */
export const mondesSeuls = (modules) => mots(modules).filter((x) => !estAcces(x)).join(',');

/** Remplace les accès (choix.ia, choix.azure) ou les mondes (choix.mondes) sans toucher au reste. */
export function modulesAvec(modules, choix) {
  const avant = mots(modules);
  const mondes = choix.mondes !== undefined ? mots(choix.mondes) : avant.filter((x) => !estAcces(x));
  let ia = avant.filter((x) => x.startsWith('ia-') && estAcces(x)), azure = avant.includes('azure');
  if (choix.ia !== undefined) ia = choix.ia === '' ? [] : ['ia-' + choix.ia].filter(estAcces);
  if (choix.azure !== undefined) azure = !!choix.azure;
  return [...(mondes.length ? mondes : ['jouer', 'apprendre', 'parler']), ...ia.slice(0, 1), ...(azure ? ['azure'] : [])].join(',');
}

/** La clé Claude de la famille : '' s'il n'y en a pas, null si elle est mal écrite. */
export function cleFamille(v) {
  const c = String(v || '').trim();
  if (!c) return '';
  return /^sk-ant-[A-Za-z0-9_-]{20,200}$/.test(c) ? c : null;
}

export const CLE_MAL_ECRITE = "Votre clé Claude est mal écrite : elle commence par « sk-ant- ». Recopiez-la en entier.";

/** Ce que l'IA a répondu à la clé d'une famille, en clair ; '' si l'erreur ne vient pas de la clé. */
export function erreurCle(e) {
  const t = String(e?.message || '');
  if (/credit balance|billing/i.test(t)) return "Votre compte Claude n'a plus de crédit. Rechargez-le sur platform.claude.com.";
  if (e?.status === 401) return 'Votre clé Claude est refusée : elle est fausse, ou elle a été supprimée.';
  if (e?.status === 403) return "Votre clé Claude n'a pas le droit de se servir de ce modèle.";
  if (e?.status === 429) return 'Votre compte Claude a atteint sa limite. Réessayez dans un moment.';
  return '';
}
