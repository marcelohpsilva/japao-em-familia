// Luz do dia: a cor do céu e a cor que ela joga em cada folha de papel, por hora.
// Tudo é interpolado, então arrastar o sol muda a luz sem degraus.
import type { Mundo } from '../types';

export type RGB = [number, number, number];

export const hex = (h: string): RGB => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
export const mistura = (a: RGB, b: RGB, k: number): RGB => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
export const css = (c: RGB, a = 1) => `rgba(${c[0] | 0},${c[1] | 0},${c[2] | 0},${a})`;
export const clamp = (v: number, a = 0, b = 1) => Math.max(a, Math.min(b, v));

export interface Luz {
  topo: RGB;
  base: RGB;
  /** multiplicador da cor do papel */
  mul: RGB;
  /** 0 = dia claro, 1 = noite: acende janelas, lanternas e letreiros */
  noite: number;
}

/** Céu do meio do dia de cada mundo (alto, horizonte). */
const CEU_DIA: Record<Mundo, [string, string]> = {
  voo: ['#4F9FE0', '#D3ECFB'],
  osaka: ['#5DB9C9', '#FBE7C2'],
  fuji: ['#5AA9E2', '#E6F3F8'],
  toquio: ['#7BA9EC', '#F8DDE6'],
};

type Parada = [hora: number, topo: string, base: string, mul: RGB, noite: number];
const PARADAS: Parada[] = [
  [0, '#0D1130', '#262C66', [0.44, 0.47, 0.76], 1],
  [5, '#141A46', '#3F3E80', [0.47, 0.49, 0.76], 1],
  [6.3, '#4F54A3', '#F29C80', [0.8, 0.7, 0.8], 0.5],
  [7.2, '#86B2DF', '#FFD9A6', [1, 0.91, 0.85], 0.03],
  [8.4, 'T', 'B', [1, 1, 1], 0],
  [15, 'T', 'B', [1, 1, 1], 0],
  [16.1, '#7FA0CF', '#FFC381', [1, 0.89, 0.76], 0.06],
  [16.9, '#6A5BA9', '#FF8D5A', [0.95, 0.7, 0.68], 0.45],
  [17.7, '#2D2B6D', '#B4538C', [0.58, 0.5, 0.75], 0.88],
  [18.7, '#121640', '#363374', [0.46, 0.48, 0.77], 1],
  [24, '#0D1130', '#262C66', [0.44, 0.47, 0.76], 1],
];

const cor = (c: string, mundo: Mundo) => hex(c === 'T' ? CEU_DIA[mundo][0] : c === 'B' ? CEU_DIA[mundo][1] : c);

/** nublado: 0 a 1 (vem da previsão do tempo) acinzenta o céu e abafa a cor. */
export function luzDaHora(hora: number, mundo: Mundo, nublado = 0): Luz {
  const h = clamp(hora, 0, 24);
  let i = 0;
  while (i < PARADAS.length - 2 && h > PARADAS[i + 1][0]) i++;
  const [h0, t0, b0, m0, n0] = PARADAS[i];
  const [h1, t1, b1, m1, n1] = PARADAS[i + 1];
  const k = clamp((h - h0) / (h1 - h0));
  const noite = n0 + (n1 - n0) * k;
  let topo = mistura(cor(t0, mundo), cor(t1, mundo), k);
  let base = mistura(cor(b0, mundo), cor(b1, mundo), k);
  let mul = mistura(m0, m1, k);
  if (nublado) {
    const cinza = noite > 0.5 ? hex('#2A2F50') : hex('#A9B6C6');
    topo = mistura(topo, cinza, 0.55 * nublado);
    base = mistura(base, mistura(cinza, [255, 255, 255], noite > 0.5 ? 0.06 : 0.4), 0.55 * nublado);
    mul = mistura(mul, [mul[0] * 0.86, mul[1] * 0.9, mul[2] * 0.96], nublado);
  }
  return { topo, base, mul, noite };
}

/** Cor de um papel nesta luz. fundo: 0 = folha da frente, 1 = lá longe (some na cor do horizonte). */
export function pintar(h: string, luz: Luz, fundo = 0): RGB {
  const c = hex(h);
  const m: RGB = [c[0] * luz.mul[0], c[1] * luz.mul[1], c[2] * luz.mul[2]];
  return fundo ? mistura(m, luz.base, fundo) : m;
}

// ---------- Caminho do sol ----------
export const HORA_MIN = 5;
export const HORA_MAX = 24;
/** Em janeiro o sol se põe por volta das 17h em Osaka e em Tóquio. */
export const POR_DO_SOL = 17;

/** Posição do sol (5h às 17h) e depois da lua (17h às 24h), em fração da largura e da altura do arco. */
export function posicaoDoAstro(hora: number): { x: number; y: number; lua: boolean } {
  const h = clamp(hora, HORA_MIN, HORA_MAX);
  if (h <= POR_DO_SOL) {
    const k = (h - HORA_MIN) / (POR_DO_SOL - HORA_MIN);
    return { x: 0.08 + 0.55 * k, y: Math.sin(Math.PI * k), lua: false };
  }
  const k = (h - POR_DO_SOL) / (HORA_MAX - POR_DO_SOL);
  return { x: 0.63 + 0.29 * k, y: 0.66 * Math.sin(Math.PI * k), lua: true };
}

export function horaDoX(x: number): number {
  const v = clamp(x, 0.08, 0.92);
  if (v <= 0.63) return HORA_MIN + ((v - 0.08) / 0.55) * (POR_DO_SOL - HORA_MIN);
  return POR_DO_SOL + ((v - 0.63) / 0.29) * (HORA_MAX - POR_DO_SOL);
}

export function textoDaHora(h: number): string {
  const m = Math.round(clamp(h, 0, 23.98) * 60);
  return `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
}
