// Os cenários da viagem, um por tipo de dia. Tudo genérico: sem logotipos, marcas ou personagens.
// Coordenadas: chão por volta de y = 350; as folhas do fundo (z baixo) só mostram até x ≈ 460.
import type { Ator, Camada, Cena, Quadro } from './motor';
import { desde, lugarDoAstro, pulo } from './motor';
import {
  acaso, arvore, barco, casteloJapones, desenharTrilho, fuji, lanterna, morros, onda, pagoda, palmeira, pinheiro, predio, rodaGigante, telhado, trilho, vagao, type Lapis,
} from './papel';
import {
  atorAviao, atorNuvem, atorTrem, aviaozinho, balao, cervo, copaDeLuz, FESTA, fogosNoCeu, gato, gente, lampada, lanternaDePedra, segredo,
} from './pecas';
import { css, hex, mistura } from './tinta';

export type CenaId =
  | 'partida' | 'voo' | 'osaka' | 'estudio' | 'praia' | 'nara' | 'luzes' | 'fuji' | 'velocidade' | 'porto' | 'castelo' | 'shibuya' | 'mirante' | 'baia' | 'toquio';

const folha = (z: number, fundo: number, arte: (l: Lapis) => void): Camada => ({ z, fundo, arte });

/** Fileira de prédios sorteada (sempre igual para a mesma semente). */
function quarteirao(l: Lapis, x0: number, x1: number, y: number, alt: [number, number], cores: string[], semente: number, larg: [number, number] = [26, 48]) {
  let x = x0;
  for (let i = 0; x < x1; i++) {
    const w = larg[0] + acaso(i + semente) * (larg[1] - larg[0]);
    const h = alt[0] + acaso(i * 3 + semente) * (alt[1] - alt[0]);
    predio(l, x, y, { w, h, cor: cores[i % cores.length], topo: (['reto', 'caixa', 'degrau', 'antena'] as const)[(i + semente) % 4] });
    x += w + 1;
  }
  l.ret(x0 - 20, y - 1, x1 - x0 + 90, 100, cores[0]);
}

function canteiro(l: Lapis, y: number, h: string, flores: string[], larg = 820) {
  let d = `M-20 430 L-20 ${y}`;
  for (let x = -20; x < larg; x += 26) d += ` q13 ${-10 - acaso(x) * 9} 26 0`;
  l.folha(`${d} L${larg + 20} 430 Z`, h);
  for (let i = 0; i < 60; i++) {
    const x = acaso(i + 5) * larg;
    l.circ(x, y + 4 + acaso(i + 60) * 26, 2.4 + acaso(i) * 1.8, flores[i % flores.length]);
  }
}

function capim(l: Lapis, y: number, h: string, larg = 820) {
  let d = `M-20 430 L-20 ${y}`;
  for (let x = -20, i = 0; x < larg; x += 9, i++) {
    const chao = y + Math.sin(i * 0.4) * 3;
    d += ` L${x + 4} ${chao - 7 - acaso(i) * 9} L${x + 9} ${chao}`;
  }
  l.folha(`${d} L${larg + 20} 430 Z`, h);
}

const pos0 = (x: number, y: number): [number, number] => [x, y];

// ---------- Partida: Vancouver de um lado, Fuji do outro ----------
export const AVIAO_X0 = 150;
export const FUJI_X = 905;
const partida = (): Cena => ({
  id: 'partida', mundo: 'voo', rotulo: 'Vancouver, o oceano e o Monte Fuji do outro lado', L: 1180, foco: 0,
  camadas: [
    folha(0.22, 0.5, (l) => {
      l.folha('M-20 430 L-20 300 L40 226 L64 254 L104 200 L150 262 L176 240 L230 318 Q420 330 640 322 L640 430 Z', '#6E8FBF');
      l.folha('M104 200 L122 224 L108 220 L98 234 L88 222 Z M40 226 L54 242 L42 240 L32 250 L26 242 Z', '#FFFFFF');
    }),
    folha(0.55, 0.12, (l) => {
      quarteirao(l, -10, 150, 338, [40, 104], ['#4B6FA5', '#5F86BC', '#3F5F92'], 4, [18, 30]);
      onda(l, 336, 4, 40, '#3D86C9', 0, 900);
      fuji(l, 560, 338, 0.72);
    }),
    folha(0.8, 0, (l) => {
      onda(l, 352, 6, 54, '#2C6FC9', 20, 1000);
      for (let i = 0; i < 6; i++) pinheiro(l, -6 + i * 26, 366, 0.7 + acaso(i) * 0.4, '#1F6B4C');
      l.folha('M-20 430 L-20 360 Q60 344 130 366 Q168 378 190 430 Z', '#2B7D58');
      l.folha('M700 430 Q730 356 820 350 Q900 344 1000 356 L1000 430 Z', '#3C9A5F');
      pagoda(l, 800, 354, 0.62, 5);
    }),
    folha(1, 0, (l) => onda(l, 378, 8, 70, '#1F55A8', 0, 1200)),
  ],
  atores: [
    atorNuvem('n1', 0, 120, 120, 0.9), atorNuvem('n2', 0, 320, 170, 0.7), atorNuvem('n3', 1, 330, 210, 0.8),
    {
      id: 'aviaozinho', camada: 3, x: AVIAO_X0, y: 262, r: 46,
      pos: (e) => pos0(e.v.x ?? AVIAO_X0, e.v.y ?? 262),
      des(l, e, q) {
        const voa = e.v.voa ?? 0;
        const x = e.v.x ?? AVIAO_X0;
        const y = (e.v.y ?? 262) + (voa ? 0 : Math.sin(q.t * 1.8) * 4);
        if (e.v.puxa) {
          // elástico: mostra para onde ele vai
          l.c.setLineDash([2, 8]);
          l.linha(`M${x + 30} ${y - 6} Q${x + 90} ${y - 60 - e.v.puxa * 50} ${x + 90 + e.v.puxa * 120} ${y - 50}`, '#FFFFFF', 3, 0.9);
          l.c.setLineDash([]);
        }
        l.em(x, y, () => aviaozinho(l, 1.15), e.v.ang ?? -0.16);
      },
    },
  ],
});

// ---------- Voo ----------
const voo = (): Cena => ({
  id: 'voo', mundo: 'voo', rotulo: 'Avião entre as nuvens, sobre o oceano', foco: 0.4,
  camadas: [
    folha(0.12, 0.45, (l) => morros(l, 318, 40, 90, '#9DBCE3', 2)),
    folha(0.35, 0.1, (l) => {
      onda(l, 322, 4, 46, '#3D86C9');
      l.folha('M330 326 Q352 300 384 312 Q410 296 436 326 Z', '#3C9A5F');
      l.folha('M86 326 Q108 308 134 326 Z', '#56B574');
      pinheiro(l, 372, 314, 0.4);
      pinheiro(l, 398, 312, 0.5);
    }),
    folha(0.65, 0, (l) => {
      for (const [x, y, s] of [[30, 360, 1.5], [150, 372, 1.7], [290, 358, 1.5], [430, 370, 1.8], [570, 356, 1.5]]) l.em(x, y, () => l.folha('M-46 60 C-50 2 -38 -6 -28 -4 C-24 -18 -4 -22 4 -10 C12 -18 28 -14 28 -3 C40 -6 50 3 46 60 Z', '#DCEBFA'), 0, s);
    }),
    folha(1, 0, (l) => {
      for (const [x, y, s] of [[60, 396, 1.9], [230, 404, 1.8], [400, 392, 2], [590, 402, 1.9], [740, 396, 1.8]]) l.em(x, y, () => l.folha('M-56 60 C-54 2 -40 -8 -28 -6 C-24 -20 -4 -24 6 -10 C14 -18 30 -14 32 -2 C44 -6 56 6 54 60 Z', '#FFFFFF'), 0, s);
    }),
  ],
  atores: [
    atorNuvem('n1', 0, 80, 196, 0.8), atorNuvem('n2', 0, 340, 250, 0.9),
    atorAviao(1, 262, 1.05, 20),
    atorNuvem('n3', 2, 180, 300, 0.9), atorNuvem('n4', 2, 460, 284, 1),
    segredo('tsuru', 2, 330, 236, 24, undefined, (l, e) => {
      const b = Math.sin(e.t * 3) * 5;
      l.folha(`M0 0 L-16 ${-15 - b} L-4 2 Z`, '#F47FA0');
      l.folha(`M0 0 L14 ${-17 - b} L6 2 Z`, '#FF9FB9');
      l.folha('M-6 2 L-22 6 L2 7 Z M4 2 L18 -6 L24 -4 L18 -3 L4 7 Z', '#E2577F');
    }),
    segredo('baleia', 1, 236, 330, 24, 'dia', (l, e) => {
      const s = Math.sin(e.t * 0.9);
      l.em(0, -4 + s * 4, () => {
        l.folha('M-22 6 Q-20 -14 4 -13 Q20 -12 24 6 Z', '#274C86');
        l.folha('M24 2 Q30 -6 38 -8 Q36 0 30 6 Z', '#274C86');
        l.circ(-12, -3, 1.6, '#FFFFFF');
        if (s > 0) l.linha('M-4 -14 Q-6 -24 -14 -24 M-4 -14 Q-2 -24 6 -24', '#FFFFFF', 2);
      }, s * 0.1);
    }),
  ],
});

