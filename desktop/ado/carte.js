// Les cartes : vrais contours des pays (Natural Earth, domaine public, par le paquet npm world-atlas).
// Les paquets npm (world-atlas, topojson-client, d3-geo) ne servent qu'à fabriquer les images : MODULES=/chemin/vers/node_modules
const M = process.env.MODULES || 'node_modules';
const { feature } = require(M + '/topojson-client');
const monde = require(M + '/world-atlas/countries-50m.json'), gros = require(M + '/world-atlas/countries-110m.json');
const pays = feature(monde, monde.objects.countries).features, paysGros = feature(gros, gros.objects.countries).features;
let geo; const charge = async () => { geo = geo || await import(M + '/d3-geo/dist/d3-geo.mjs'); return geo; };
const f = (d) => (d || '').replace(/(\d+\.\d)\d+/g, '$1');

function vue({ centre, echelle, x, y }) {
  const p = geo.geoConicConformal().rotate([-centre[0], 0]).center([0, centre[1]]).parallels([44, 49]).scale(echelle).translate([x, y]).clipExtent([[-60, -60], [1660, 960]]), t = geo.geoPath(p);
  return { point: (l) => p(l), pays: (nom, c, trait, w) => pays.filter((q) => nom ? q.properties.name === nom : true).map((q) => `<path d="${f(t(q))}" fill="${c}" stroke="${trait}" stroke-width="${w}" stroke-linejoin="round"/>`).join('') };
}
function globe({ centre, rayon, x, y, mer = '#2F7FC1', terre = '#7DBF6A' }) {
  const p = geo.geoOrthographic().rotate([-centre[0], -centre[1]]).scale(rayon).translate([x, y]).clipAngle(90), t = geo.geoPath(p);
  return `<circle cx="${x}" cy="${y}" r="${rayon}" fill="${mer}"/>` + (rayon > 600 ? pays : paysGros).map((q) => `<path d="${f(t(q))}" fill="${terre}"/>`).join('') + `<path d="M${x + rayon * .25} ${y - rayon * .968}A${rayon} ${rayon} 0 0 1 ${x + rayon * .25} ${y + rayon * .968}A${rayon * 1.35} ${rayon * 1.35} 0 0 0 ${x + rayon * .25} ${y - rayon * .968}Z" fill="#0D1130" opacity=".18"/>`;
}
function planisphere({ x = 800, y = 500, echelle = 255, terre = '#7DBF6A', trait = '#5FA055' } = {}) {
  const p = geo.geoNaturalEarth1().rotate([-10, 0]).scale(echelle).translate([x, y]), t = geo.geoPath(p);
  return { point: (l) => p(l), dessin: paysGros.filter((q) => q.properties.name !== 'Antarctica').map((q) => `<path d="${f(t(q))}" fill="${terre}" stroke="${trait}" stroke-width="1.2" stroke-linejoin="round"/>`).join('') };
}
module.exports = { charge, vue, globe, planisphere };
