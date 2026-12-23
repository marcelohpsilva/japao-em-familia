// Peças que se mexem e que mais de um cenário usa: gente, bichos, barracas, avião e fogos.
import type { Ator, Motor, Quadro } from './motor';
import { desde, pulo } from './motor';
import { acaso, carrinhos, desenharTrilho, nuvem, type Lapis, type Trilho } from './papel';

export const FESTA = ['#FFC42E', '#F47FA0', '#5DB9C9', '#FFFFFF', '#E2452B', '#9B7BEA'];

export function gente(l: Lapis, x: number, y: number, roupa: string, passo = 0, s = 1, cabelo = '#3B2A2A') {
  l.em(x, y + Math.abs(Math.sin(passo)) * -1.6, () => {
    const p = Math.sin(passo) * 3;
    l.linha(`M-2 -8 L${-2 + p} 0 M2 -8 L${2 - p} 0`, '#232A55', 3);
    l.folha('M-6 -8 Q-6 -24 0 -24 Q6 -24 6 -8 Z', roupa);
    l.circ(0, -28, 5, '#FFD9B8');
    l.c.fillStyle = l.cor(cabelo);
    l.c.beginPath();
    l.c.arc(0, -29.5, 5.2, Math.PI * 0.95, 0.05 * Math.PI);
    l.c.fill();
  }, 0, s);
}

export function aviao(l: Lapis, s = 1) {
  l.em(0, 0, () => {
    l.folha('M8 -3 L-10 -26 L-18 -26 L-7 -2 Z', '#C8D6EA');
    l.folha('M-46 -3 L-58 -20 L-49 -20 L-36 -6 Z', '#E2452B');
    l.folha('M-48 -5 Q-20 -9 30 -8 Q48 -6 52 1 Q46 7 28 7 L-34 6 Q-46 4 -48 -5 Z', '#FFFFFF');
    l.folha('M-44 1 Q0 5 50 3 Q44 7 28 7 L-34 6 Q-42 5 -44 1 Z', '#2C6FC9');
    for (let i = 0; i < 9; i++) l.retAceso(-28 + i * 7, -4, 3.6, 3.6, l.luz.noite > 0.3 ? '#FFE3A3' : '#4A6CA8', 1.4);
    l.folha('M38 -5 L45 -4 Q48 -2 48 -1 L38 -1 Z', '#4A6CA8');
    l.folha('M6 3 L-16 26 L-24 26 L-10 3 Z', '#DDE7F5');
  }, 0, s);
}

/** Avião de papel, o brinquedo da contagem regressiva. */
export function aviaozinho(l: Lapis, s = 1) {
  l.em(0, 0, () => {
    l.folha('M34 0 L-26 -17 L-14 0 Z', '#FFFFFF');
    l.folha('M34 0 L-14 0 L-20 12 Z', '#C9D7EE');
    l.folha('M34 0 L-26 -17 L-19 -5 Z', '#E2452B');
  }, 0, s);
}

/** Avião que passa; o toque faz uma volta completa. */
export function atorAviao(camada: number, y: number, s: number, vel = 26): Ator {
  const pos = (q: Quadro): [number, number] => [((q.t * vel + 260) % (q.L * 0.5 + q.vis + 260)) - 120, y + Math.sin(q.t * 0.7) * 5];
  return {
    id: 'aviao', camada, x: 0, y, r: 42,
    pos: (_e, q) => pos(q),
    des(l, e, q) {
      const [x, yy] = pos(q);
      const k = desde(e, q, 1.5);
      const a = k < 1 ? k * k * (3 - 2 * k) * Math.PI * 2 : 0;
      l.em(x + Math.sin(a) * 46, yy - (1 - Math.cos(a)) * 34, () => aviao(l, s), -a - 0.06);
    },
    toque: (_e, q, m) => m.solta(m.naTela(camada, pos(q)[0]), y, 'fumaca', 10, ['#FFFFFF'], 1.4),
  };
}