// ---------- Osaka ----------
const LANT = [40, 104, 168, 232, 296, 360, 424, 488, 552, 616];
const fioY = (x: number) => 236 + 13 * Math.sin(((x % 192) / 192) * Math.PI);
const osaka = (): Cena => ({
  id: 'osaka', mundo: 'osaka', rotulo: 'Castelo de Osaka, canal e lanternas', foco: 0.42,
  camadas: [
    folha(0.15, 0.55, (l) => quarteirao(l, -10, 470, 330, [34, 92], ['#7E9CC2', '#92AED0'], 9)),
    folha(0.36, 0.2, (l) => {
      l.folha('M-20 430 L-20 330 Q100 322 150 312 L330 312 Q400 324 560 330 L560 430 Z', '#5BA26C');
      for (let i = 0; i < 12; i++) if (i < 4 || i > 7) arvore(l, 10 + i * 46, 330, 0.66, '#4C9A66', '#6DB985');
      casteloJapones(l, 238, 314, 0.98);
    }),
    folha(0.62, 0, (l) => {
      const loja = (x: number, w: number, h: number, c: string) => predio(l, x, 356, { w, h, cor: c, topo: 'reto', col: 12, andar: 15 });
      loja(-6, 62, 96, '#D98A4E');
      loja(58, 54, 124, '#E8C6A0');
      loja(114, 60, 84, '#B5483C');
      loja(372, 56, 92, '#5B78B5');
      loja(430, 64, 128, '#E3A857');
      loja(496, 58, 98, '#C25B4A');
      loja(556, 70, 116, '#6A86BE');
      // letreiros: formas simples, sem marca
      l.clarao(88, 262, 46, '#FF6B7E');
      l.retAceso(66, 244, 38, 34, '#E2452B', 5);
      l.c.beginPath();
      l.c.arc(85, 261, 11, 0, 7);
      l.c.fillStyle = l.aceso('#FFF1D6');
      l.c.fill();
      l.clarao(462, 268, 50, '#62E0FF');
      l.retAceso(438, 238, 18, 62, '#2FA7C9', 4);
      for (let i = 0; i < 4; i++) l.retAceso(442, 245 + i * 14, 10, 7, '#FFF1D6', 2);
      l.clarao(520, 280, 40, '#FFC42E');
      l.retAceso(506, 266, 40, 20, '#FFC42E', 10);
      l.retAceso(512, 273, 28, 6, '#E2452B', 3);
      for (const [x, w, c1] of [[-6, 62, '#E2452B'], [114, 60, '#2FA79B'], [372, 56, '#FFC42E'], [496, 58, '#F47FA0']] as const) {
        for (let k = 0; k < w / 8; k++) l.ret(x + k * 8, 326, 8, 9, k % 2 ? '#FFFFFF' : c1);
      }
      l.ret(-20, 352, 760, 90, '#8E7A6C');
    }),
    folha(0.86, 0, (l) => {
      // calçada do canal com guarda-corpo
      for (const x of [-10, 186, 378, 570, 706]) l.ret(x, 230, 4, 130, '#5A4A5E');
      l.linha(LANT.map((x, i) => `${i ? 'L' : 'M'}${x} ${fioY(x)}`).join(' '), '#5A4A5E', 1.6);
      l.ret(-20, 358, 780, 80, '#B99C85');
      l.ret(-20, 356, 780, 4, '#D9C1A6');
      for (let x = -10; x < 740; x += 20) l.ret(x, 342, 2.6, 16, '#5A4A5E');
      l.ret(-20, 340, 780, 3.4, '#5A4A5E');
    }),
    folha(1.08, 0, (l) => {
      onda(l, 380, 5, 44, '#276FA8');
      if (l.luz.noite > 0.2) for (let i = 0; i < 14; i++) l.retAceso(20 + i * 56, 388 + (i % 3) * 7, 26, 2.2, FESTA[i % 6], 1);
    }),
  ],
  atores: [
    atorNuvem('n1', 0, 90, 168, 0.75), atorNuvem('n2', 0, 340, 140, 0.6),
    {
      id: 'castelo', camada: 1, x: 238, y: 270, r: 60,
      des(l, e, q) {
        const k = desde(e, q, 3);
        if (k < 1) l.clarao(238, 262, 120, '#FFD777', 1 + (1 - k));
      },
      toque: (_e, q, m) => (q.luz.noite > 0.5 ? fogosNoCeu(q, m) : m.solta(m.naTela(1, 238), 220, 'papel', 22, ['#F47FA0', '#FFB9CC', '#FFFFFF'])),
    },
    ...LANT.map((x, i): Ator => ({
      id: `lant${i}`, camada: 3, x, y: fioY(x) + 20, r: 20,
      des(l, e, q) {
        const p = pulo(e, q, 1.8);
        lanterna(l, x, fioY(x), 0.95, ['#E2452B', '#F28A3C', '#FFC42E'][i % 3], Math.sin(q.t * 1.3 + i) * 0.06 + p * 0.7, e.n % 2 ? 2 : 1);
      },
    })),
    {
      id: 'takoyaki', camada: 3, x: 300, y: 326, r: 34,
      des(l, e, q) {
        l.em(300, 358, () => {
          l.ret(-34, -30, 68, 30, '#E2452B', 3);
          l.ret(-34, -34, 68, 6, '#FFF1D6', 2);
          l.ret(-31, -72, 3, 40, '#7A4B33');
          l.ret(28, -72, 3, 40, '#7A4B33');
          for (let i = 0; i < 7; i++) l.folha(`M${-38 + i * 11} -72 h11 v9 q-5.5 6 -11 0 Z`, i % 2 ? '#FFFFFF' : '#E2452B');
          l.clarao(0, -46, 50, '#FFC66B', 1);
          gente(l, 0, -30, '#2C6FC9', q.t * 5, 0.9);
          const k = desde(e, q, 1.1);
          for (let i = 0; i < 5; i++) {
            const alto = k < 1 ? Math.abs(Math.sin(Math.min(1, k * 1.5 - i * 0.1) * Math.PI)) * 34 : 0;
            l.circ(-20 + i * 10, -37 - Math.max(0, alto), 4.4, '#C9803F');
            l.circ(-21 + i * 10, -38.6 - Math.max(0, alto), 1.8, '#7A3F22');
          }
        });
      },
      toque: (_e, _q, m) => m.solta(m.naTela(3, 300), 312, 'fumaca', 12, ['#FFFFFF']),
    },
    {
      id: 'barco', camada: 4, x: 0, y: 372, r: 40, tras: true,
      pos: (_e, q) => pos0(((q.t * 13 + 420) % 900) - 60, 370),
      des(l, e, q) {
        const x = ((q.t * 13 + 420) % 900) - 60;
        l.em(x, 380 + Math.sin(q.t * 1.6) * 1.6 + pulo(e, q) * 6, () => {
          l.folha('M-52 -10 H56 Q50 10 38 10 H-38 Q-48 8 -52 -10 Z', '#F6EBDD');
          l.ret(-34, -26, 66, 4, '#E2452B', 2);
          for (const p of [-30, -8, 14, 28]) l.ret(p, -24, 2, 14, '#7A4B33');
          for (let i = 0; i < 4; i++) gente(l, -22 + i * 14, -8, FESTA[i + 1], 0, 0.55);
        }, Math.sin(q.t * 1.6) * 0.03);
      },
    },
    segredo('gato-da-sorte', 3, 452, 341, 22, undefined, (l, e) => gato(l, 0, 0, 0.72, Math.sin(e.t * 4) * 0.4)),
    segredo('polvo', 4, 520, 392, 26, 'noite', (l, e) => {
      const b = Math.sin(e.t * 2) * 2;
      l.folha(`M-14 0 Q-18 -26 0 -27 Q18 -26 14 0 q4 6 ${7 + b} 4 q-6 8 -13 0 q-3 8 -8 1 q-5 7 -9 -1 q-6 8 -12 0 q4 2 7 -4 Z`, '#F2674E');
      l.circ(-5, -13, 2.6, '#FFFFFF');
      l.circ(6, -13, 2.6, '#FFFFFF');
      l.circ(-4.5, -12.6, 1.3, '#232A55');
      l.circ(6.5, -12.6, 1.3, '#232A55');
      l.ret(-9, -26, 18, 3, '#FFFFFF', 1.5);
    }),
  ],
});

// ---------- Parque de estúdio (USJ) ----------
const trEstudio = trilho([[-60, 300], [10, 296], [70, 200], [120, 262], [160, 296], [214, 236], [246, 196], [216, 172], [188, 204], [226, 268], [300, 292], [366, 214], [420, 290], [500, 300], [600, 296]]);
const estudio = (): Cena => ({
  id: 'estudio', mundo: 'osaka', rotulo: 'Parque com globo giratório e montanha-russa', foco: 0.5,
  camadas: [
    folha(0.14, 0.6, (l) => quarteirao(l, -10, 470, 326, [24, 70], ['#8AB4D8', '#9CC2E0'], 3)),
    folha(0.4, 0.08, (l) => {
      l.ret(-20, 318, 640, 110, '#6DB985');
      desenharTrilho(l, trEstudio, '#E2452B', '#F3F6FC', 326);
    }),
    folha(0.64, 0, (l) => {
      const casa = (x: number, w: number, h: number, c: string, t: string, pico = false) => {
        predio(l, x, 356, { w, h, cor: c, col: 15, andar: 20 });
        if (pico) l.poli([x - 4, 356 - h, x + w / 2, 356 - h - 26, x + w + 4, 356 - h], t);
        else l.ret(x - 3, 356 - h - 6, w + 6, 8, t, 2);
      };
      casa(-10, 70, 62, '#F6D7A7', '#2FA79B');
      casa(62, 58, 84, '#F2A08A', '#6C55C9', true);
      casa(122, 74, 56, '#BFDCEB', '#E2452B');
      casa(420, 66, 70, '#F9E0B5', '#E2452B', true);
      casa(488, 74, 54, '#A8D8C4', '#2C6FC9');
      casa(564, 70, 78, '#F5B7C4', '#FFC42E');
      l.ret(-20, 352, 760, 90, '#D9C4A8');
    }),
    folha(0.9, 0, (l) => {
      for (const x of [30, 158, 520, 668]) palmeira(l, x, 366, 1);
      l.folha('M280 372 Q360 350 440 372 Z', '#4FA3D9');
      l.ret(-20, 364, 800, 80, '#EBD9BE');
      l.folha('M300 368 h120 l-8 10 h-104 Z', '#8E9AB3');
      for (const x of [240, 480]) lampada(l, x, 366);
    }),
    folha(1.1, 0, (l) => canteiro(l, 390, '#3C9A5F', ['#F47FA0', '#FFC42E', '#FFFFFF', '#E2452B'])),
  ],
  atores: [
    atorNuvem('n1', 0, 60, 176, 0.8), atorNuvem('n2', 0, 360, 150, 0.7),
    atorTrem('trem', 1, trEstudio, '#FFC42E', 74, { alvo: [230, 240], r: 80 }),
    {
      id: 'globo', camada: 3, x: 360, y: 312, r: 56,
      des(l, e, q) {
        e.v.a = (e.v.a ?? 0) + q.dt * (0.5 + 7 * (1 - desde(e, q, 2)));
        const { c } = l;
        l.em(360, 312, () => {
          l.clarao(0, 0, 96, '#7FD0FF', 1);
          l.circ(0, 0, 46, '#2C6FC9', true);
          c.save();
          c.beginPath();
          c.arc(0, 0, 46, 0, 7);
          c.clip();
          for (let k = -1; k < 3; k++) {
            const x = ((e.v.a * 26 + k * 74) % 222) - 74;
            l.folha(`M${x} -30 q14 -10 26 0 q12 6 4 16 q-12 4 -10 16 q-8 14 -16 2 q-12 -18 -4 -34 Z M${x + 38} 8 q12 -8 18 4 q0 16 -12 20 q-12 -8 -6 -24 Z`, '#7CCB8E');
          }
          c.fillStyle = 'rgba(12,20,60,.2)';
          c.beginPath();
          c.arc(20, 14, 52, 0, 7);
          c.arc(-6, -8, 48, 0, 7, true);
          c.fill('evenodd');
          c.restore();
          c.beginPath();
          c.ellipse(0, 2, 62, 13, -0.24, -0.25, Math.PI + 0.25);
          c.strokeStyle = l.aceso('#FFC42E');
          c.lineWidth = 7;
          c.stroke();
        }, 0, 1 + pulo(e, q) * 0.06);
      },
      toque: (_e, q, m) => (q.luz.noite > 0.5 ? fogosNoCeu(q, m) : m.solta(m.naTela(3, 360), 290, 'papel', 26, FESTA)),
    },
    ...[0, 1, 2, 3].map((i): Ator => ({
      id: `g${i}`, camada: 3, x: 0, y: 348, r: 16,
      pos: (_e, q) => pos0(((q.t * (9 + i * 3) + i * 190) % 760) - 20, 350),
      des(l, e, q) {
        gente(l, ((q.t * (9 + i * 3) + i * 190) % 760) - 20, 372 - Math.abs(pulo(e, q)) * 22, FESTA[i], q.t * 7 + i, 0.92);
      },
    })),
    segredo('gachapon', 3, 566, 372, 24, undefined, (l, e) => {
      l.ret(-13, -36, 26, 36, '#E2452B', 5);
      l.ret(-10, -33, 20, 16, '#E9F4FA', 3);
      for (let i = 0; i < 6; i++) l.circ(-6 + (i % 3) * 6, -28 + Math.floor(i / 3) * 6, 2.8, FESTA[i]);
      l.circ(0, -9, 4.4, '#FFFFFF');
      l.em(0, -9, () => l.ret(-4, -1, 8, 2, '#232A55'), e.k * 4);
    }),
    segredo('tanuki', 2, 402, 352, 24, 'noite', (l) => {
      l.folha('M-14 0 Q-18 -22 0 -24 Q18 -22 14 0 Z', '#8A6A50');
      l.elipse(0, -8, 8, 8, '#F3E2C6');
      l.folha('M-12 -22 L-14 -36 L-5 -32 H5 L14 -36 L12 -22 Q0 -12 -12 -22 Z', '#8A6A50');
      l.elipse(-5.5, -26, 4, 3, '#3B2A2A');
      l.elipse(5.5, -26, 4, 3, '#3B2A2A');
      l.circ(-5, -26, 1.3, '#FFFFFF');
      l.circ(6, -26, 1.3, '#FFFFFF');
      l.folha('M-4 -36 Q0 -46 6 -37 Z', '#3C9A5F');
    }),
  ],
});

