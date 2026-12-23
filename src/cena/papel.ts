// Tesoura e papel: as formas recortadas que os cenários reaproveitam.
// Desenho original, sem logotipos nem personagens. Unidade = 1 px num celular de 390 de largura.
import { css, hex, mistura, pintar, type Luz, type RGB } from './tinta';

// iPhone com iOS 15 ou mais antigo não sabe arredondar cantos no canvas: lá fica reto, mas desenha.
if (typeof CanvasRenderingContext2D !== 'undefined' && !CanvasRenderingContext2D.prototype.roundRect) {
  CanvasRenderingContext2D.prototype.roundRect = function (x: number, y: number, w: number, h: number) {
    this.rect(x, y, w, h);
  };
}

export class Lapis {
  c: CanvasRenderingContext2D;
  luz: Luz;
  /** 0 = folha da frente, perto de 1 = lá longe */
  fundo: number;
  t: number;
  constructor(c: CanvasRenderingContext2D, luz: Luz, fundo = 0, t = 0) {
    this.c = c;
    this.luz = luz;
    this.fundo = fundo;
    this.t = t;
  }

  cor(h: string, a = 1) {
    return css(pintar(h, this.luz, this.fundo), a);
  }
  /** Cor de algo que acende: de dia é papel, à noite brilha com a cor cheia. */
  aceso(h: string, a = 1) {
    return css(mistura(pintar(h, this.luz, this.fundo), hex(h), this.luz.noite), a);
  }
  private borda() {
    this.c.strokeStyle = `rgba(255,255,255,${0.3 - 0.2 * this.luz.noite})`;
    this.c.lineWidth = 1;
    this.c.stroke();
  }
  /** Uma folha recortada (caminho SVG), com a beirada clara do papel. */
  folha(d: string, h: string, acesa = false) {
    const p = new Path2D(d);
    this.c.fillStyle = acesa ? this.aceso(h) : this.cor(h);
    this.c.fill(p);
    this.c.strokeStyle = `rgba(255,255,255,${0.3 - 0.2 * this.luz.noite})`;
    this.c.lineWidth = 1;
    this.c.stroke(p);
  }
  poli(pts: number[], h: string, borda = true) {
    const c = this.c;
    c.beginPath();
    c.moveTo(pts[0], pts[1]);
    for (let i = 2; i < pts.length; i += 2) c.lineTo(pts[i], pts[i + 1]);
    c.closePath();
    c.fillStyle = this.cor(h);
    c.fill();
    if (borda) this.borda();
  }
  ret(x: number, y: number, w: number, a: number, h: string, r = 0) {
    const c = this.c;
    c.beginPath();
    if (r) c.roundRect(x, y, w, a, r);
    else c.rect(x, y, w, a);
    c.fillStyle = this.cor(h);
    c.fill();
  }
  retAceso(x: number, y: number, w: number, a: number, h: string, r = 0) {
    const c = this.c;
    c.beginPath();
    c.roundRect(x, y, w, a, r);
    c.fillStyle = this.aceso(h);
    c.fill();
  }
  circ(x: number, y: number, r: number, h: string, aceso = false) {
    const c = this.c;
    c.beginPath();
    c.arc(x, y, r, 0, 7);
    c.fillStyle = aceso ? this.aceso(h) : this.cor(h);
    c.fill();
  }
  elipse(x: number, y: number, rx: number, ry: number, h: string, rot = 0) {
    const c = this.c;
    c.beginPath();
    c.ellipse(x, y, rx, ry, rot, 0, 7);
    c.fillStyle = this.cor(h);
    c.fill();
  }
  linha(d: string, h: string, larg = 2, a = 1) {
    const c = this.c;
    c.strokeStyle = this.cor(h, a);
    c.lineWidth = larg;
    c.lineCap = 'round';
    c.lineJoin = 'round';
    c.stroke(new Path2D(d));
  }
  /** Clarão: só aparece quando escurece (ou sempre, com forca maior que 1). */
  clarao(x: number, y: number, r: number, h: string, forca = 1) {
    const n = forca > 1 ? Math.min(1, forca - 1) : this.luz.noite * forca;
    if (n < 0.04) return;
    const c = this.c;
    const g = c.createRadialGradient(x, y, 0, x, y, r);
    const k: RGB = hex(h);
    g.addColorStop(0, css(k, 0.55 * n));
    g.addColorStop(1, css(k, 0));
    c.save();
    c.globalCompositeOperation = 'lighter';
    c.fillStyle = g;
    c.fillRect(x - r, y - r, 2 * r, 2 * r);
    c.restore();
  }
  /** Desenha com origem em (x, y), girado e escalado. */
  em(x: number, y: number, f: () => void, rot = 0, sx = 1, sy = sx) {
    this.c.save();
    this.c.translate(x, y);
    if (rot) this.c.rotate(rot);
    if (sx !== 1 || sy !== 1) this.c.scale(sx, sy);
    f();
    this.c.restore();
  }
}

