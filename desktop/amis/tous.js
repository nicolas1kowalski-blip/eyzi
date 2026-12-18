// TOUS LES AMIS DESSINÉS ICI : ceux de dessins.js, puis ceux des lots (lots/*.js, dans l'ordre des noms de fichiers).
const fs = require('fs'), path = require('path');
const D = require('./dessins.js');
const TOUS = { ...D };
const dossier = path.join(__dirname, 'lots');
for (const f of (fs.existsSync(dossier) ? fs.readdirSync(dossier) : []).filter(f => f.endsWith('.js')).sort()) {
  for (const [c, v] of Object.entries(require('./lots/' + f))) {
    if (TOUS[c]) throw new Error(`« ${c} » est dessiné deux fois (lots/${f})`);
    TOUS[c] = v;
  }
}
module.exports = TOUS;