// ---------- Montanhas-russas à beira-mar (Nagashima) ----------
const trAco = trilho([[-60, 316], [16, 312], [84, 176], [108, 172], [160, 306], [214, 212], [264, 306], [312, 236], [356, 308], [398, 258], [440, 310], [540, 312], [620, 312]]);
const trMadeira = trilho([[-40, 330], [30, 270], [90, 322], [150, 288], [204, 326], [300, 292], [352, 330], [430, 296], [500, 330], [640, 330]]);
const praia = (): Cena => ({
  id: 'praia', mundo: 'osaka', rotulo: 'Montanhas-russas gigantes à beira-mar', foco: 0.3,
  camadas: [
    folha(0.1, 0.55, (l) => { morros(l, 316, 34, 84, '#8FB6D8', 6); onda(l, 316, 2, 40, '#7DB4DB'); }),
    folha(0.34, 0.06, (l) => { l.ret(-20, 322, 640, 100, '#7DBF93'); desenharTrilho(l, trAco, '#2C6FC9', '#F3F6FC', 326); }),
    folha(0.6, 0, (l) => { desenharTrilho(l, trMadeira, '#E9C28C', '#A9683C', 352, true); l.ret(-20, 348, 760, 90, '#5BAA77'); }),
    folha(0.86, 0, (l) => {
      l.folha('M-20 430 L-20 372 Q180 352 380 368 T780 364 L780 430 Z', '#F2DDB4');
      for (const [x, s] of [[40, 0.9], [76, 0.7], [540, 1], [580, 0.8]]) pinheiro(l, x, 372, s, '#2B7D58');
      l.folha('M640 366 l5 -78 h16 l5 78 Z', '#FFFFFF');
      l.ret(643, 330, 20, 11, '#E2452B');
      l.ret(646, 304, 14, 10, '#E2452B');
      l.clarao(653, 280, 60, '#FFE3A3', 1);
      l.retAceso(646, 274, 14, 14, '#FFE3A3', 2);
      l.poli([643, 274, 653, 262, 663, 274], '#E2452B');
    }),
    folha(1.1, 0, (l) => { onda(l, 386, 7, 60, '#4FA3D9'); onda(l, 400, 6, 52, '#2F82C4', 24); }),
  ],
  atores: [
    atorNuvem('n1', 0, 250, 160, 0.8), atorNuvem('n2', 0, 420, 200, 0.6),
    atorTrem('aco', 1, trAco, '#E2452B', 92, { alvo: [96, 230], r: 78 }),
    atorTrem('madeira', 2, trMadeira, '#FFC42E', 58, { alvo: [330, 316], r: 60 }),
    ...[0, 1].map((i): Ator => ({
      id: `gaivota${i}`, camada: 1, x: 0, y: 200, r: 24,
      pos: (_e, q) => pos0(((q.t * 22 + i * 260) % 620) - 40, 214 + i * 34 + Math.sin(q.t + i) * 9),
      des(l, e, q) {
        const [x, y] = [((q.t * 22 + i * 260) % 620) - 40, 214 + i * 34 + Math.sin(q.t + i) * 9];
        const b = Math.sin(q.t * 7 + i) * 7 * (1 + Math.abs(pulo(e, q)) * 1.4);
        l.em(x, y, () => l.folha(`M0 0 Q-10 ${-8 - b} -22 ${-2 - b} Q-10 ${-3 - b * 0.4} 0 5 Q10 ${-3 - b * 0.4} 22 ${-2 - b} Q10 ${-8 - b} 0 0 Z`, '#FFFFFF'));
      },
    })),
    segredo('tartaruga', 3, 300, 372, 26, 'dia', (l, e) => {
      const a = Math.sin(e.t * 2) * 3;
      l.linha(`M-12 -3 l${-7 + a} 4 M10 -3 l${7 + a} 4`, '#5BAA77', 5);
      l.elipse(20, -9, 6, 4.6, '#7CCB8E');
      l.circ(22, -10, 1.2, '#232A55');
      l.folha('M-18 -4 Q-16 -21 0 -21 Q16 -21 18 -4 Z', '#2B7D58');
      l.linha('M-8 -5 L-4 -19 M7 -5 L4 -19 M-14 -11 H14', '#7CCB8E', 1.6);
    }),
    segredo('lula', 4, 420, 390, 28, 'noite', (l, e) => {
      l.clarao(0, -14, 52, '#5AB8FF', 1.7);
      l.folha('M0 -36 L11 -20 L6 -8 H-6 L-11 -20 Z', '#BFE8FF');
      const b = Math.sin(e.t * 3) * 3;
      l.linha(`M-5 -8 Q${-8 + b} 0 -6 8 M-1.6 -8 Q${-2 + b} 2 -2 10 M2 -8 Q${3 + b} 2 2 10 M5 -8 Q${8 + b} 0 6 8`, '#8FD6FF', 2.2);
      l.circ(-3, -13, 1.6, '#232A55');
      l.circ(3, -13, 1.6, '#232A55');
    }),
  ],
});

// ---------- Nara ----------
const CERVOS: [number, number, number, boolean][] = [[226, 372, 1, false], [330, 366, 0.86, true], [430, 376, 1.05, true], [574, 368, 0.9, false]];
const nara = (): Cena => ({
  id: 'nara', mundo: 'osaka', rotulo: 'Cervos, pagode e o grande salão de Nara', foco: 0.45,
  camadas: [
    folha(0.12, 0.5, (l) => morros(l, 318, 66, 104, '#7FB08F', 4)),
    folha(0.34, 0.16, (l) => {
      morros(l, 334, 26, 80, '#5C9F72', 8);
      l.em(236, 334, () => {
        l.ret(-84, -34, 168, 34, '#F6EBDD');
        for (let i = 0; i < 12; i++) l.ret(-82 + i * 14.6, -34, 4, 34, '#8A4B34');
        l.retAceso(-10, -28, 20, 28, l.luz.noite > 0.3 ? '#FFD98A' : '#5A3A35', 1);
        telhado(l, 0, -33, 192, 17, '#4A5470');
        l.ret(-56, -66, 112, 18, '#F6EBDD');
        for (let i = 0; i < 9; i++) l.ret(-55 + i * 13, -66, 3.4, 18, '#8A4B34');
        telhado(l, 0, -64, 140, 32, '#4A5470');
        l.folha('M-37 -96 q-6 -10 3 -12 l2 12 Z M37 -96 q6 -10 -3 -12 l-2 12 Z', '#FFC42E');
      });
    }),
    folha(0.6, 0, (l) => {
      l.folha('M-20 430 L-20 352 Q160 336 330 350 T720 344 L720 430 Z', '#4C9A66');
      pagoda(l, 408, 352, 1.05, 5, '#C9523B', '#3F4A6B');
      for (const [x, s] of [[24, 1], [70, 0.8], [470, 0.9], [528, 1.05]]) arvore(l, x, 356, s, '#2F8357', '#4FAE77');
      pinheiro(l, 116, 354, 0.9);
      pinheiro(l, 580, 352, 1);
    }),
    folha(0.88, 0, (l) => {
      l.folha('M-20 430 L-20 368 Q140 356 300 368 T760 362 L760 430 Z', '#6BB57E');
      l.folha('M250 430 Q290 384 322 366 L356 366 Q380 396 420 430 Z', '#E8D8B7');
    }),
    folha(1.1, 0, (l) => capim(l, 394, '#3B8A5C')),
  ],
  atores: [
    atorNuvem('n1', 0, 330, 170, 0.8),
    {
      id: 'pipa', camada: 0, x: 120, y: 200, r: 30,
      pos: (_e, q) => pos0(120 + Math.sin(q.t * 0.7) * 26, 190 + Math.cos(q.t * 0.9) * 10),
      des(l, e, q) {
        const x = 120 + Math.sin(q.t * 0.7) * 26;
        const y = 190 + Math.cos(q.t * 0.9) * 10 - Math.abs(pulo(e, q)) * 20;
        l.linha(`M${x} ${y} Q${x + 30} ${y + 80} 200 330`, '#FFFFFF', 1, 0.7);
        l.em(x, y, () => {
          l.poli([0, -20, 15, 0, 0, 22, -15, 0], '#E2452B');
          l.circ(0, 0, 6, '#FFFFFF');
          l.linha('M0 22 q-8 10 0 18 q8 8 0 18', '#FFC42E', 2.4);
        }, Math.sin(q.t * 1.4) * 0.22, 1.05);
      },
    },
    {
      id: 'pagode', camada: 2, x: 408, y: 270, r: 48, des(l, e, q) { const k = desde(e, q, 3); if (k < 1) l.clarao(408, 278, 110, '#FFC66B', 1 + (1 - k)); },
      toque: (_e, _q, m) => m.solta(m.naTela(2, 408), 230, 'papel', 20, ['#F47FA0', '#FFB9CC', '#FFFFFF']),
    },
    ...[172, 382, 500, 640].map((x, i): Ator => ({
      id: `pedra${i}`, camada: 3, x, y: 342, r: 18, des: (l, e) => lanternaDePedra(l, x, 368, 0.95, e.n % 2 ? 2 : 1),
    })),
    ...CERVOS.map(([x, y, s, vira], i): Ator => ({
      id: `cervo${i}`, camada: 3, x, y: y - 26, r: 36,
      des(l, e, q) {
        const k = desde(e, q, 1.9);
        // toque: ele faz a reverência, espera e levanta
        const curva = k < 1 ? Math.sin(Math.min(1, k * 1.15) * Math.PI) : Math.max(0, Math.sin(q.t * 0.35 + i * 1.8) - 0.86) * 4;
        cervo(l, x, y, s, Math.min(1, curva), vira);
      },
    })),
    segredo('biscoito', 3, 498, 380, 24, 'dia', (l) => {
      cervo(l, -4, 0, 0.56, 0, false, '#D9A066');
      l.circ(12, -17, 5.4, '#E9C28C');
      l.linha('M9.6 -17 h5 M12 -19.6 v5', '#A9683C', 1);
    }),
    segredo('coruja', 2, 126, 300, 24, 'noite', (l, e) => {
      l.folha('M-10 0 Q-13 -20 0 -21 Q13 -20 10 0 Z', '#A9835E');
      l.folha('M-9 -16 L-11 -25 L-4 -20 Z M9 -16 L11 -25 L4 -20 Z', '#A9835E');
      const pisca = Math.sin(e.t * 1.7) > 0.95 ? 0.4 : 3.4;
      l.elipse(-4, -13, 3.8, pisca + 0.6, '#FFF1D6');
      l.elipse(4, -13, 3.8, pisca + 0.6, '#FFF1D6');
      l.elipse(-4, -13, 1.7, Math.min(1.7, pisca), '#232A55');
      l.elipse(4, -13, 1.7, Math.min(1.7, pisca), '#232A55');
      l.poli([-1.6, -10, 1.6, -10, 0, -6.6], '#FFC42E');
    }),
  ],
});