/** Sorteio sempre igual para o mesmo número: janelas acesas não piscam a cada quadro. */
export const acaso = (n: number) => {
  const s = Math.sin(n * 127.1 + 11.7) * 43758.5453;
  return s - Math.floor(s);
};

export function nuvem(l: Lapis, x: number, y: number, s = 1, h = '#FFFFFF') {
  l.em(x, y, () => l.folha('M-46 12 C-50 2 -38 -6 -28 -4 C-24 -18 -4 -22 4 -10 C12 -18 28 -14 28 -3 C40 -6 50 3 46 12 Z', h), 0, s);
}

/** Morros: uma folha rasgada em onda, do lado esquerdo ao direito. */
export function morros(l: Lapis, y: number, alt: number, passo: number, h: string, fase = 0, larg = 800) {
  let d = `M-10 430 L-10 ${y}`;
  for (let x = 0, i = 0; x <= larg; x += passo, i++) {
    const topo = y - alt * (0.45 + 0.55 * acaso(i + fase * 31));
    d += ` Q${x + passo / 2} ${topo} ${x + passo} ${y - alt * 0.12 * acaso(i + 7 + fase)}`;
  }
  l.folha(`${d} L${larg + 60} 430 Z`, h);
}

export function pinheiro(l: Lapis, x: number, y: number, s = 1, h = '#1F6B4C') {
  l.em(x, y, () => {
    l.ret(-2.5, -10, 5, 12, '#8A5638');
    l.poli([0, -62, 13, -38, 6, -38, 18, -20, 8, -20, 22, -4, -22, -4, -8, -20, -18, -20, -6, -38, -13, -38], h);
  }, 0, s);
}

export function arvore(l: Lapis, x: number, y: number, s = 1, h = '#3C9A5F', h2 = '#56B574') {
  l.em(x, y, () => {
    l.folha('M-3 2 L-2 -22 L-10 -32 L-7 -34 L0 -26 L8 -36 L11 -33 L3 -22 L4 2 Z', '#7A4B33');
    l.folha('M-26 -34 C-34 -50 -18 -66 -4 -60 C6 -74 28 -62 24 -46 C34 -36 20 -22 6 -28 C-6 -20 -22 -22 -26 -34 Z', h);
    l.folha('M-14 -42 C-18 -54 -4 -60 4 -53 C12 -60 22 -50 16 -43 C8 -38 -8 -36 -14 -42 Z', h2);
  }, 0, s);
}

export function palmeira(l: Lapis, x: number, y: number, s = 1) {
  l.em(x, y, () => {
    l.folha('M-3 2 Q2 -30 -1 -62 L5 -62 Q8 -30 5 2 Z', '#A9683C');
    for (const [r, k] of [[-1.05, 1], [-0.45, 0.9], [0.2, 0.9], [0.85, 1], [2.6, 0.75], [3.6, 0.75]]) {
      l.em(2, -62, () => l.folha('M0 0 Q18 -16 36 -2 Q20 -5 0 4 Z', '#2F8F63'), r, k);
    }
  }, 0, s);
}

