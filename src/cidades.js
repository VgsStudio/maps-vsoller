import { km } from './geo.js';
let lista;
export const carregarCidades = async () => (lista ??= await fetch('/cidades.json').then(r => r.json()).catch(() => []));
/**
 * Cidade que a pessoa reconheceria: população pesa mais que distância.
 * Com `exata`, uma cidade cujo centro está a menos de 3 km ganha direto (Aparecida, e não a vizinha maior).
 */
export function cidadePerto(p, C, { raio = 25, exata = true } = {}) {
  let m = null, nota = -99, perto = null, dp = 3; const dl = raio / 111;
  for (const c of C) {
    if (Math.abs(c[1] - p[0]) > dl) continue;
    const d = km(p, [c[1], c[2]]); if (d > raio) continue;
    if (exata && d < dp) { dp = d; perto = c; }
    const s = Math.log10(c[3] + 10) - d / 20;
    if (s > nota) { nota = s; m = c; }
  }
  const c = perto ?? m;
  return c ? { nome: c[0], p: [c[1], c[2]] } : null;
}