// ---------- Jardim de luzes ----------
const OVOS: [number, number, number, number][] = [
  // camada, x, y, escala
  [1, 60, 344, 0.62], [1, 138, 338, 0.7], [1, 236, 346, 0.66], [1, 330, 340, 0.74], [1, 420, 346, 0.6],
  [3, 60, 382, 1.1], [3, 156, 388, 0.92], [3, 262, 380, 1.24], [3, 370, 390, 1], [3, 470, 380, 1.3], [3, 580, 388, 1.05], [3, 676, 382, 1.15],
];
const TONS = ['#FF5C9A', '#FFB02E', '#4DE1C1', '#4DA8FF', '#A06BFF', '#FF6B5C'];
const luzes = (): Cena => {
  // a onda de cor nasce onde o dedo toca e corre pelos ovos
  const onda0 = { x: 0, t: -99, tom: 0, antes: 0 };
  const tomDe = (x: number, q: Quadro) => (Math.abs(x - onda0.x) < (q.t - onda0.t) * 260 ? onda0.tom : onda0.antes);
  return {
    id: 'luzes', mundo: 'osaka', rotulo: 'Jardim com ovos de luz que mudam de cor', foco: 0.5,
    camadas: [
      folha(0.12, 0.35, (l) => { for (let i = 0; i < 9; i++) arvore(l, 10 + i * 56, 336, 1.3 + acaso(i) * 0.5, '#3B8A6B', '#52A583'); l.ret(-20, 330, 520, 100, '#3B8A6B'); }),
      folha(0.36, 0.1, (l) => l.folha('M-20 430 L-20 340 Q120 326 260 340 T560 336 L560 430 Z', '#3F9A6E')),
      folha(0.62, 0, (l) => {
        l.folha('M-20 430 L-20 358 Q180 346 330 358 T720 352 L720 430 Z', '#2F8357');
        l.folha('M190 372 Q270 354 400 362 Q470 368 440 384 L200 388 Q168 382 190 372 Z', '#4FA3D9');
        for (const [x, s] of [[28, 1.7], [534, 1.8], [604, 1.4]]) arvore(l, x, 362, s, '#2B7D58', '#3E9B70');
      }),
      folha(0.9, 0, (l) => l.folha('M-20 430 L-20 382 Q160 372 330 384 T780 378 L780 430 Z', '#3B9A67')),
      folha(1.1, 0, (l) => capim(l, 402, '#22704D')),
    ],
    atores: [
      ...OVOS.map(([camada, x, y, s], i): Ator => ({
        id: `ovo${i}`, camada, x, y: y - 24 * s, r: 26 * s,
        des(l, e, q) {
          const px = x - (camada === 1 ? 0 : 60);
          const tom = tomDe(px, q);
          const cor = l.luz.noite > 0.2 || q.t - onda0.t < 5 ? css(mistura(hex('#F4F1EA'), hex(TONS[(tom + (i % 3 === 0 ? 1 : 0)) % 6]), Math.max(l.luz.noite, q.t - onda0.t < 5 && onda0.t > 0 ? 0.75 : 0))) : l.cor('#F4F1EA');
          const p = pulo(e, q, 1.6);
          l.em(x, y, () => {
            l.clarao(0, -26, 62, TONS[(tom + (i % 3 === 0 ? 1 : 0)) % 6], 1);
            l.c.beginPath();
            l.c.ellipse(0, -26, 18, 27, 0, 0, 7);
            l.c.fillStyle = cor;
            l.c.fill();
            l.c.strokeStyle = 'rgba(255,255,255,.55)';
            l.c.lineWidth = 1.2;
            l.c.stroke();
            l.c.beginPath();
            l.c.ellipse(-6, -36, 4, 9, 0.35, 0, 7);
            l.c.fillStyle = 'rgba(255,255,255,.5)';
            l.c.fill();
          }, p * 0.42 + Math.sin(q.t * 0.8 + i) * 0.03, s);
        },
        toque(_e, q, m) {
          onda0.antes = onda0.tom;
          onda0.tom = (onda0.tom + 1) % 6;
          onda0.t = q.t;
          onda0.x = x - (camada === 1 ? 0 : 60);
          m.solta(m.naTela(camada, x), y - 30 * s, 'luz', 16, [TONS[onda0.tom], '#FFFFFF']);
        },
      })),
      segredo('koi', 2, 330, 376, 26, 'dia', (l, e) => {
        l.em(Math.sin(e.t * 0.6) * 26, -4, () => {
          l.folha('M-20 0 Q-6 -10 12 -5 Q20 -2 20 0 Q20 3 12 5 Q-6 9 -20 0 Z', '#FFFFFF');
          l.folha('M-8 -6 Q2 -9 6 -4 Q0 2 -8 -1 Z M10 -4 Q18 -3 20 0 Q14 2 10 -4 Z', '#E2452B');
          l.folha('M-18 0 Q-30 -9 -32 -4 Q-27 0 -32 5 Q-26 8 -18 0 Z', '#FFB59E');
        }, 0, Math.cos(e.t * 0.6) > 0 ? 1 : -1, 1);
      }),
      segredo('vagalume', 2, 470, 324, 26, 'noite', (l, e) => {
        for (let i = 0; i < 5; i++) {
          const x = Math.sin(e.t * (0.7 + i * 0.13) + i * 2) * 20;
          const y = Math.cos(e.t * (0.9 + i * 0.1) + i) * 14 - 8;
          l.clarao(x, y, 15, '#D8FF6B', 1.6 + 0.4 * Math.sin(e.t * 3 + i));
          l.circ(x, y, 1.8, '#F3FFC2', true);
        }
      }),
    ],
  };
};

// ---------- Kawaguchiko e o Fuji ----------
const lago = (l: Lapis, y: number) => {
  onda(l, y, 2, 40, '#4C93D6');
  l.folha(`M70 ${y + 4} C150 ${y + 14} 196 ${y + 44} 214 ${y + 62} H262 C284 ${y + 40} 330 ${y + 12} 400 ${y + 4} Z`, '#3F7FC0');
  l.folha(`M200 ${y + 48} L214 ${y + 62} H262 L276 ${y + 46} L254 ${y + 50} L240 ${y + 44} L224 ${y + 50} Z`, '#DCEBFA');
  for (let i = 0; i < 12; i++) l.ret(acaso(i) * 540, y + 8 + acaso(i + 20) * 50, 20 + acaso(i + 4) * 26, 1.6, '#BFE0F7', 1);
};
const cenaFuji = (): Cena => ({
  id: 'fuji', mundo: 'fuji', rotulo: 'Monte Fuji, lago Kawaguchi e pagode vermelho', foco: 0.5,
  camadas: [
    folha(0.08, 0.1, (l) => { l.ret(-20, 312, 520, 120, '#5F8FC4'); fuji(l, 214, 316, 1.02); }),
    folha(0.28, 0.22, (l) => {
      l.folha('M-20 430 L-20 306 Q60 284 130 312 Q180 322 250 318 Q330 318 380 298 Q440 282 560 316 L560 430 Z', '#3F7F75');
      for (let i = 0; i < 9; i++) l.ret(150 + i * 17, 312 - (i % 3) * 2, 10, 8, ['#FFFFFF', '#F2C6A0', '#E9E2D4'][i % 3], 1);
      for (let i = 0; i < 9; i++) l.retAceso(153 + i * 17, 315 - (i % 3) * 2, 3, 3, '#FFD777', 0.5);
    }),
    folha(0.48, 0, (l) => lago(l, 326)),
    folha(0.86, 0, (l) => {
      l.folha('M430 430 Q470 372 540 352 Q620 330 780 340 L780 430 Z', '#2F7D5C');
      pagoda(l, 560, 356, 1.18, 5);
      for (const [x, s] of [[496, 0.9], [624, 1.2], [664, 1], [462, 0.6]]) pinheiro(l, x, 372, s, '#1F6B4C');
      l.folha('M-20 430 L-20 372 Q40 362 96 384 Q130 398 150 430 Z', '#2F7D5C');
      for (const [x, s] of [[4, 1.1], [44, 0.8]]) pinheiro(l, x, 380, s, '#1F6B4C');
      // onsen ao ar livre
      l.folha('M250 398 Q256 380 310 378 Q372 378 380 398 Z', '#7F8AA3');
      l.folha('M262 396 Q270 385 312 384 Q362 384 368 396 Z', '#9BD8E3');
    }),
    folha(1.1, 0, (l) => capim(l, 402, '#256B51')),
  ],
  atores: [
    {
      id: 'fuji', camada: 0, x: 214, y: 230, r: 74,
      des(l, e, q) {
        const k = desde(e, q, 2.2);
        if (k < 1) for (let i = 0; i < 12; i++) {
          const a = Math.min(1, k * 1.4 + acaso(i) * 0.1);
          l.circ(214 + (acaso(i + 3) - 0.5) * (40 + a * 170), 170 + a * a * 118 + acaso(i + 8) * 10, (3 + acaso(i) * 6) * (1 - k * 0.6), '#FFFFFF');
        }
      },
      toque: (_e, _q, m) => m.solta(m.naTela(0, 214), 170, 'papel', 26, ['#FFFFFF', '#E6F3F8']),
    },
    atorNuvem('n1', 1, 90, 214, 0.9), atorNuvem('n2', 1, 390, 236, 0.75),
    {
      id: 'veleiro', camada: 2, x: 0, y: 340, r: 32,
      pos: (_e, q) => pos0(90 + ((q.t * 8) % 460), 340),
      des(l, e, q) { barco(l, 90 + ((q.t * 8) % 460), 350, 0.9, '#E2452B', '#FFC42E', Math.sin(q.t * 1.5) * 0.05 + pulo(e, q, 1.4) * 0.4); },
    },
    {
      id: 'pagode', camada: 3, x: 560, y: 280, r: 50, des(l, e, q) { const k = desde(e, q, 3); if (k < 1) l.clarao(560, 282, 120, '#FF9B6B', 1 + (1 - k)); },
      toque: (_e, _q, m) => m.solta(m.naTela(3, 560), 230, 'papel', 22, ['#F47FA0', '#FFB9CC', '#FFFFFF']),
    },
    {
      id: 'onsen', camada: 3, x: 314, y: 380, r: 40,
      des(l, _e, q) {
        gente(l, 298, 392, '#FFD9B8', 0, 0.8);
        gente(l, 326, 394, '#FFD9B8', 0, 0.74, '#7A4B33');
        l.ret(293, 366, 10, 3, '#FFFFFF', 1.5);
        l.folha('M262 398 Q270 389 312 388 Q362 389 368 398 Z', '#9BD8E3');
        for (let i = 0; i < 3; i++) {
          const k = (q.t * 0.35 + i / 3) % 1;
          l.c.globalAlpha = 0.5 * (1 - k);
          l.circ(290 + i * 24 + Math.sin(q.t + i) * 5, 382 - k * 44, 5 + k * 9, '#FFFFFF');
          l.c.globalAlpha = 1;
        }
      },
      toque: (_e, _q, m) => m.solta(m.naTela(3, 314), 378, 'fumaca', 16, ['#FFFFFF']),
    },
    segredo('falcao', 1, 300, 210, 28, 'dia', (l, e) => {
      l.em(Math.sin(e.t * 0.5) * 34, Math.cos(e.t * 0.5) * 9, () => {
        l.folha('M0 -2 Q-14 -14 -34 -8 Q-20 -4 -7 5 Q0 9 7 5 Q20 -4 34 -8 Q14 -14 0 -2 Z', '#8A5A3C');
        l.folha('M-4 4 L0 16 L4 4 Z', '#5A3A28');
        l.circ(0, -4, 3.6, '#F3E2C6');
      }, Math.sin(e.t * 0.5) * 0.2);
    }),
    segredo('berinjela', 3, 420, 386, 22, undefined, (l) => {
      l.folha('M0 -24 Q14 -22 13 -8 Q12 6 0 6 Q-12 6 -13 -8 Q-14 -22 0 -24 Z', '#5B3A9A');
      l.folha('M-6 -16 Q-9 -6 -5 0', '#8E6BD0');
      l.folha('M-10 -20 L-4 -27 L0 -33 L4 -27 L10 -20 L4 -20 L0 -15 L-4 -20 Z', '#3C9A5F');
    }),
  ],
});