export function atorNuvem(id: string, camada: number, x: number, y: number, s: number): Ator {
  const px = (q: Quadro) => x + Math.sin(q.t * 0.12 + x) * 16;
  return {
    id, camada, x, y, r: 36 * s,
    pos: (_e, q) => [px(q), y],
    des(l, e, q) {
      const p = pulo(e, q, 0.9);
      nuvem(l, px(q), y + p * 7, s * (1 + p * 0.1), '#FFFFFF');
    },
    toque: (_e, q, m) => m.solta(m.naTela(camada, px(q)), y + 12, q.luz.noite > 0.5 ? 'luz' : 'papel', 12, q.luz.noite > 0.5 ? ['#FFE3A3', '#FFFFFF'] : ['#FFFFFF', '#BFE0F7']),
  };
}

/** Montanha-russa com trem. Tocar dá um empurrão. */
export function atorTrem(id: string, camada: number, tr: Trilho, h: string, vel: number, o: { alvo: [number, number]; r: number; tras?: boolean }): Ator {
  return {
    id, camada, x: o.alvo[0], y: o.alvo[1], r: o.r, tras: o.tras,
    des(l, e, q) {
      const turbo = 1 + 2.6 * (1 - desde(e, q, 2.4));
      e.v.s = (e.v.s ?? tr.compr * 0.36) + q.dt * vel * turbo;
      carrinhos(l, tr, e.v.s, h);
    },
    toque(_e, q, m) {
      m.solta(m.naTela(camada, o.alvo[0]), o.alvo[1], q.luz.noite > 0.6 ? 'luz' : 'papel', 18, FESTA);
    },
  };
}

/** Trilho mais o trem dele, para usar dentro da arte de uma folha. */
export { desenharTrilho };

export function cervo(l: Lapis, x: number, y: number, s: number, curva: number, vira = false, h = '#C98149') {
  // curva 0 = de pé, 1 = reverência completa
  l.em(x, y, () => {
    l.linha('M-15 -16 V0 M-10 -16 V0 M11 -16 V0 M16 -16 V0', '#9A5C33', 3.2);
    l.folha('M-20 -20 Q-22 -34 -8 -34 L12 -34 Q21 -33 19 -20 Q17 -12 4 -13 L-12 -13 Q-19 -13 -20 -20 Z', h);
    l.folha('M-20 -30 Q-27 -31 -25 -23 L-19 -24 Z', '#FFF6E6');
    for (const [a, b] of [[-10, -28], [-3, -30], [4, -28], [-6, -22], [1, -23]]) l.circ(a, b, 1.5, '#FFF1D6');
    l.em(14, -29, () => {
      l.folha('M-6 4 L0 -20 L9 -20 L7 4 Z', h);
      l.folha('M-3 -30 Q4 -36 11 -30 L21 -22 Q22 -17 16 -17 L2 -17 Q-5 -21 -3 -30 Z', h);
      l.folha('M-2 -29 L-10 -34 L-4 -24 Z', '#A9683C');
      l.linha('M2 -32 L-1 -43 M0 -38 L-6 -42 M7 -33 L8 -44 M8 -39 L14 -44', '#7A4B33', 2);
      l.circ(8, -26, 1.6, '#232A55');
      l.circ(20, -20, 1.8, '#3B2A2A');
    }, curva * 1.15);
  }, 0, vira ? -s : s, s);
}

export function gato(l: Lapis, x: number, y: number, s: number, aceno: number) {
  l.em(x, y, () => {
    l.folha('M-11 0 Q-14 -18 -7 -22 L7 -22 Q14 -18 11 0 Z', '#FFFFFF');
    l.folha('M-10 -20 L-11 -35 L-4 -30 L4 -30 L11 -35 L10 -20 Q0 -13 -10 -20 Z', '#FFFFFF');
    l.ret(-8, -19, 16, 3, '#E2452B', 1.5);
    l.circ(0, -15.5, 2.6, '#FFC42E');
    l.linha('M-6 -25 q2 -2 4 0 M2 -25 q2 -2 4 0 M-1.5 -22 q1.5 1.5 3 0', '#232A55', 1.3);
    l.em(9, -20, () => l.folha('M-3 2 L-3 -14 Q0 -19 4 -14 L4 2 Z', '#FFFFFF'), aceno);
    l.folha('M-6 -3 h12 v-8 h-12 Z', '#FFC42E');
  }, 0, s);
}

