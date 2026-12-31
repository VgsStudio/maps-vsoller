// Gera public/cidades.json: [nome, lat, lng, população] a partir do GeoNames (CC BY 4.0).
import all from 'all-the-cities';
import { writeFileSync } from 'node:fs';
const min = c => (c.country === 'BR' ? 8000 : 25000);
const out = all.filter(c => c.population >= min(c))
  .map(c => [c.name, +c.loc.coordinates[1].toFixed(3), +c.loc.coordinates[0].toFixed(3), c.population]);
writeFileSync('public/cidades.json', JSON.stringify(out));
console.log(out.length, 'cidades');
