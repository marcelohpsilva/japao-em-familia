// Física da montanha-russa: uma pista de morros sem fim e um carrinho que voa.
// Não depende da tela, então dá para simular partidas e acertar a dificuldade.
// Unidades: x para a direita, y para baixo, em "pontos" da pista; 10 pontos = 1 metro no placar.
import { sorteio } from './sorteio';

export const DURACAO = 60; // segundos: do meio do dia até o sol se pôr
const G = 560; // na pista
const G_PLANA = 360; // no ar, de dedo solto: as orelhas servem de asa
const G_SEGURA = 1700; // de dedo apertado: mergulha
const ARRASTO = 0.00045;
const V_MIN = 200; // a corrente puxa o carrinho morro acima
const V_MAX = 1500;
const PERFEITO = 0.3; // radianos entre o voo e a pista

export interface Ponto { y: number; m: number; k: number }

export class Pista {
  readonly xs = [-1400, 120, 620];
  readonly ys = [30, 30, 420];
  private rnd: () => number;
  private i = 0;
  constructor(semente: number) {
    this.rnd = sorteio(semente);
  }
  private crescer(ate: number) {
    while (this.xs[this.xs.length - 1] < ate + 2400) {
      const n = this.xs.length;
      const x = this.xs[n - 1];
      const sobe = n % 2 === 1; // ímpar: vem de um vale
      const nivel = Math.min(1, n / 30);
      const grande = n > 8 && (n >> 1) % 7 === 0; // de tempos em tempos, uma rampa das grandes
      const w = 400 + this.rnd() * 150 + nivel * 50 + (grande ? 120 : 0);
      const alto = 420 - (190 + this.rnd() * 90 + nivel * 50 + (grande ? 90 : 0));
      this.xs.push(x + w);
      this.ys.push(sobe ? alto : 400 + this.rnd() * 60);
    }
  }
  /** altura, inclinação e curvatura da pista em x */
  em(x: number): Ponto {
    this.crescer(x);
    let i = this.i;
    if (x < this.xs[i]) i = 0;
    while (x >= this.xs[i + 1]) i++;
    this.i = i;
    const w = this.xs[i + 1] - this.xs[i];
    const d = this.ys[i + 1] - this.ys[i];
    const a = ((x - this.xs[i]) / w) * Math.PI;
    const f = Math.PI / w;
    return { y: this.ys[i] + (d * (1 - Math.cos(a))) / 2, m: (d * f * Math.sin(a)) / 2, k: (d * f * f * Math.cos(a)) / 2 };
  }
}

export interface Carro { x: number; y: number; vx: number; vy: number; noAr: boolean; tAr: number; combo: number }
export const carroNoInicio = (p: Pista): Carro => ({ x: 60, y: p.em(60).y, vx: V_MIN, vy: 0, noAr: false, tAr: 0, combo: 0 });

export type Evento = { tipo: 'voou' } | { tipo: 'pousou'; perfeito: boolean; tAr: number; forca: number };

export function andar(c: Carro, p: Pista, segura: boolean, dt: number): Evento | null {
  const g = segura ? G_SEGURA : c.noAr ? G_PLANA : G;
  if (!c.noAr) {
    const t = p.em(c.x);
    const h = Math.hypot(1, t.m);
    let s = Math.hypot(c.vx, c.vy);
    s += ((g * t.m) / h - ARRASTO * s * s) * dt;
    s = Math.max(V_MIN, Math.min(V_MAX, s));
    c.vx = s / h;
    c.vy = (s * t.m) / h;
    // decola quando a pista cai mais depressa do que a gravidade puxa
    if (t.k * c.vx * c.vx > g && s > V_MIN * 1.25) {
      c.noAr = true;
      c.tAr = 0;
      c.x += c.vx * dt;
      c.y += c.vy * dt;
      return { tipo: 'voou' };
    }
    c.x += c.vx * dt;
    c.y = p.em(c.x).y;
    return null;
  }
  c.vy += g * dt;
  c.x += c.vx * dt;
  c.y += c.vy * dt;
  c.tAr += dt;
  const t = p.em(c.x);
  if (c.y < t.y) return null;
  // pousou: sobra a velocidade que segue a pista
  const h = Math.hypot(1, t.m);
  const junto = (c.vx + c.vy * t.m) / h;
  const contra = Math.abs(c.vx * t.m - c.vy) / h;
  const perfeito = c.tAr > 0.22 && Math.atan2(contra, junto) < PERFEITO;
  const tAr = c.tAr;
  c.combo = perfeito ? c.combo + 1 : tAr > 0.22 ? 0 : c.combo;
  const s = Math.max(V_MIN, junto + (perfeito ? 60 + 15 * Math.min(4, c.combo) : 0));
  c.vx = s / h;
  c.vy = (s * t.m) / h;
  c.y = t.y;
  c.noAr = false;
  return { tipo: 'pousou', perfeito, tAr, forca: contra };
}