export function lampada(l: Lapis, x: number, y: number, h = 44) {
  l.linha(`M${x} ${y} v-${h}`, '#3A3150', 2.6);
  l.clarao(x, y - h - 4, 30, '#FFD98A', 0.9);
  l.circ(x, y - h - 4, 5, '#FFF1D6', true);
}

/** Lanterna de pedra; acende sozinha à noite. */
export function lanternaDePedra(l: Lapis, x: number, y: number, s = 1, forca = 1) {
  l.em(x, y, () => {
    l.folha('M-9 0 L-7 -6 L-3 -7 L-3 -24 L3 -24 L3 -7 L7 -6 L9 0 Z', '#A7B0C2');
    l.clarao(0, -31, 24, '#FFC66B', forca);
    l.ret(-8, -38, 16, 14, '#A7B0C2');
    l.retAceso(-4.5, -36, 9, 9, l.luz.noite > 0.3 || forca > 1 ? '#FFD98A' : '#5F6B86', 1);
    l.folha('M-14 -38 Q-6 -40 -5 -46 L5 -46 Q6 -40 14 -38 Z', '#8E9AB3');
    l.circ(0, -48, 3, '#8E9AB3');
  }, 0, s);
}

export function balao(l: Lapis, x: number, y: number, s: number, a: string, b: string) {
  l.em(x, y, () => {
    l.linha('M-11 14 L-6 34 M11 14 L6 34', '#7A4B33', 1.2);
    l.folha('M0 -34 C24 -34 32 -10 20 6 L10 18 H-10 L-20 6 C-32 -10 -24 -34 0 -34 Z', a);
    l.folha('M0 -34 C12 -34 14 -8 8 18 H-8 C-14 -8 -12 -34 0 -34 Z', b);
    l.ret(-7, 33, 14, 10, '#A9683C', 2);
    l.clarao(0, 10, 34, '#FFB45E', 0.8);
  }, 0, s);
}

/** Árvore enfeitada de luzinhas. A cor muda com `tom` (0 a 5). */
export function copaDeLuz(l: Lapis, x: number, y: number, s: number, tom: number, copa = '#2F6E57') {
  l.em(x, y, () => {
    l.folha('M-3 0 L-2 -26 H2 L4 0 Z', '#6B4632');
    l.folha('M-28 -26 C-36 -44 -20 -60 -6 -56 C4 -72 30 -60 26 -42 C36 -32 20 -18 6 -24 C-8 -16 -24 -18 -28 -26 Z', copa);
    if (l.luz.noite > 0.1) {
      l.clarao(0, -40, 46, FESTA[tom % 6], 0.8);
      for (let i = 0; i < 22; i++) {
        const a = acaso(i + x) * 6.28;
        const r = Math.sqrt(acaso(i + 50 + x)) * 25;
        l.c.globalAlpha = l.luz.noite * (0.55 + 0.45 * Math.sin(l.t * 2 + i));
        l.circ(Math.cos(a) * r - 1, -40 + Math.sin(a) * r * 0.68, 1.7, FESTA[(tom + (i % 2)) % 6], true);
        l.c.globalAlpha = 1;
      }
    }
  }, 0, s);
}

/** Segredo parado: aparece meio escondido e pula quando tocado. */
export function segredo(id: string, camada: number, x: number, y: number, r: number, quando: Ator['quando'], des: (l: Lapis, e: { k: number; t: number }) => void): Ator {
  return {
    id: `segredo-${id}`, segredo: id, camada, x, y: y - r * 0.6, r, quando,
    des(l, e, q) {
      const p = pulo(e, q, 1.1);
      l.em(x, y - Math.abs(p) * 16, () => des(l, { k: p, t: q.t }));
    },
  };
}

export const fogosNoCeu = (q: Quadro, m: Motor, n = 3) => {
  for (let i = 0; i < n; i++) setTimeout(() => m.fogos(q.vis * (0.2 + Math.random() * 0.6), 110 + Math.random() * 90, FESTA), i * 260);
};