// ---------- Montanhas-russas com o Fuji atrás (Fuji-Q) ----------
const trGigante = trilho([[-60, 318], [10, 312], [92, 150], [116, 148], [176, 306], [232, 200], [288, 308], [342, 236], [396, 310], [520, 312], [600, 312]]);
const trLoop = trilho([[-40, 346], [60, 340], [140, 336], [204, 306], [230, 262], [206, 226], [170, 230], [156, 268], [186, 318], [262, 344], [320, 300], [352, 264], [388, 300], [440, 344], [560, 346], [700, 346]]);
const velocidade = (): Cena => ({
  id: 'velocidade', mundo: 'fuji', rotulo: 'Montanhas-russas com o Monte Fuji atrás', foco: 0.42,
  camadas: [
    folha(0.07, 0.16, (l) => { l.ret(-20, 312, 520, 120, '#5F8FC4'); fuji(l, 236, 316, 0.94); }),
    folha(0.3, 0.12, (l) => { morros(l, 326, 18, 70, '#4C9484', 3); desenharTrilho(l, trGigante, '#F3F6FC', '#8FA6CC', 330); }),
    folha(0.58, 0, (l) => { l.ret(-20, 344, 760, 90, '#4C9A66'); desenharTrilho(l, trLoop, '#E2452B', '#FFD0C2', 350); }),
    folha(0.88, 0, (l) => {
      l.ret(-20, 370, 800, 70, '#E6DCCB');
      l.em(430, 372, () => {
        l.ret(-62, -44, 124, 44, '#FFFFFF');
        for (let i = 0; i < 8; i++) l.folha(`M${-64 + i * 16} -44 h16 v11 q-8 7 -16 0 Z`, i % 2 ? '#FFFFFF' : '#2C6FC9');
        l.poli([-70, -44, 0, -72, 70, -44], '#E2452B');
        l.retAceso(-14, -30, 28, 30, l.luz.noite > 0.3 ? '#FFE3A3' : '#3E5B8F', 3);
      });
      for (const [x, s] of [[30, 1.1], [70, 0.8], [600, 1.2], [644, 0.9]]) pinheiro(l, x, 374, s, '#1F6B4C');
      for (const x of [180, 270]) lampada(l, x, 372);
    }),
    folha(1.1, 0, (l) => canteiro(l, 394, '#2F8357', ['#FFFFFF', '#9FC4FF', '#FFC42E'])),
  ],
  atores: [
    atorNuvem('n1', 0, 70, 220, 0.7), atorNuvem('n2', 0, 390, 180, 0.8),
    atorTrem('gigante', 1, trGigante, '#2C6FC9', 104, { alvo: [104, 220], r: 80 }),
    atorTrem('loop', 2, trLoop, '#FFC42E', 88, { alvo: [196, 280], r: 66 }),
    ...([[372, 330], [488, 330]] as const).map(([x, y], i): Ator => ({
      id: `bandeira${i}`, camada: 3, x, y: y - 40, r: 20,
      des(l, e, q) {
        const b = Math.sin(q.t * 5 + i) * 4 * (1 + Math.abs(pulo(e, q)) * 3);
        l.ret(x - 1.4, y - 62, 2.8, 70, '#7F8AA3');
        l.folha(`M${x + 1} ${y - 62} Q${x + 14} ${y - 66 + b} ${x + 30} ${y - 58 - b} L${x + 30} ${y - 44 - b} Q${x + 14} ${y - 50 + b} ${x + 1} ${y - 44} Z`, i ? '#FFC42E' : '#E2452B');
      },
    })),
    ...[0, 1, 2].map((i): Ator => ({
      id: `g${i}`, camada: 3, x: 0, y: 352, r: 16,
      pos: (_e, q) => pos0(((q.t * (10 + i * 3) + i * 230) % 760) - 20, 356),
      des: (l, e, q) => gente(l, ((q.t * (10 + i * 3) + i * 230) % 760) - 20, 380 - Math.abs(pulo(e, q)) * 24, FESTA[i], q.t * 7 + i, 0.94),
    })),
    segredo('daruma', 3, 540, 376, 22, undefined, (l, e) => {
      l.em(0, 0, () => {
        l.folha('M-15 -4 Q-18 -30 0 -30 Q18 -30 15 -4 Q10 2 0 2 Q-10 2 -15 -4 Z', '#E2452B');
        l.folha('M-10 -18 Q-9 -26 0 -24 Q9 -26 10 -18 Q9 -9 0 -9 Q-9 -9 -10 -18 Z', '#FFF1D6');
        l.circ(-4, -17, 3, '#FFFFFF');
        l.circ(4, -17, 3, '#FFFFFF');
        l.circ(-4, -17, 1.7, '#232A55');
        l.linha('M-8 -22 q4 -3 7 0 M1 -22 q4 -3 7 0 M-3 -12 q3 2 6 0', '#232A55', 1.4);
        l.linha('M-6 -4 h12 M0 -7 v8', '#FFC42E', 1.8);
      }, e.k * 0.7);
    }),
    segredo('fantasma', 2, 470, 336, 28, 'noite', (l, e) => {
      const b = Math.sin(e.t * 1.6) * 4;
      l.em(0, b, () => {
        l.clarao(0, -20, 40, '#B9C8FF', 1.3);
        l.folha('M-13 -8 Q-16 -38 0 -38 Q16 -38 13 -8 Q10 6 2 14 Q4 4 -2 2 Q-10 0 -13 -8 Z', '#F4F6FF');
        l.circ(-4, -25, 2, '#232A55');
        l.circ(5, -25, 2, '#232A55');
        l.elipse(0.5, -18, 2.4, 3.4, '#232A55');
        l.poli([-6, -37, 0, -44, 6, -37], '#FFFFFF');
      });
    }),
  ],
});

// ---------- Porto com vulcão (DisneySea) ----------
const porto = (): Cena => ({
  id: 'porto', mundo: 'toquio', rotulo: 'Porto antigo, barcos e um vulcão', foco: 0.46,
  camadas: [
    folha(0.12, 0.2, (l) => {
      l.folha('M40 340 Q110 300 150 236 Q172 196 186 176 L250 176 Q268 206 296 246 Q340 304 420 340 L480 430 H-20 Z', '#8E5A48');
      l.folha('M218 176 H250 Q268 206 296 246 Q340 304 420 340 H300 Q250 250 218 176 Z', '#6B4038');
      l.folha('M186 176 L250 176 L244 190 L232 184 L222 196 L208 184 L196 192 Z', '#F28A3C');
    }),
    folha(0.36, 0.08, (l) => {
      l.folha('M-20 430 L-20 316 Q40 292 84 318 Q160 306 210 326 Q330 304 380 322 Q450 290 560 318 L560 430 Z', '#A87A5E');
      l.em(360, 322, () => {
        l.c.beginPath();
        l.c.arc(0, 0, 40, Math.PI, 0);
        l.c.fillStyle = l.cor('#C9A25B');
        l.c.fill();
        l.linha('M-40 0 A40 40 0 0 1 40 0 M-24 0 Q-22 -32 0 -40 Q22 -32 24 0 M0 0 V-40', '#7A5A33', 2.6);
        l.retAceso(-10, -16, 20, 16, '#FFE3A3', 10);
      });
    }),
    folha(0.6, 0, (l) => {
      const casa = (x: number, w: number, h: number, c: string) => {
        predio(l, x, 358, { w, h, cor: c, col: 14, andar: 19 });
        l.folha(`M${x - 4} ${358 - h} L${x + 6} ${358 - h - 13} H${x + w - 6} L${x + w + 4} ${358 - h} Z`, '#C9593F');
      };
      casa(-8, 54, 72, '#F6D7A7');
      casa(48, 46, 94, '#F0B08A');
      casa(96, 58, 64, '#F9E8C4');
      l.em(176, 358, () => {
        l.ret(-13, -112, 26, 112, '#F3DDB3');
        l.poli([-18, -112, 0, -140, 18, -112], '#2FA79B');
        l.retAceso(-6, -98, 12, 18, l.luz.noite > 0.3 ? '#FFE3A3' : '#8A5638', 6);
      });
      casa(470, 60, 70, '#F9E0B5');
      casa(532, 50, 92, '#EFA98C');
      casa(584, 62, 66, '#F6D7A7');
      l.ret(-20, 354, 760, 90, '#D9B98C');
    }),
    folha(0.86, 0, (l) => {
      l.folha('M-20 430 L-20 372 H220 V382 H430 V372 H790 V430 Z', '#B99872');
      l.folha('M214 380 Q325 320 436 380 L436 372 Q325 306 214 372 Z', '#9A7453');
      l.linha('M230 366 V356 M262 350 V338 M296 340 V328 M330 336 V324 M364 341 V329 M396 351 V339 M422 365 V355 M226 358 Q325 306 426 358', '#7A5A44', 2.4);
      for (const x of [70, 180, 480, 600]) lampada(l, x, 374, 50);
    }),
    folha(1.1, 0, (l) => { onda(l, 386, 6, 56, '#2F82C4'); onda(l, 402, 6, 50, '#1F63A8', 20); }),
  ],
  atores: [
    {
      id: 'vulcao', camada: 0, x: 218, y: 214, r: 70, tras: true,
      des(l, e, q) {
        const k = desde(e, q, 3.4);
        l.clarao(218, 176, 90, '#FF7A3C', k < 1 ? 1 + (1 - k) : 0.9);
        for (let i = 0; i < 5; i++) {
          const f = (q.t * (0.13 + (1 - k) * 0.5) + i / 5) % 1;
          l.c.globalAlpha = 0.6 * (1 - f);
          l.circ(218 + Math.sin(q.t * 0.6 + i * 2) * 9 + f * 26, 176 - f * 66, 9 + f * 17, l.luz.noite > 0.5 ? '#8E86B8' : '#E9E2E6');
          l.c.globalAlpha = 1;
        }
      },
      toque(_e, _q, m) {
        for (let i = 0; i < 4; i++) setTimeout(() => m.solta(m.naTela(0, 218), 172, i % 2 ? 'papel' : 'luz', 16, ['#FF7A3C', '#FFC42E', '#E2452B'], 1.5), i * 170);
      },
    },
    atorNuvem('n1', 0, 70, 196, 0.7), atorNuvem('n2', 0, 390, 220, 0.8),
    ...[0, 1].map((i): Ator => ({
      id: `barco${i}`, camada: 4, x: 0, y: 366, r: 36, tras: true,
      pos: (_e, q) => pos0(((q.t * (11 + i * 5) + 180 + i * 330) % 880) - 50, 366),
      des: (l, e, q) => barco(l, ((q.t * (11 + i * 5) + 180 + i * 330) % 880) - 50, 384 + i * 5, 1.15, i ? '#2C6FC9' : '#A9683C', i ? '#FFC42E' : '#F47FA0', Math.sin(q.t * 1.4 + i) * 0.06 + pulo(e, q, 1.4) * 0.5),
    })),
    segredo('kappa', 4, 330, 388, 26, 'dia', (l, e) => {
      l.em(0, Math.sin(e.t * 1.4) * 3, () => {
        l.folha('M-14 0 Q-17 -26 0 -27 Q17 -26 14 0 Z', '#5BAA77');
        l.folha('M-15 -22 L-20 -28 L-9 -27 L-6 -31 H6 L9 -27 L20 -28 L15 -22 Z', '#2F6E57');
        l.elipse(0, -29, 7, 2.6, '#BFE8FF');
        l.circ(-5, -17, 2.6, '#FFFFFF');
        l.circ(5, -17, 2.6, '#FFFFFF');
        l.circ(-4.6, -17, 1.3, '#232A55');
        l.circ(5.4, -17, 1.3, '#232A55');
        l.poli([-5, -12, 5, -12, 0, -6], '#FFC42E');
      });
    }),
    segredo('umibozu', 4, 560, 392, 34, 'noite', (l, e) => {
      l.em(0, Math.sin(e.t * 0.8) * 5, () => {
        l.folha('M-28 6 Q-32 -40 0 -42 Q32 -40 28 6 Z', '#3B3568');
        l.circ(-10, -22, 5, '#FFF1D6', true);
        l.circ(10, -22, 5, '#FFF1D6', true);
        l.circ(-9, -21.5, 2, '#14173A');
        l.circ(11, -21.5, 2, '#14173A');
      });
    }),
  ],
});

