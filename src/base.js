// O que as telas compartilham: mapa, fontes, contagem e formatação.
import { CONFIG } from './config.js';
import { carregarFontes } from './cena.js';
import { Mapa } from './mapa.js';
export const mapa = new Mapa();
export const fontes = carregarFontes().catch(() => {});
export const calmo = matchMedia('(prefers-reduced-motion:reduce)').matches;
export const nf = x => Math.round(x).toLocaleString('pt-BR');
/** Conta só o nome do evento, sem identificar ninguém. */
export const contar = e => { if (CONFIG.metricas) navigator.sendBeacon?.(CONFIG.metricas, e); else if (import.meta.env.DEV) console.info('[evento]', e); };