export interface Predio { w: number; h: number; cor: string; luz?: string; col?: number; andar?: number; topo?: 'reto' | 'caixa' | 'antena' | 'degrau' }

/** Prédio com janelas que acendem à noite. y = base. */
export function predio(l: Lapis, x: number, y: number, p: Predio) {
  const { w, h } = p;
  if (p.topo === 'degrau') l.poli([x, y, x, y - h + 16, x + w * 0.22, y - h + 16, x + w * 0.22, y - h, x + w * 0.78, y - h, x + w * 0.78, y - h + 16, x + w, y - h + 16, x + w, y], p.cor);
  else l.poli([x, y, x, y - h, x + w, y - h, x + w, y], p.cor);
  if (p.topo === 'caixa') l.ret(x + w * 0.3, y - h - 8, w * 0.34, 9, p.cor);
  if (p.topo === 'antena') l.linha(`M${x + w / 2} ${y - h} v-18`, p.cor, 2.4);
  const passoX = p.col ?? 10;
  const passoY = p.andar ?? 13;
  const n = Math.floor((w - 6) / passoX);
  const margem = (w - n * passoX + passoX * 0.4) / 2;
  for (let i = 0; i < n; i++) {
    for (let j = 0; (j + 1) * passoY < h - 12; j++) {
      const acesa = acaso(x * 3 + i * 17 + j * 53) > 0.42;
      const cx = x + margem + i * passoX;
      const cy = y - h + 10 + (p.topo === 'degrau' ? 14 : 0) + j * passoY;
      if (cy > y - 10) continue;
      if (acesa && l.luz.noite > 0.05) l.retAceso(cx, cy, passoX * 0.58, passoY * 0.48, p.luz ?? '#FFD777', 0.8);
      else {
        l.c.fillStyle = l.luz.noite > 0.5 ? 'rgba(10,14,44,.35)' : 'rgba(255,255,255,.42)';
        l.c.fillRect(cx, cy, passoX * 0.58, passoY * 0.48);
      }
    }
  }
}

export function fuji(l: Lapis, x: number, y: number, s = 1, h = '#3D6FB5') {
  l.em(x, y, () => {
    l.folha('M-210 0 C-120 -34 -62 -104 -26 -160 Q-14 -154 0 -160 Q13 -153 26 -160 C62 -104 120 -34 210 0 Z', h);
    l.folha('M-26 -160 Q-14 -154 0 -160 Q13 -153 26 -160 C40 -138 52 -121 66 -103 L50 -108 L42 -88 L28 -106 L16 -76 L2 -104 L-12 -82 L-24 -106 L-38 -90 L-46 -108 L-66 -103 C-52 -121 -40 -138 -26 -160 Z', '#FFFFFF');
    l.folha('M4 -160 Q14 -153 26 -160 C62 -104 120 -34 210 0 L120 0 C70 -50 30 -110 4 -160 Z', '#23407F');
    l.folha('M4 -160 Q13 -153 26 -160 C40 -138 52 -121 66 -103 L50 -108 L42 -88 L34 -98 C22 -120 12 -140 4 -160 Z', '#D9E6F6');
  }, 0, s);
}

/** Telhado japonês de pontas viradas. */
export function telhado(l: Lapis, x: number, y: number, w: number, a: number, h: string) {
  const m = w / 2;
  l.folha(`M${x - m - 9} ${y} Q${x - m + 6} ${y - 2} ${x - m * 0.5} ${y - a} L${x + m * 0.5} ${y - a} Q${x + m - 6} ${y - 2} ${x + m + 9} ${y} Q${x + m} ${y + 5} ${x} ${y + 4} Q${x - m} ${y + 5} ${x - m - 9} ${y} Z`, h);
}