// ---------- Castelo de contos (Disneyland) ----------
const torre = (l: Lapis, x: number, w: number, h: number, bico: number, telha: string, base = 0) => {
  l.ret(x - w / 2, base - h, w, h, '#FBF6F2');
  l.poli([x - w / 2 - 4, base - h, x, base - h - bico, x + w / 2 + 4, base - h], telha);
  l.retAceso(x - 2.6, base - h + 8, 5.2, 9, l.luz.noite > 0.3 ? '#FFD777' : '#6F86B8', 2.6);
  l.linha(`M${x} ${base - h - bico} v-9`, '#FFC42E', 1.8);
};
const castelo = (): Cena => ({
  id: 'castelo', mundo: 'toquio', rotulo: 'Castelo de contos de fadas, balões e carrossel', foco: 0.5,
  camadas: [
    folha(0.1, 0.55, (l) => morros(l, 326, 50, 80, '#A9A6DE', 5)),
    folha(0.34, 0.04, (l) => {
      morros(l, 338, 18, 60, '#7CC08F', 2);
      l.em(242, 338, () => {
        l.clarao(0, -70, 130, '#C9A8FF', 0.8);
        torre(l, 0, 22, 128, 46, '#5A78D6');
        torre(l, -26, 16, 96, 34, '#6C8AE0');
        torre(l, 26, 16, 100, 34, '#6C8AE0');
        torre(l, -56, 20, 72, 30, '#5A78D6');
        torre(l, 56, 20, 72, 30, '#5A78D6');
        l.ret(-66, -44, 132, 44, '#F1E9F2');
        for (let i = 0; i < 9; i++) l.ret(-66 + i * 15.4, -51, 8, 8, '#F1E9F2');
        l.folha('M-14 0 V-20 Q0 -40 14 -20 V0 Z', l.luz.noite > 0.3 ? '#FFD777' : '#5B4B8A');
      });
    }),
    folha(0.6, 0, (l) => {
      l.folha('M-20 430 L-20 354 Q180 344 330 356 T740 350 L740 430 Z', '#5BAA77');
      for (const x of [30, 78, 126, 470, 520, 572]) { l.ret(x - 2, 336, 4, 20, '#7A4B33'); l.circ(x, 326, 15, '#2F8F63'); l.circ(x - 4, 322, 8, '#4FAE77'); }
      l.folha('M190 430 Q250 380 262 352 H322 Q334 380 394 430 Z', '#F1DFC4');
    }),
    folha(0.88, 0, (l) => {
      l.ret(-20, 374, 800, 70, '#F1DFC4');
      for (const x of [120, 226, 560, 660]) lampada(l, x, 376, 48);
    }),
    folha(1.1, 0, (l) => canteiro(l, 394, '#3C9A5F', ['#F47FA0', '#FFFFFF', '#FFC42E', '#9B7BEA'])),
  ],
  atores: [
    ...([[96, 224, 0.92, '#E2452B', '#FFC42E'], [390, 196, 0.72, '#2FA79B', '#FFFFFF']] as const).map(([x, y, s, a, b], i): Ator => ({
      id: `balao${i}`, camada: 0, x, y, r: 34,
      pos: (_e, q) => pos0(x + Math.sin(q.t * 0.25 + i) * 12, y + Math.sin(q.t * 0.6 + i) * 7),
      des: (l, e, q) => balao(l, x + Math.sin(q.t * 0.25 + i) * 12, y + Math.sin(q.t * 0.6 + i) * 7 - Math.sin(desde(e, q, 2.4) * Math.PI) * 40, s, a, b),
    })),
    {
      id: 'castelo', camada: 1, x: 242, y: 256, r: 70, des(l, e, q) { const k = desde(e, q, 3); if (k < 1) l.clarao(242, 258, 150, '#E6C6FF', 1 + (1 - k)); },
      toque: (_e, q, m) => (q.luz.noite > 0.4 ? fogosNoCeu(q, m, 5) : m.solta(m.naTela(1, 242), 190, 'papel', 30, FESTA)),
    },
    {
      id: 'carrossel', camada: 3, x: 400, y: 340, r: 52,
      des(l, e, q) {
        e.v.a = (e.v.a ?? 0) + q.dt * (0.7 + 3 * (1 - desde(e, q, 3)));
        l.em(400, 378, () => {
          l.clarao(0, -40, 80, '#FFC66B', 1);
          l.elipse(0, -2, 58, 8, '#C9593F');
          l.ret(-7, -58, 14, 56, '#FFF1D6');
          for (const frente of [false, true]) for (let i = 0; i < 6; i++) {
            const a = e.v.a + (i / 6) * Math.PI * 2;
            if (Math.sin(a) > 0 !== frente) continue;
            const x = Math.cos(a) * 44;
            const y = -22 + Math.sin(q.t * 3 + i) * 4;
            l.linha(`M${x} -58 V-4`, '#FFC42E', 1.8);
            l.folha(`M${x - 11} ${y} q2 -9 10 -7 l5 -9 l6 4 l-2 5 l-3 1 l0 7 l3 7 h-3 l-4 -6 h-6 l-4 6 h-3 Z`, ['#FFFFFF', '#F47FA0', '#9FC4FF'][i % 3]);
          }
          l.folha('M-64 -56 Q0 -66 64 -56 L4 -92 H-4 Z', '#E2577F');
          for (let i = 0; i < 9; i++) l.folha(`M${-64 + i * 14.2} -57 h14.2 q-7 14 -14.2 0 Z`, i % 2 ? '#FFFFFF' : '#FFC42E');
        });
      },
      toque: (_e, _q, m) => m.solta(m.naTela(3, 400), 300, 'papel', 18, FESTA),
    },
    ...[0, 1, 2].map((i): Ator => ({
      id: `g${i}`, camada: 3, x: 0, y: 356, r: 16,
      pos: (_e, q) => pos0(((q.t * (8 + i * 3) + i * 250) % 780) - 20, 360),
      des: (l, e, q) => gente(l, ((q.t * (8 + i * 3) + i * 250) % 780) - 20, 386 - Math.abs(pulo(e, q)) * 24, FESTA[i + 1], q.t * 7 + i, 0.94),
    })),
    segredo('teru-teru', 2, 126, 318, 24, 'dia', (l, e) => {
      l.em(0, -12, () => {
        l.linha('M0 -12 v8', '#7F8AA3', 1.4);
        l.folha('M-4 4 L-13 22 L-7 19 L-3 24 L2 19 L7 23 L13 20 L4 4 Z', '#FFFFFF');
        l.circ(0, 0, 8.4, '#FFFFFF');
        l.linha('M-4 4 Q0 7 4 4', '#E2452B', 2);
        l.circ(-3, -1, 1.2, '#232A55');
        l.circ(3, -1, 1.2, '#232A55');
        l.linha('M-2 2.4 q2 1.6 4 0', '#232A55', 1);
      }, Math.sin(e.t * 1.7) * 0.2 + e.k);
    }),
    {
      id: 'segredo-coelho-da-lua', segredo: 'coelho-da-lua', quando: 'noite', camada: 0, x: 0, y: 0, r: 26,
      pos: (_e, q) => { const a = lugarDoAstro(q.hora, q.vis, q.H); return pos0(a.x + q.cam * 0.1, a.y - (q.H - 420)); },
      des(l, _e, q) {
        const a = lugarDoAstro(q.hora, q.vis, q.H);
        l.em(a.x + q.cam * 0.1, a.y - (q.H - 420), () => {
          l.c.globalAlpha = 0.62;
          l.c.fillStyle = '#8D8AB0';
          l.c.fill(new Path2D('M-9 10 Q-12 0 -4 -2 Q-8 -14 -4 -15 Q0 -12 -1 -4 Q1 -14 5 -13 Q7 -8 2 -3 Q8 0 5 5 Q8 8 6 11 Z M9 11 V3 H15 V11 Z M8 -2 L12 2'));
          l.c.globalAlpha = 1;
        }, 0, 0.95);
      },
    },
  ],
});

