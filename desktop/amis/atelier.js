// L'ATELIER : tout ce qu'il faut pour dessiner un LOT d'amis (un fichier de lots/), c'est-à-dire les briques de kit.js
// (formes, visages, le petit personnage « perso ») et les aides de dessins.js (chapeaux CH, objets tenus OB, la bête assise
// « bete », l'oiseau « oiseau », le museau « nez », etc.).
//   const A = require('../atelier.js'); const { L, ami } = A.lot();
//   const { perso, bete, oiseau, TENUES, CH, path, circ, ligne /* … */ } = A;
//   ami('marmotte', () => bete({ … }));          // une clé (minuscules, sans accent, des tirets) et une fonction qui rend le dessin
//   module.exports = L;
const K = require('./kit.js'), D = require('./dessins.js');
module.exports = {
  ...K, ...D.outils,
  lot() { const L = {}; return { L, ami(cle, dessin) { if (L[cle]) throw new Error('clé en double dans le lot : ' + cle); if (typeof dessin !== 'function') throw new Error(cle + ' : le dessin doit être une fonction'); L[cle] = { dessin }; } }; },
};