export function pagoda(l: Lapis, x: number, y: number, s = 1, andares = 5, parede = '#E2452B', telha = '#2B4A74') {
  l.em(x, y, () => {
    let w = 62;
    let yy = 0;
    for (let i = 0; i < andares; i++) {
      l.ret(-w / 2 + 5, yy - 19, w - 10, 20, parede);
      l.retAceso(-w / 2 + 11, yy - 15, w - 22, 9, '#FFE3A3', 1);
      for (let k = 1; k < 4; k++) l.ret(-w / 2 + 11 + ((w - 22) * k) / 4 - 0.8, yy - 15, 1.6, 9, parede);
      telhado(l, 0, yy - 18, w + 8, 11, telha);
      yy -= 28;
      w -= 6;
    }
    l.linha(`M0 ${yy + 1} v-24`, '#C99A2B', 2.6);
    for (let k = 0; k < 4; k++) l.linha(`M-3.5 ${yy - 5 - k * 4} h7`, '#C99A2B', 1.6);
  }, 0, s);
}

/** Castelo japonês de muros claros e telhados verdes, sobre base de pedra. */
export function casteloJapones(l: Lapis, x: number, y: number, s = 1) {
  l.em(x, y, () => {
    l.poli([-78, 0, -60, -36, 60, -36, 78, 0], '#8E9AB3');
    for (let i = 0; i < 9; i++) l.linha(`M${-66 + i * 16} ${-6 - (i % 3) * 9} h9`, '#6F7C99', 1.6, 0.7);
    const niveis: [number, number][] = [[104, 26], [80, 24], [56, 22]];
    let yy = -36;
    for (const [w, a] of niveis) {
      l.ret(-w / 2, yy - a, w, a, '#FDFBF4');
      for (let k = 0; k < w / 14 - 1; k++) l.retAceso(-w / 2 + 8 + k * 14, yy - a + 9, 6, 8, l.luz.noite > 0.3 ? '#FFD777' : '#4A5B7E', 1);
      telhado(l, 0, yy - a + 2, w + 14, 14, '#2E8B74');
      yy -= a + 10;
    }
    l.poli([-18, yy + 2, 0, yy - 13, 18, yy + 2], '#2E8B74');
    l.folha(`M-20 ${yy - 4} q-3 -9 4 -11 l1 6 Z M20 ${yy - 4} q3 -9 -4 -11 l-1 6 Z`, '#FFC42E');
  }, 0, s);
}

/** Lanterna de papel pendurada; balanco em radianos, forca do brilho 0 a 2. */
export function lanterna(l: Lapis, x: number, y: number, s: number, h: string, balanco = 0, forca = 1) {
  l.em(x, y, () => {
    l.linha('M0 0 v7', '#3A3150', 1.4);
    if (forca > 0) l.clarao(0, 19, 34, h, forca);
    l.ret(-5, 6, 10, 3, '#3A3150');
    l.c.beginPath();
    l.c.ellipse(0, 19, 10.5, 11.5, 0, 0, 7);
    l.c.fillStyle = forca > 0 ? l.aceso(h) : l.cor(h);
    l.c.fill();
    l.linha('M-9.6 14.5 Q0 17 9.6 14.5 M-10.5 19.5 Q0 22 10.5 19.5 M-9.4 24 Q0 26.5 9.4 24', '#FFF1D6', 1, 0.55);
    l.ret(-5, 30, 10, 3, '#3A3150');
    l.linha('M0 33 v6', '#FFC42E', 1.6);
  }, balanco, s);
}