// ---------- Shibuya ----------
const FIGURAS: ((l: Lapis, t: number) => void)[] = [
  (l, t) => { for (let i = 0; i < 5; i++) l.retAceso(-17 + i * 7.4, -4 - Math.abs(Math.sin(t * 3 + i)) * 12, 5, 8 + Math.abs(Math.sin(t * 3 + i)) * 12, FESTA[i], 1); },
  (l, t) => l.em(0, 0, () => { for (let i = 0; i < 5; i++) l.em(0, 0, () => { l.c.beginPath(); l.c.ellipse(0, -8, 4.6, 8, 0, 0, 7); l.c.fillStyle = l.aceso('#F47FA0'); l.c.fill(); }, (i / 5) * 6.283); l.circ(0, 0, 3, '#FFC42E', true); }, t * 0.8),
  (l, t) => { l.circ(Math.sin(t * 2) * 10, 0, 8, '#FFC42E', true); l.circ(-Math.sin(t * 2) * 10, 0, 5, '#E2452B', true); },
  (l, t) => { l.c.strokeStyle = l.aceso('#5DE0D0'); l.c.lineWidth = 3; l.c.beginPath(); for (let x = -18; x <= 18; x += 2) l.c.lineTo(x, Math.sin(x * 0.3 + t * 4) * 8); l.c.stroke(); },
];
const TELAS: [number, number, number, number][] = [[1, 118, 236, 1], [1, 334, 218, 1.2], [2, 36, 284, 0.9], [2, 498, 270, 1.1]];
const shibuya = (): Cena => ({
  id: 'shibuya', mundo: 'toquio', rotulo: 'Cruzamento de Shibuya com telões', foco: 0.5,
  camadas: [
    folha(0.12, 0.5, (l) => quarteirao(l, -10, 470, 334, [60, 150], ['#8C96C8', '#A2ABDA', '#7D88BD'], 21)),
    folha(0.34, 0.08, (l) => {
      predio(l, 20, 346, { w: 58, h: 118, cor: '#5C6FB5', topo: 'caixa' });
      predio(l, 84, 346, { w: 70, h: 138, cor: '#D9DDEF', topo: 'reto' });
      predio(l, 160, 346, { w: 50, h: 96, cor: '#C77A93' });
      predio(l, 212, 346, { w: 74, h: 176, cor: '#4B5CA3', topo: 'antena' });
      predio(l, 292, 346, { w: 86, h: 158, cor: '#E8E4F2', topo: 'caixa' });
      predio(l, 384, 346, { w: 60, h: 112, cor: '#7C8BD0' });
      predio(l, 448, 346, { w: 80, h: 134, cor: '#5C6FB5' });
    }),
    folha(0.62, 0, (l) => {
      predio(l, -10, 362, { w: 92, h: 104, cor: '#E8A15C', col: 14, andar: 17 });
      predio(l, 84, 362, { w: 66, h: 70, cor: '#5DA7A0', col: 13, andar: 16 });
      predio(l, 408, 362, { w: 56, h: 74, cor: '#C95F78', col: 13, andar: 16 });
      predio(l, 466, 362, { w: 92, h: 124, cor: '#F0D9B8', col: 15, andar: 18 });
      predio(l, 560, 362, { w: 70, h: 90, cor: '#6C7FC4', col: 13, andar: 16 });
      for (const [x, c1] of [[96, '#FF5C9A'], [420, '#4DE1C1'], [574, '#FFB02E']] as const) { l.clarao(x + 7, 316, 34, c1); l.retAceso(x, 296, 14, 44, c1, 4); for (let k = 0; k < 3; k++) l.retAceso(x + 3.5, 302 + k * 12, 7, 6, '#FFFFFF', 1); }
      l.ret(-20, 358, 760, 90, '#6E7699');
    }),
    folha(0.9, 0, (l) => {
      l.ret(-20, 360, 800, 80, '#5F6788');
      for (let i = 0; i < 30; i++) l.poli([i * 28 - 10, 366, i * 28 + 6, 366, i * 28 + 2, 384, i * 28 - 16, 384], '#F3F4FA', false);
      for (const x of [142, 520]) { l.ret(x, 300, 3, 62, '#3A3150'); l.ret(x - 7, 292, 17, 26, '#2B2A4A', 3); }
    }),
    folha(1.1, 0, (l) => { l.folha('M-20 430 V398 H840 V430 Z', '#C9CDDF'); l.ret(-20, 396, 860, 4, '#E8EAF4'); }),
  ],
  atores: [
    atorNuvem('n1', 0, 70, 160, 0.7),
    ...TELAS.map(([camada, x, y, s], i): Ator => ({
      id: `tela${i}`, camada, x, y, r: 28 * s,
      des(l, e, q) {
        const p = pulo(e, q, 0.6);
        l.em(x, y, () => {
          l.clarao(0, 0, 58, FESTA[(i + e.n) % 6], 1);
          l.ret(-26, -19, 52, 38, '#1E2350', 4);
          l.c.save();
          l.c.beginPath();
          l.c.roundRect(-23, -16, 46, 32, 2);
          l.c.fillStyle = l.aceso(['#2B2F78', '#F6E7F0', '#235A6B', '#3A1F5E'][(i + e.n) % 4]);
          l.c.fill();
          l.c.clip();
          FIGURAS[(i + e.n) % 4](l, q.t);
          l.c.restore();
        }, 0, s * (1 + p * 0.12));
      },
    })),
    {
      id: 'semaforo', camada: 3, x: 143, y: 306, r: 24,
      des(l, e, q) { const k = desde(e, q, 7); const abre = k < 1; l.circ(144.5, 299, 4.4, abre ? '#5A4458' : '#FF5C5C', !abre); l.circ(144.5, 311, 4.4, abre ? '#5DE08A' : '#3F5A52', abre); l.circ(522.5, 299, 4.4, abre ? '#5A4458' : '#FF5C5C', !abre); l.circ(522.5, 311, 4.4, abre ? '#5DE08A' : '#3F5A52', abre); },
    },
    // a multidão: atravessa quando o sinal é tocado, e aos poucos sozinha
    ...Array.from({ length: 12 }, (_, i): Ator => ({
      id: `p${i}`, camada: 3, x: 0, y: 360, r: 15,
      pos: (e) => pos0(e.v.x ?? 0, 362),
      des(l, e, q) {
        const abre = q.t % 14 < 8;
        const lado = i % 2 ? 1 : -1;
        e.v.x ??= 60 + ((i * 157) % 620);
        const anda = abre || i % 3 === 0 ? 1 : 0;
        e.v.x += lado * (13 + (i % 4) * 5) * q.dt * anda;
        if (e.v.x > 760) e.v.x = -20;
        if (e.v.x < -24) e.v.x = 756;
        gente(l, e.v.x, 378 + (i % 4) * 4 - Math.abs(pulo(e, q)) * 24, ['#E2452B', '#2C6FC9', '#FFC42E', '#2FA79B', '#F47FA0', '#F3F4FA'][i % 6], anda ? q.t * 8 + i : 0, 0.9, i % 4 === 0 ? '#C9A25B' : '#2B2438');
      },
    })),
    segredo('cao-fiel', 3, 596, 372, 26, 'dia', (l) => {
      l.ret(-16, -10, 32, 10, '#8E9AB3', 2);
      l.folha('M-9 -10 Q-12 -26 -4 -30 L7 -30 Q11 -20 10 -10 Z', '#A9835E');
      l.folha('M-9 -29 L-8 -42 L-2 -38 H5 L10 -42 L11 -30 Q8 -22 1 -22 Q-7 -22 -9 -29 Z', '#A9835E');
      l.circ(-3, -32, 1.3, '#232A55');
      l.circ(5, -32, 1.3, '#232A55');
      l.elipse(1, -28, 2, 1.5, '#232A55');
    }),
    segredo('taxi', 3, 330, 392, 30, 'noite', (l, e) => {
      l.clarao(38, -10, 40, '#FFF1B8', 1);
      l.folha('M-34 -4 V-14 Q-32 -18 -22 -18 L-14 -28 H12 L22 -18 Q34 -17 36 -11 V-4 Z', '#2F3B78');
      l.retAceso(-11, -25, 10, 7, '#BFE0F7', 1);
      l.retAceso(1, -25, 11, 7, '#BFE0F7', 1);
      l.retAceso(-5, -33, 10, 5, '#FFC42E', 2);
      l.circ(-20, -3, 5, '#14173A');
      l.circ(21, -3, 5, '#14173A');
      if (e.k) l.em(-1, -18, () => l.ret(-12, 0, 13, 13, '#4A5AA8', 2), Math.abs(e.k) * 1.2);
    }),
  ],
});

// ---------- Mirante com roda-gigante e jardins iluminados (Yomiuriland) ----------
const trMirante = trilho([[-60, 340], [40, 330], [100, 262], [150, 336], [204, 292], [258, 340], [330, 304], [380, 342], [560, 344], [660, 344]]);
const mirante = (): Cena => ({
  id: 'mirante', mundo: 'toquio', rotulo: 'Roda-gigante no morro e jardins iluminados', foco: 0.46,
  camadas: [
    folha(0.12, 0.55, (l) => { quarteirao(l, -10, 470, 330, [16, 56], ['#93A6D6', '#A6B6E0'], 14, [16, 30]); }),
    folha(0.34, 0.06, (l) => l.folha('M-20 430 L-20 338 Q90 296 220 312 Q340 324 560 300 L560 430 Z', '#5BAA77')),
    folha(0.6, 0, (l) => { l.folha('M-20 430 L-20 350 Q180 338 360 352 T740 344 L740 430 Z', '#3C9A5F'); desenharTrilho(l, trMirante, '#FFFFFF', '#B9C5E0', 356); }),
    folha(0.88, 0, (l) => l.folha('M-20 430 L-20 378 Q180 366 380 380 T790 372 L790 430 Z', '#2F8357')),
    folha(1.1, 0, (l) => canteiro(l, 398, '#256B51', ['#F47FA0', '#9B7BEA', '#FFC42E', '#5DB9C9'])),
  ],
  atores: [
    atorNuvem('n1', 0, 330, 160, 0.8),
    {
      id: 'roda', camada: 1, x: 236, y: 226, r: 80, tras: true,
      des(l, e, q) {
        e.v.a = (e.v.a ?? 0) + q.dt * (0.14 + 1.5 * (1 - desde(e, q, 3)));
        l.clarao(236, 226, 130, FESTA[e.n % 6], 0.9);
        rodaGigante(l, 236, 226, 76, e.v.a, '#F3F6FC', ['#E2452B', '#FFC42E', '#2C6FC9', '#F47FA0', '#2FA79B', '#9B7BEA'], (i) => FESTA[(i + e.n + Math.floor(q.t * 2)) % 6]);
      },
      toque: (_e, q, m) => m.solta(m.naTela(1, 236), 226, q.luz.noite > 0.5 ? 'luz' : 'papel', 24, FESTA),
    },
    atorTrem('trem', 2, trMirante, '#E2452B', 70, { alvo: [120, 306], r: 56 }),
    ...[0, 1, 2].map((i): Ator => ({
      id: `gondola${i}`, camada: 2, x: 0, y: 260, r: 22,
      pos: (_e, q) => { const x = ((q.t * 14 + i * 220) % 700) - 30; return pos0(x, 246 + x * 0.05 + 18); },
      des(l, e, q) {
        if (!i) l.linha('M-40 244 L760 284', '#7F8AA3', 1.6);
        const x = ((q.t * 14 + i * 220) % 700) - 30;
        l.em(x, 246 + x * 0.05, () => { l.linha('M0 0 V9', '#7F8AA3', 2); l.ret(-12, 9, 24, 19, ['#FFC42E', '#E2452B', '#2FA79B'][i], 6); l.retAceso(-8, 13, 16, 7, l.luz.noite > 0.3 ? '#FFE3A3' : '#DCEBFA', 2); }, Math.sin(q.t * 1.2 + i) * 0.05 + pulo(e, q, 1.6) * 0.6);
      },
    })),
    ...[40, 130, 420, 520, 640].map((x, i): Ator => ({
      id: `copa${i}`, camada: 3, x, y: 340, r: 34,
      des: (l, e, q) => l.em(0, 0, () => copaDeLuz(l, x, 382, 1.05 + pulo(e, q) * 0.08, (i + e.n) % 6)),
      toque: (e, q, m) => m.solta(m.naTela(3, x), 340, q.luz.noite > 0.5 ? 'luz' : 'papel', 16, [FESTA[(i + e.n) % 6], '#FFFFFF']),
    })),
    segredo('kokeshi', 3, 300, 384, 22, undefined, (l, e) => {
      l.em(0, 0, () => {
        l.folha('M-8 0 Q-11 -20 -6 -22 H6 Q11 -20 8 0 Z', '#E2452B');
        l.linha('M-8 -8 H8 M-8 -12 H8', '#FFF1D6', 1.6);
        l.circ(0, -28, 9, '#FBE3C2');
        l.c.fillStyle = l.cor('#2B2438');
        l.c.beginPath();
        l.c.arc(0, -30, 9, Math.PI, 0);
        l.c.fill();
        l.linha('M-4 -27 h2.4 M1.8 -27 h2.4 M-1 -23.6 h2', '#2B2438', 1.3);
      }, e.k * 0.5);
    }),
    segredo('raposa', 2, 430, 350, 26, 'noite', (l, e) => {
      l.folha(`M10 -4 Q30 ${-12 + Math.sin(e.t * 2) * 4} 26 -26 Q16 -22 8 -8 Z`, '#F28A3C');
      l.folha('M-12 0 Q-13 -20 0 -21 Q12 -20 12 0 Z', '#F28A3C');
      l.folha('M-11 -20 L-13 -36 L-5 -29 H5 L13 -36 L11 -20 L0 -9 Z', '#F28A3C');
      l.folha('M-8 -18 L0 -9 L8 -18 L3 -20 L0 -16 L-3 -20 Z', '#FFFFFF');
      l.linha('M-7 -23 q2 -2 4 0 M3 -23 q2 -2 4 0', '#232A55', 1.6);
      l.ret(-7, -10, 14, 3, '#E2452B', 1.5);
    }),
  ],
});

// ---------- Baía com roda-gigante (Kasai) ----------
const baia = (): Cena => ({
  id: 'baia', mundo: 'toquio', rotulo: 'Roda-gigante à beira da baía de Tóquio', foco: 0.4,
  camadas: [
    folha(0.12, 0.5, (l) => {
      quarteirao(l, 170, 470, 322, [18, 78], ['#8C9ACB', '#9DABD8'], 30, [16, 30]);
      l.linha('M0 318 H200 M52 318 V262 M132 318 V262 M-10 300 Q30 298 52 264 Q92 322 132 264 Q160 300 200 312', '#E8ECF7', 3);
      onda(l, 320, 2, 40, '#6FA3D6');
    }),
    folha(0.34, 0.04, (l) => { l.folha('M-20 430 L-20 340 Q120 326 260 334 T560 330 L560 430 Z', '#5BAA77'); for (const x of [30, 66, 380, 430, 474]) arvore(l, x, 342, 0.8, '#3C9A5F', '#5DB97F'); }),
    folha(0.6, 0, (l) => {
      l.folha('M-20 430 L-20 358 Q200 344 360 356 T740 350 L740 430 Z', '#4C9A66');
      l.em(500, 356, () => { for (const [r, h] of [[44, '#9BD3EA'], [30, '#BFE6F4']] as const) { l.c.beginPath(); l.c.arc(0, 0, r, Math.PI, 0); l.c.fillStyle = l.luz.noite > 0.3 ? l.aceso(h) : l.cor(h); l.c.fill(); } l.linha('M-44 0 A44 44 0 0 1 44 0 M-22 0 Q-20 -36 0 -44 Q20 -36 22 0 M-40 -18 H40', '#FFFFFF', 2); });
      for (const x of [110, 150, 610]) palmeira(l, x, 362, 0.9);
    }),
    folha(0.88, 0, (l) => { l.folha('M-20 430 L-20 380 Q180 366 380 378 T790 374 L790 430 Z', '#F2DDB4'); for (const x of [210, 420, 640]) lampada(l, x, 380, 46); }),
    folha(1.1, 0, (l) => { onda(l, 394, 7, 58, '#4FA3D9'); onda(l, 406, 6, 50, '#2F82C4', 22); }),
  ],
  atores: [
    atorNuvem('n1', 0, 380, 180, 0.7),
    atorAviao(0, 236, 0.62, 24),
    {
      id: 'roda', camada: 1, x: 214, y: 214, r: 92, tras: true,
      des(l, e, q) {
        e.v.a = (e.v.a ?? 0) + q.dt * (0.12 + 1.5 * (1 - desde(e, q, 3)));
        l.clarao(214, 214, 150, FESTA[(e.n + 2) % 6], 0.9);
        rodaGigante(l, 214, 214, 92, e.v.a, '#FFFFFF', ['#2C6FC9', '#5DB9C9', '#F47FA0', '#FFC42E'], (i) => FESTA[(i + e.n + 2 + Math.floor(q.t * 2)) % 6]);
      },
      toque: (_e, q, m) => m.solta(m.naTela(1, 214), 214, q.luz.noite > 0.5 ? 'luz' : 'papel', 26, FESTA),
    },
    ...[0, 1, 2].map((i): Ator => ({
      id: `g${i}`, camada: 3, x: 0, y: 360, r: 16,
      pos: (_e, q) => pos0(((q.t * (9 + i * 3) + i * 240) % 780) - 20, 364),
      des: (l, e, q) => gente(l, ((q.t * (9 + i * 3) + i * 240) % 780) - 20, 388 - Math.abs(pulo(e, q)) * 24, FESTA[i + 1], q.t * 7 + i, 0.94),
    })),
    segredo('pinguim', 3, 520, 386, 26, 'dia', (l, e) => {
      l.em(0, 0, () => {
        l.folha('M-5 0 h-6 l3 -4 Z M5 0 h6 l-3 -4 Z', '#F28A3C');
        l.folha('M-12 -2 Q-15 -32 0 -34 Q15 -32 12 -2 Z', '#2B3566');
        l.folha('M-7 -3 Q-9 -22 0 -24 Q9 -22 7 -3 Z', '#FFFFFF');
        l.folha('M-11 -20 L-18 -8 L-10 -9 Z M11 -20 L18 -8 L10 -9 Z', '#2B3566');
        l.circ(-3.6, -26, 1.6, '#FFFFFF');
        l.circ(3.6, -26, 1.6, '#FFFFFF');
        l.poli([-2.4, -23, 2.4, -23, 0, -19], '#F28A3C');
      }, Math.sin(e.t * 4) * 0.1);
    }),
    segredo('atum', 4, 350, 388, 28, 'noite', (l, e) => {
      const k = (e.t * 0.35) % 1;
      const salto = Math.sin(k * Math.PI);
      l.em(-20 + k * 40, -salto * 26 + 6, () => {
        l.folha('M-24 0 Q-8 -13 14 -7 Q24 -3 26 0 Q22 5 14 7 Q-8 11 -24 0 Z', '#3E66B0');
        l.folha('M-20 2 Q-4 9 14 7 Q22 5 26 0 Q4 5 -20 2 Z', '#DCE8F7');
        l.folha('M-22 0 L-34 -11 L-29 0 L-34 10 Z M2 -9 L8 -17 L11 -7 Z', '#2B4A8A');
        l.circ(18, -2, 1.7, '#FFFFFF');
      }, (k - 0.5) * 1.3);
    }),
  ],
});

// ---------- Tóquio com a torre ----------
const TREM_L = 214;
const toquio = (): Cena => ({
  id: 'toquio', mundo: 'toquio', rotulo: 'Torre de Tóquio, prédios e trem', foco: 0.46,
  camadas: [
    folha(0.12, 0.55, (l) => quarteirao(l, -10, 470, 334, [40, 122], ['#94A2D6', '#A6B3E2'], 12)),
    folha(0.32, 0.1, (l) => {
      quarteirao(l, -10, 180, 346, [44, 96], ['#6C7FC4', '#8391D2', '#5C6FB5'], 5);
      quarteirao(l, 296, 560, 346, [40, 110], ['#6C7FC4', '#7C8BD0', '#5C6FB5'], 8);
      l.ret(170, 340, 140, 90, '#6C7FC4');
      l.em(238, 346, () => {
        l.clarao(0, -80, 110, '#FF9B6B', 0.9);
        l.folha('M-46 0 Q-14 -60 -9 -168 H9 Q14 -60 46 0 H28 Q10 -40 0 -44 Q-10 -40 -28 0 Z', '#E2452B', true);
        l.linha('M-36 -22 L22 -58 M36 -22 L-22 -58 M-19 -66 L12 -104 M19 -66 L-12 -104 M-12 -112 L8 -146 M12 -112 L-8 -146', '#FFE1D6', 2);
        l.ret(-21, -70, 42, 11, '#FFFFFF', 2);
        l.retAceso(-18, -67, 36, 4.6, '#FFD777', 1);
        l.ret(-11, -132, 22, 7, '#FFFFFF', 2);
        l.ret(-1.6, -196, 3.2, 30, '#E2452B');
      });
    }),
    folha(0.6, 0, (l) => {
      quarteirao(l, -10, 120, 366, [36, 74], ['#E8A15C', '#F0D9B8'], 17, [30, 44]);
      quarteirao(l, 440, 700, 366, [34, 82], ['#C95F78', '#F0D9B8', '#5DA7A0'], 19, [30, 46]);
      l.ret(-20, 334, 780, 9, '#A7B0C8');
      l.ret(-20, 331, 780, 3.4, '#D5DBEA');
      for (let x = 10; x < 760; x += 92) l.poli([x, 343, x + 16, 343, x + 13, 372, x + 3, 372], '#8E9AB3');
      l.ret(-20, 364, 780, 80, '#7A83A6');
    }),
    folha(0.88, 0, (l) => {
      l.ret(-20, 374, 800, 70, '#C9CDDF');
      for (const [x, s] of [[70, 0.9], [610, 1]]) arvore(l, x, 378, s, '#3C9A5F', '#5DB97F');
      for (const x of [170, 430]) lampada(l, x, 376, 50);
    }),
    folha(1.1, 0, (l) => { l.ret(-20, 396, 860, 60, '#5F6788'); for (let i = 0; i < 18; i++) l.ret(i * 50, 408, 26, 3.4, '#F3F4FA', 1.6); }),
  ],
  atores: [
    atorNuvem('n1', 0, 80, 160, 0.75), atorNuvem('n2', 0, 390, 196, 0.65),
    {
      id: 'torre', camada: 1, x: 238, y: 240, r: 60,
      des(l, e, q) { const k = desde(e, q, 4); if (k < 1) l.clarao(238, 250, 140, FESTA[e.n % 6], 1 + (1 - k)); if (e.n % 6 && l.luz.noite > 0.3) for (let i = 0; i < 9; i++) l.circ(238, 184 + i * 15, 2.4, FESTA[(e.n + i) % 6], true); },
      toque: (e, q, m) => m.solta(m.naTela(1, 238), 210, q.luz.noite > 0.5 ? 'luz' : 'papel', 22, [FESTA[e.n % 6], '#FFFFFF']),
    },
    {
      id: 'trem', camada: 2, x: 0, y: 320, r: 60,
      pos: (e) => pos0((e.v.x ?? 0) + TREM_L / 2, 320),
      des(l, e, q) {
        e.v.x = (e.v.x ?? 120) + q.dt * (46 + 260 * (1 - desde(e, q, 1.6)));
        if (e.v.x > 860) e.v.x = -TREM_L - 60;
        for (let i = 0; i < 4; i++) vagao(l, e.v.x + i * 54, 332, 52, '#F3F6FC', '#4FAE77', i === 3);
      },
    },
    ...[0, 1].map((i): Ator => ({
      id: `carro${i}`, camada: 4, x: 0, y: 392, r: 28,
      pos: (_e, q) => pos0(((q.t * (34 + i * 16) + i * 420) % 940) - 60, 392),
      des(l, e, q) {
        l.em(((q.t * (34 + i * 16) + i * 420) % 940) - 60, 404 + i * 3 - Math.abs(pulo(e, q)) * 12, () => {
          l.clarao(30, -8, 34, '#FFF1B8', 0.9);
          l.folha('M-28 0 V-9 Q-26 -13 -18 -13 L-11 -22 H10 L18 -13 Q28 -12 29 -7 V0 Z', i ? '#2FA79B' : '#FFC42E');
          l.retAceso(-9, -20, 8, 6, '#DCEBFA', 1);
          l.retAceso(1, -20, 9, 6, '#DCEBFA', 1);
          l.circ(-16, 0, 4.4, '#14173A');
          l.circ(17, 0, 4.4, '#14173A');
        });
      },
    })),
    segredo('maquina', 3, 330, 380, 24, undefined, (l) => {
      l.clarao(0, -24, 40, '#9FD8FF', 1);
      l.ret(-14, -44, 28, 44, '#E9EEF8', 3);
      l.retAceso(-11, -41, 22, 21, '#2C6FC9', 2);
      for (let i = 0; i < 8; i++) l.retAceso(-9 + (i % 4) * 5, -39 + Math.floor(i / 4) * 9.4, 3.4, 7, FESTA[i % 6], 1);
      l.ret(-11, -16, 22, 6, '#A7B0C2', 1);
      l.ret(-9, -7, 18, 4, '#3A3150', 1);
    }),
    segredo('batata', 3, 520, 384, 30, 'noite', (l, e) => {
      l.folha('M-30 -4 V-30 H8 V-22 H20 L28 -13 V-4 Z', '#F3E2C6');
      l.retAceso(10, -20, 9, 7, '#BFE0F7', 1);
      l.clarao(-12, -22, 34, '#FF9B4E', 1.1);
      lanterna(l, -30, -38, 0.6, '#E2452B', Math.sin(e.t * 2) * 0.1, 1.6);
      for (let i = 0; i < 3; i++) l.elipse(-20 + i * 11, -20, 5, 3, '#8E4A6B', 0.3);
      l.circ(-18, -3, 5, '#14173A');
      l.circ(16, -3, 5, '#14173A');
    }),
  ],
});

const FABRICA: Record<CenaId, () => Cena> = { partida, voo, osaka, estudio, praia, nara, luzes, fuji: cenaFuji, velocidade, porto, castelo, shibuya, mirante, baia, toquio };
const prontas = new Map<CenaId, Cena>();
export function cena(id: CenaId): Cena {
  let c = prontas.get(id);
  if (!c) prontas.set(id, (c = FABRICA[id]()));
  return c;
}
export const TODAS = Object.keys(FABRICA) as CenaId[];