/** Vagão visto de lado. */
export function vagao(l: Lapis, x: number, y: number, w: number, h: string, faixa: string, frente = false) {
  if (frente) l.folha(`M${x} ${y - 22} h${w - 20} q16 1 20 22 h-${w} Z`, h);
  else l.poli([x, y, x, y - 22, x + w, y - 22, x + w, y], h);
  l.ret(x, y - 7, w - (frente ? 1 : 0), 3, faixa);
  for (let k = 0; k * 11 + 14 < w - (frente ? 14 : 0); k++) l.retAceso(x + 5 + k * 11, y - 18, 7.5, 7, l.luz.noite > 0.3 ? '#FFE3A3' : '#3E5B8F', 1.4);
}

/** Roda-gigante: raio r, com cabines sempre na vertical. brilho pinta as luzes à noite. */
export function rodaGigante(l: Lapis, x: number, y: number, r: number, ang: number, h: string, cabines: string[], cores: (i: number) => string, forca = 1) {
  l.linha(`M${x} ${y} L${x - r * 0.52} ${y + r * 1.22} M${x} ${y} L${x + r * 0.52} ${y + r * 1.22}`, '#E8ECF7', 5);
  l.em(x, y, () => {
    const c = l.c;
    for (const [raio, larg] of [[r, 3.4], [r * 0.86, 1.8], [r * 0.3, 2]]) {
      c.beginPath();
      c.arc(0, 0, raio, 0, 7);
      c.strokeStyle = l.cor(h);
      c.lineWidth = larg;
      c.stroke();
    }
    const n = 12;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2;
      l.linha(`M${Math.cos(a) * r * 0.1} ${Math.sin(a) * r * 0.1} L${Math.cos(a) * r} ${Math.sin(a) * r}`, h, 1.5);
      if (l.luz.noite > 0.05 && forca) {
        for (const k of [0.3, 0.5, 0.7, 0.86, 1]) {
          c.beginPath();
          c.arc(Math.cos(a) * r * k, Math.sin(a) * r * k, 1.9, 0, 7);
          c.fillStyle = css(hex(cores(i + Math.round(k * 7))), l.luz.noite);
          c.fill();
        }
      }
    }
    l.circ(0, 0, 6, '#FFFFFF');
  }, ang);
  for (let i = 0; i < 12; i++) {
    const a = ang + (i / 12) * Math.PI * 2;
    const cx = x + Math.cos(a) * r;
    const cy = y + Math.sin(a) * r;
    l.linha(`M${cx} ${cy} v4`, '#E8ECF7', 1.4);
    l.ret(cx - 6.5, cy + 3, 13, 11, cabines[i % cabines.length], 4);
    l.retAceso(cx - 4, cy + 5.5, 8, 4, l.luz.noite > 0.3 ? '#FFE3A3' : '#DCEBFA', 1.5);
  }
}

// ---------- Montanha-russa ----------
export interface Trilho { pts: [number, number][]; compr: number; acum: number[] }

/** Curva suave que passa pelos pontos (Catmull-Rom), já medida para o carrinho andar em velocidade certa. */
export function trilho(nos: [number, number][]): Trilho {
  const pts: [number, number][] = [];
  const g = (i: number) => nos[Math.max(0, Math.min(nos.length - 1, i))];
  for (let i = 0; i < nos.length - 1; i++) {
    const [p0, p1, p2, p3] = [g(i - 1), g(i), g(i + 1), g(i + 2)];
    for (let k = 0; k < 16; k++) {
      const u = k / 16;
      const f = (a: number, b: number, c: number, d: number) =>
        0.5 * (2 * b + (c - a) * u + (2 * a - 5 * b + 4 * c - d) * u * u + (3 * b - a - 3 * c + d) * u * u * u);
      pts.push([f(p0[0], p1[0], p2[0], p3[0]), f(p0[1], p1[1], p2[1], p3[1])]);
    }
  }
  pts.push(nos[nos.length - 1]);
  const acum = [0];
  for (let i = 1; i < pts.length; i++) acum.push(acum[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
  return { pts, acum, compr: acum[acum.length - 1] };
}

export function noTrilho(tr: Trilho, s: number): { x: number; y: number; ang: number } {
  const v = ((s % tr.compr) + tr.compr) % tr.compr;
  let i = 1;
  while (i < tr.acum.length - 1 && tr.acum[i] < v) i++;
  const k = (v - tr.acum[i - 1]) / (tr.acum[i] - tr.acum[i - 1] || 1);
  const [a, b] = [tr.pts[i - 1], tr.pts[i]];
  return { x: a[0] + (b[0] - a[0]) * k, y: a[1] + (b[1] - a[1]) * k, ang: Math.atan2(b[1] - a[1], b[0] - a[0]) };
}

export function desenharTrilho(l: Lapis, tr: Trilho, h: string, apoio: string, chao: number, madeira = false) {
  const d = tr.pts.map(([x, y], i) => `${i ? 'L' : 'M'}${x.toFixed(1)} ${y.toFixed(1)}`).join(' ');
  let ultimo = -99;
  for (const [x, y] of tr.pts) {
    if (x < ultimo + (madeira ? 13 : 30) || y > chao - 14) continue;
    ultimo = x;
    l.linha(`M${x} ${y + 3} V${chao}`, apoio, madeira ? 2 : 3);
    if (madeira) for (let yy = y + 14; yy < chao - 8; yy += 22) l.linha(`M${x} ${yy} l13 11 M${x + 13} ${yy} l-13 11`, apoio, 1.1, 0.8);
    else if (chao - y > 70) l.linha(`M${x} ${y + 24} L${x + 20} ${chao}`, apoio, 1.8);
  }
  l.linha(d, apoio, 7);
  l.linha(d, h, 4);
}

/** Trem da montanha-russa: a família inteira de braço para cima quando desce. */
export function carrinhos(l: Lapis, tr: Trilho, s: number, h: string, n = 4) {
  for (let i = 0; i < n; i++) {
    const p = noTrilho(tr, s - i * 17);
    const desce = p.ang > 0.25;
    l.em(p.x, p.y, () => {
      for (const dx of [-3.5, 3.5]) {
        l.circ(dx, -13.5, 3.2, '#FFD9B8');
        l.c.fillStyle = l.cor(i % 2 ? '#3B2A2A' : '#5A3A28');
        l.c.beginPath();
        l.c.arc(dx, -14.5, 3.3, Math.PI, 0);
        l.c.fill();
        if (desce) l.linha(`M${dx - 2} -11 l-3 -8 M${dx + 2} -11 l3 -8`, '#FFD9B8', 1.6);
      }
      l.folha(i === 0 ? 'M-8 -3 v-7 h11 q6 1 7 7 Z' : 'M-8 -3 v-7 h16 v7 Z', h);
      l.circ(-5, -2, 2, '#232A55');
      l.circ(5, -2, 2, '#232A55');
    }, p.ang);
  }
}

export function onda(l: Lapis, y: number, amp: number, passo: number, h: string, fase = 0, larg = 800) {
  let d = `M-40 430 L-40 ${y}`;
  for (let x = -40 + fase; x < larg + passo; x += passo) d += ` q${passo / 4} ${-amp} ${passo / 2} 0 t${passo / 2} 0`;
  l.folha(`${d} L${larg + 90} 430 Z`, h);
}

export function barco(l: Lapis, x: number, y: number, s: number, casco: string, vela: string, rot = 0) {
  l.em(x, y, () => {
    l.linha('M0 -2 v-34', '#7A4B33', 2);
    l.folha('M2 -36 Q24 -22 22 -6 L2 -6 Z', vela);
    l.folha('M-2 -30 Q-16 -18 -15 -6 L-2 -6 Z', '#FFFFFF');
    l.folha('M-24 -4 H26 Q22 9 12 9 H-12 Q-21 9 -24 -4 Z', casco);
  }, rot, s);
}
