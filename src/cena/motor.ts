// Motor do teatro de papel. Cada cenário é uma pilha de folhas recortadas; o motor cuida da
// profundidade, da luz da hora, do toque e da bateria (só desenha com o palco na tela).
import type { Mundo } from '../types';
import { acaso, Lapis } from './papel';
import { clamp, css, hex, luzDaHora, posicaoDoAstro, type Luz } from './tinta';

/** Altura útil do cenário; em telas mais altas sobra céu em cima. */
export const ALTURA = 420;
const HORIZONTE = 238;
const ARCO = 82;
/** Sem ninguém mexer por este tempo, o cenário para (bateria). Um toque acorda. */
const DORMIR_MS = 45000;

export interface Quadro {
  t: number;
  dt: number;
  hora: number;
  luz: Luz;
  /** largura visível e altura total, em unidades do cenário */
  vis: number;
  H: number;
  cam: number;
  L: number;
}
/** Memória de cada peça: quando foi tocada, quantas vezes, e o que ela quiser guardar. */
export interface Estado { tq: number; n: number; v: Record<string, number> }

export interface Ator {
  id: string;
  /** índice da folha em que ele fica */
  camada: number;
  x: number;
  y: number;
  r: number;
  des(l: Lapis, e: Estado, q: Quadro): void;
  pos?(e: Estado, q: Quadro): [number, number];
  toque?(e: Estado, q: Quadro, m: Motor): void;
  segredo?: string;
  quando?: 'dia' | 'noite';
  /** atrás da folha em vez de na frente dela */
  tras?: boolean;
}
export interface Camada {
  /** 0 = parada no fundo, 1 = anda junto com o dedo */
  z: number;
  /** quanto a cor some no horizonte */
  fundo: number;
  arte(l: Lapis): void;
}
export interface Cena {
  id: string;
  mundo: Mundo;
  rotulo: string;
  /** largura da folha da frente */
  L?: number;
  /** onde a câmera começa, de 0 a 1 */
  foco: number;
  camadas: Camada[];
  atores: Ator[];
}

export interface ClimaCena { nublado: number; chuva: boolean; neve: boolean }
const SEM_CLIMA: ClimaCena = { nublado: 0, chuva: false, neve: false };

type TipoGrao = 'papel' | 'luz' | 'fumaca';
interface Grao { x: number; y: number; vx: number; vy: number; g: number; vida: number; max: number; cor: string; tam: number; tipo: TipoGrao; rot: number }

/** Nitidez máxima do desenho. Cai sozinha num celular que não dá conta, e vale para todos os palcos. */
const NITIDEZ = [2, 1.5, 1];
let nivel = 0;

const novaTela = (w: number, h: number) => {
  const c = document.createElement('canvas');
  c.width = Math.max(1, Math.round(w));
  c.height = Math.max(1, Math.round(h));
  return c;
};

let fibra: HTMLCanvasElement | null = null;
/** Textura discreta de papel, sorteada uma vez. */
function texturaDePapel() {
  if (fibra) return fibra;
  fibra = novaTela(96, 96);
  const c = fibra.getContext('2d')!;
  for (let i = 0; i < 420; i++) {
    c.fillStyle = i % 2 ? 'rgba(255,255,255,.07)' : 'rgba(20,24,60,.05)';
    c.fillRect(acaso(i) * 96, acaso(i + 999) * 96, 1 + acaso(i + 5) * 3, 1);
  }
  return fibra;
}

const deslocamento = (z: number, cam: number) => cam * z;
const mola = (k: number) => {
  // sai do papel dobrado, passa um pouco do ponto e assenta
  const c1 = 1.35;
  return 1 + (c1 + 1) * (k - 1) ** 3 + c1 * (k - 1) ** 2;
};
const visivel = (a: Ator, luz: Luz) => !a.quando || (a.quando === 'noite' ? luz.noite > 0.6 : luz.noite < 0.5);

/** Desde o toque: 0 a 1 durante `dur` segundos, depois 1. */
export const desde = (e: Estado, q: Quadro, dur: number) => clamp((q.t - e.tq) / dur);
/** Um pulo que nasce no toque e amortece. */
export const pulo = (e: Estado, q: Quadro, dur = 0.7) => {
  const k = desde(e, q, dur);
  return k >= 1 ? 0 : Math.sin(k * Math.PI * 3) * (1 - k);
};

function desenharCeu(c: CanvasRenderingContext2D, luz: Luz, vis: number, H: number, t: number) {
  const g = c.createLinearGradient(0, 0, 0, H - 90);
  g.addColorStop(0, css(luz.topo));
  g.addColorStop(1, css(luz.base));
  c.fillStyle = g;
  c.fillRect(0, 0, vis, H);
  if (luz.noite > 0.25) {
    for (let i = 0; i < 64; i++) {
      const a = (luz.noite - 0.25) * (0.35 + 0.65 * Math.abs(Math.sin(t * (0.4 + acaso(i) * 0.9) + i)));
      c.fillStyle = `rgba(255,244,214,${a})`;
      c.beginPath();
      c.arc(acaso(i + 3) * vis, acaso(i + 71) * (H - 200), 0.7 + acaso(i + 9) * 1.1, 0, 7);
      c.fill();
    }
  }
}

export function lugarDoAstro(hora: number, vis: number, H: number) {
  const p = posicaoDoAstro(hora);
  return { x: p.x * vis, y: H - ALTURA + HORIZONTE - p.y * ARCO, lua: p.lua };
}

function desenharArco(c: CanvasRenderingContext2D, luz: Luz, vis: number, H: number, marcos: number[]) {
  c.save();
  c.strokeStyle = luz.noite > 0.4 ? 'rgba(255,255,255,.42)' : 'rgba(255,255,255,.8)';
  c.lineWidth = 2;
  c.lineCap = 'round';
  c.setLineDash([0.1, 7]);
  c.beginPath();
  for (let h = 5; h <= 24.01; h += 0.25) {
    const p = lugarDoAstro(h, vis, H);
    if (h === 5) c.moveTo(p.x, p.y);
    else c.lineTo(p.x, p.y);
  }
  c.stroke();
  c.setLineDash([]);
  // um ponto no caminho para cada compromisso com hora marcada
  for (const h of marcos) {
    const p = lugarDoAstro(h, vis, H);
    c.beginPath();
    c.arc(p.x, p.y, 4.2, 0, 7);
    c.fillStyle = '#FFFFFF';
    c.fill();
    c.beginPath();
    c.arc(p.x, p.y, 2.6, 0, 7);
    c.fillStyle = '#E2452B';
    c.fill();
  }
  c.restore();
}

function desenharAstro(c: CanvasRenderingContext2D, x: number, y: number, lua: boolean, t: number, baixo: number) {
  const r = 21;
  const brilho = c.createRadialGradient(x, y, r * 0.6, x, y, r * 3.4);
  brilho.addColorStop(0, lua ? 'rgba(214,226,255,.5)' : 'rgba(255,226,140,.75)');
  brilho.addColorStop(1, 'rgba(255,226,140,0)');
  c.fillStyle = brilho;
  c.fillRect(x - r * 3.4, y - r * 3.4, r * 6.8, r * 6.8);
  c.save();
  c.translate(x, y);
  if (!lua) {
    // coroa de raios recortada, que gira bem devagar
    c.rotate(t * 0.05);
    c.fillStyle = css([255, 190 - 70 * baixo, 60 - 10 * baixo], 0.9);
    c.beginPath();
    for (let i = 0; i < 32; i++) {
      const a = (i / 32) * Math.PI * 2;
      const rr = i % 2 ? r * 1.08 : r * 1.42;
      c.lineTo(Math.cos(a) * rr, Math.sin(a) * rr);
    }
    c.closePath();
    c.fill();
  }
  c.beginPath();
  c.arc(0, 0, r, 0, 7);
  c.fillStyle = lua ? '#F7F1DC' : css([255, 214 - 120 * baixo, 92 - 40 * baixo]);
  c.fill();
  c.strokeStyle = 'rgba(255,255,255,.6)';
  c.lineWidth = 1.2;
  c.stroke();
  if (lua) {
    c.fillStyle = 'rgba(150,152,180,.4)';
    for (const [a, b, s] of [[-7, -5, 4.5], [6, 5, 6], [7, -9, 2.6], [-5, 9, 3]]) {
      c.beginPath();
      c.arc(a, b, s, 0, 7);
      c.fill();
    }
  }
  c.restore();
}

export interface OpcoesMotor {
  reduzido?: boolean;
  /** desenha o caminho do sol (telas de dia) */
  arco?: boolean;
  aoTocar?(ator: Ator | null, n: number): void;
  aoSegredo?(id: string): void;
}

export class Motor {
  private c: CanvasRenderingContext2D;
  private cena: Cena | null = null;
  private proxima: Cena | null = null;
  private folhas: { arte: HTMLCanvasElement; sombra: HTMLCanvasElement; larg: number }[] = [];
  private estados = new Map<string, Estado>();
  private graos: Grao[] = [];
  private chaveLuz = '';
  private hora = 12;
  private horaAlvo = 12;
  private clima = SEM_CLIMA;
  private cam = 0;
  private velCam = 0;
  private tilt = 0;
  private tiltAlvo = 0;
  private abre = 9;
  private fecha = -1;
  private t = 0;
  private ultimo = 0;
  private raf = 0;
  private ligado = false;
  private mexeu = 0;
  private dpr = 1;
  private s = 1;
  private cw = 0;
  private ch = 0;
  private solto = true;
  private marcos: number[] = [];
  /** quadros lentos seguidos, para decidir se baixa a nitidez */
  private lentos = 0;
  private medidos = 0;
  /** peça que a câmera acompanha (o aviãozinho da contagem) */
  private seguir: (() => number) | null = null;

  private tela: HTMLCanvasElement;
  private op: OpcoesMotor;
  constructor(tela: HTMLCanvasElement, op: OpcoesMotor = {}) {
    this.tela = tela;
    this.op = op;
    this.c = tela.getContext('2d')!;
  }

  // ---------- medidas ----------
  get vis() { return this.cw / this.s; }
  get H() { return this.ch / this.s; }
  /** px da tela por unidade do cenário */
  get escala() { return this.s; }
  private get L() { return Math.max(this.cena?.L ?? 760, this.vis + 160); }
  private get camMax() { return this.L - this.vis; }

  tamanho(cw: number, ch: number, forcar = false) {
    if (!cw || !ch || (!forcar && cw === this.cw && ch === this.ch)) return;
    const k = this.cena && this.cw ? this.cam / (this.camMax || 1) : (this.cena?.foco ?? 0.5);
    this.cw = cw;
    this.ch = ch;
    this.dpr = Math.min(NITIDEZ[nivel], window.devicePixelRatio || 1);
    this.s = Math.min(cw / 390, ch / 400);
    this.tela.width = Math.round(cw * this.dpr);
    this.tela.height = Math.round(ch * this.dpr);
    this.cam = clamp(k) * this.camMax;
    this.montar();
    this.acordar();
  }

  private montar() {
    this.chaveLuz = '';
    this.folhas = (this.cena?.camadas ?? []).map((cd) => {
      const larg = this.vis + this.camMax * cd.z + 30;
      const k = this.s * this.dpr;
      return { arte: novaTela(larg * k, this.H * k), sombra: novaTela((larg * k) / 4, (this.H * k) / 4), larg };
    });
  }

  // ---------- o que muda de fora ----------
  trocar(cena: Cena) {
    if (this.cena?.id === cena.id && !this.proxima) return;
    if (!this.cena || this.op.reduzido) this.abrir(cena);
    else {
      this.proxima = cena;
      this.fecha = 0;
    }
    this.acordar();
  }
  private abrir(cena: Cena) {
    this.cena = cena;
    this.proxima = null;
    this.fecha = -1;
    this.estados.clear();
    this.graos = [];
    this.velCam = 0;
    if (this.cw) {
      this.cam = cena.foco * this.camMax;
      this.montar();
    }
    this.abre = this.op.reduzido ? 9 : 0;
  }
  setHora(h: number, ja = false) {
    this.horaAlvo = h;
    if (ja || this.op.reduzido) this.hora = h;
    this.acordar();
  }
  setClima(c: ClimaCena | null) {
    this.clima = c ?? SEM_CLIMA;
    this.chaveLuz = '';
    this.acordar();
  }
  setMarcos(m: number[]) {
    this.marcos = m;
    this.acordar();
  }
  setReduzido(r: boolean) {
    this.op.reduzido = r;
    this.acordar();
  }
  /** -1 a 1, conforme o celular inclina. */
  inclinar(v: number) {
    this.tiltAlvo = clamp(v, -1, 1);
    if (this.ligado && Math.abs(this.tiltAlvo - this.tilt) > 0.02) this.acordar();
  }
  ligar(sim: boolean) {
    this.ligado = sim;
    if (sim) this.acordar();
    else {
      cancelAnimationFrame(this.raf);
      this.raf = 0;
    }
  }
  destruir() {
    this.ligar(false);
    this.folhas = [];
  }
  /** Volta a desenhar (depois de um toque ou de uma mudança). */
  acordar() {
    this.mexeu = performance.now();
    if (this.ligado && !this.raf) {
      this.ultimo = performance.now();
      this.raf = requestAnimationFrame(this.passo);
    }
  }

  // ---------- dedo ----------
  arrastar(dxPx: number) {
    const dx = dxPx / this.s;
    const fora = (this.cam <= 0 && dx > 0) || (this.cam >= this.camMax && dx < 0);
    this.cam = clamp(this.cam - dx * (fora ? 0.2 : 1), -14, this.camMax + 14);
    this.solto = false;
    this.velCam = 0;
    this.acordar();
  }
  soltar(velPx: number) {
    this.solto = true;
    this.velCam = this.op.reduzido ? 0 : clamp(-velPx / this.s, -1400, 1400);
    this.acordar();
  }
  tocar(px: number, py: number) {
    if (!this.cena) return;
    const q = this.quadro(0);
    const x = px / this.s;
    const y = py / this.s - (this.H - ALTURA);
    let melhor: Ator | null = null;
    let nota = 1.0001;
    for (const a of this.cena.atores) {
      if (!visivel(a, q.luz)) continue;
      const [ax, ay] = a.pos?.(this.estado(a.id), q) ?? [a.x, a.y];
      const d = Math.hypot(x + deslocamento(this.cena.camadas[a.camada].z, q.cam) - ax, y - ay) / Math.max(a.r, 20);
      // na dúvida ganha a peça da frente, e segredo ganha de todas
      const n = d - (a.camada * 0.06 + (a.segredo ? 0.3 : 0));
      if (d <= 1 && n < nota) {
        nota = n;
        melhor = a;
      }
    }
    this.t = q.t;
    if (melhor) {
      const e = this.estado(melhor.id);
      e.tq = this.t;
      e.n++;
      melhor.toque?.(e, q, this);
      if (melhor.segredo) {
        this.solta(x, y, 'papel', 14, ['#FFC42E', '#FFFFFF', '#E2452B']);
        this.op.aoSegredo?.(melhor.segredo);
      }
    } else if (q.luz.noite > 0.6) this.solta(x, y, 'luz', 9, ['#FFE3A3', '#9FC4FF', '#FFB3CB']);
    else this.solta(x, y, 'papel', 8, ['#FFFFFF', '#FFC42E', '#F47FA0', '#5DB9C9']);
    this.op.aoTocar?.(melhor, melhor ? this.estado(melhor.id).n : 0);
    this.acordar();
  }

  /** Solta pedacinhos de papel, faíscas de luz ou fumaça. Coordenadas da tela (unidades do cenário). */
  solta(x: number, y: number, tipo: TipoGrao, n: number, cores: string[], forca = 1) {
    if (this.op.reduzido) return;
    for (let i = 0; i < n && this.graos.length < 260; i++) {
      const a = tipo === 'fumaca' ? -Math.PI / 2 + (Math.random() - 0.5) * 0.7 : Math.random() * Math.PI * 2;
      const v = (tipo === 'fumaca' ? 26 : 70 + Math.random() * 110) * forca;
      this.graos.push({
        x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - (tipo === 'papel' ? 60 : 0),
        g: tipo === 'papel' ? 190 : tipo === 'luz' ? 46 : -6, vida: 0, max: (tipo === 'fumaca' ? 1.7 : 1) * (0.7 + Math.random() * 0.6),
        cor: cores[(Math.random() * cores.length) | 0], tam: tipo === 'fumaca' ? 6 + Math.random() * 6 : 2 + Math.random() * 3, tipo, rot: Math.random() * 6,
      });
    }
  }
  /** Fogo de artifício: uma bola de luz que abre no céu. */
  fogos(x: number, y: number, cores: string[]) {
    if (this.op.reduzido) return;
    const cor = cores[(Math.random() * cores.length) | 0];
    for (let i = 0; i < 38 && this.graos.length < 260; i++) {
      const a = (i / 38) * Math.PI * 2;
      const v = (i % 2 ? 92 : 58) * (0.9 + Math.random() * 0.2);
      this.graos.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, g: 34, vida: 0, max: 1.25, cor: i % 2 ? cor : '#FFF4D6', tam: 2.4, tipo: 'luz', rot: 0 });
    }
  }
  /** Converte um ponto da folha em ponto da tela, para soltar efeitos no lugar certo. */
  naTela(camada: number, x: number) {
    return x - deslocamento(this.cena!.camadas[camada].z, this.camVista());
  }

  estado(id: string): Estado {
    let e = this.estados.get(id);
    if (!e) this.estados.set(id, (e = { tq: -99, n: 0, v: {} }));
    return e;
  }
  /** Onde o sol (ou a lua) está, em px da tela. */
  astroPx(hora = this.hora) {
    const p = lugarDoAstro(hora, this.vis, this.H);
    return { x: p.x * this.s, y: p.y * this.s };
  }

  /** A câmera vai atrás de um ponto da folha da frente até alguém devolver null. */
  acompanhar(f: (() => number) | null) {
    this.seguir = f;
    this.acordar();
  }
  agora() { return this.t; }

  // ---------- quadro a quadro ----------
  private camVista() {
    return clamp(this.cam + this.tilt * 46, -14, this.camMax + 14);
  }
  private quadro(dt: number): Quadro {
    return { t: this.t, dt, hora: this.hora, luz: luzDaHora(this.hora, this.cena?.mundo ?? 'osaka', this.clima.nublado), vis: this.vis, H: this.H, cam: this.camVista(), L: this.L };
  }

  private passo = (agora: number) => {
    this.raf = 0;
    if (!this.ligado || !this.cena || !this.cw) return;
    const corrido = agora - this.ultimo;
    const agitado = !!this.seguir || !this.solto || this.abre < 1.4 || this.fecha >= 0 || this.graos.length > 0 || Math.abs(this.velCam) > 4 || Math.abs(this.hora - this.horaAlvo) > 0.01;
    // 30 quadros por segundo em repouso, 60 quando algo está acontecendo
    if (!agitado && corrido < 30) {
      this.raf = requestAnimationFrame(this.passo);
      return;
    }
    const dt = Math.min(0.05, corrido / 1000);
    this.ultimo = agora;
    this.medir(corrido);
    if (!this.op.reduzido) this.t += dt;
    this.abre += dt;
    if (this.fecha >= 0) {
      this.fecha += dt;
      if (this.fecha > 0.2 && this.proxima) this.abrir(this.proxima);
    }
    const difHora = this.horaAlvo - this.hora;
    this.hora = Math.abs(difHora) < 0.01 ? this.horaAlvo : this.hora + difHora * Math.min(1, dt * 7);
    if (this.seguir) {
      const alvo = clamp(this.seguir() - this.vis * 0.42, 0, this.camMax);
      this.cam += (alvo - this.cam) * Math.min(1, dt * 5);
      this.mexeu = agora;
    } else if (this.solto) {
      this.cam += this.velCam * dt;
      this.velCam *= Math.exp(-dt * 4.2);
      if (this.cam < 0) this.cam += (0 - this.cam) * Math.min(1, dt * 12);
      if (this.cam > this.camMax) this.cam += (this.camMax - this.cam) * Math.min(1, dt * 12);
    }
    this.tilt += (this.tiltAlvo - this.tilt) * Math.min(1, dt * 6);
    this.desenhar(dt);
    if (this.op.reduzido) return;
    if (agora - this.mexeu < DORMIR_MS || agitado) this.raf = requestAnimationFrame(this.passo);
  };

  /** Conta quadros lentos (acima de 45 ms). Se forem a maioria, desenha com menos pontos. */
  private medir(corrido: number) {
    // aba que voltou do fundo não conta
    if (corrido > 400 || nivel >= NITIDEZ.length - 1 || this.abre < 1) return;
    this.medidos++;
    if (corrido > 45) this.lentos++;
    if (this.medidos < 40) return;
    const pesado = this.lentos > 24;
    this.medidos = 0;
    this.lentos = 0;
    if (!pesado) return;
    nivel++;
    if (this.dpr > NITIDEZ[nivel]) this.tamanho(this.cw, this.ch, true);
  }

  private atualizarFolhas(luz: Luz) {
    const chave = `${Math.round(this.hora * 8)}|${this.clima.nublado}`;
    if (chave === this.chaveLuz) return;
    const primeira = this.chaveLuz === '';
    this.chaveLuz = chave;
    const k = this.s * this.dpr;
    this.cena!.camadas.forEach((cd, i) => {
      const f = this.folhas[i];
      const c = f.arte.getContext('2d')!;
      c.setTransform(1, 0, 0, 1, 0, 0);
      c.clearRect(0, 0, f.arte.width, f.arte.height);
      c.setTransform(k, 0, 0, k, 0, (this.H - ALTURA) * k);
      cd.arte(new Lapis(c, luz, cd.fundo));
      c.setTransform(1, 0, 0, 1, 0, 0);
      c.globalCompositeOperation = 'source-atop';
      c.fillStyle = c.createPattern(texturaDePapel(), 'repeat')!;
      c.fillRect(0, 0, f.arte.width, f.arte.height);
      c.globalCompositeOperation = 'source-over';
      if (!primeira) return;
      // A sombra não depende da hora: fica pronta uma vez, pequena, porque é toda borrada.
      const sc = f.sombra.getContext('2d')!;
      sc.clearRect(0, 0, f.sombra.width, f.sombra.height);
      sc.shadowColor = 'rgba(14,18,52,.55)';
      sc.shadowBlur = 5 * this.dpr * this.s;
      sc.shadowOffsetX = f.sombra.width + 50;
      sc.drawImage(f.arte, -f.sombra.width - 50, 0, f.sombra.width, f.sombra.height);
      sc.shadowColor = 'transparent';
      sc.shadowOffsetX = 0;
      sc.shadowBlur = 0;
    });
  }

  private desenhar(dt: number) {
    const cena = this.cena!;
    const q = this.quadro(dt);
    const { c } = this;
    const k = this.s * this.dpr;
    this.atualizarFolhas(q.luz);
    c.setTransform(k, 0, 0, k, 0, 0);
    desenharCeu(c, q.luz, q.vis, q.H, q.t);
    if (this.op.arco) desenharArco(c, q.luz, q.vis, q.H, this.marcos);
    const a = lugarDoAstro(q.hora, q.vis, q.H);
    const baixo = a.lua ? 0 : clamp(1 - Math.min(q.hora - 5.6, 17 - q.hora) / 1.7);
    desenharAstro(c, a.x, a.y, a.lua, q.t, baixo);
    const y0 = q.H - ALTURA;

    cena.camadas.forEach((cd, i) => {
      const f = this.folhas[i];
      const dx = -deslocamento(cd.z, q.cam);
      let pe = mola(clamp((this.abre - i * 0.07) / 0.55));
      if (this.fecha >= 0) pe = 1 - clamp((this.fecha - (cena.camadas.length - 1 - i) * 0.02) / 0.14);
      if (pe <= 0.01) return;
      c.save();
      // a folha fica em pé a partir da base, como num livro pop-up
      c.translate(0, q.H);
      c.scale(1, pe);
      c.translate(0, -q.H);
      const lapis = new Lapis(c, q.luz, cd.fundo, q.t);
      const pecas = (tras: boolean) => {
        c.save();
        c.translate(dx, y0);
        for (const at of cena.atores) if (at.camada === i && !!at.tras === tras && visivel(at, q.luz)) at.des(lapis, this.estado(at.id), q);
        c.restore();
      };
      c.globalAlpha = 0.75 * (1 - cd.fundo * 0.5);
      c.drawImage(f.sombra, dx, -7, f.larg, q.H);
      c.globalAlpha = 1;
      pecas(true);
      c.drawImage(f.arte, dx, 0, f.larg, q.H);
      pecas(false);
      c.restore();
    });
    this.desenharTempo(q);
    this.desenharGraos(dt);
  }

  private desenharTempo(q: Quadro) {
    const { c, clima } = this;
    if (!clima.chuva && !clima.neve) return;
    for (let i = 0; i < 70; i++) {
      const v = clima.neve ? 26 + acaso(i) * 26 : 380 + acaso(i) * 160;
      const y = (acaso(i + 40) * q.H + q.t * v) % (q.H + 20) - 10;
      const x = (((acaso(i + 90) * (q.vis + 60) + (clima.neve ? Math.sin(q.t * 0.8 + i) * 14 : -q.t * 60) - q.cam * 0.5) % (q.vis + 60)) + q.vis + 60) % (q.vis + 60) - 30;
      if (clima.neve) {
        c.fillStyle = 'rgba(255,255,255,.9)';
        c.beginPath();
        c.arc(x, y, 1.2 + acaso(i + 2) * 1.9, 0, 7);
        c.fill();
      } else {
        c.strokeStyle = 'rgba(214,232,255,.55)';
        c.lineWidth = 1.3;
        c.beginPath();
        c.moveTo(x, y);
        c.lineTo(x - 2.4, y + 13);
        c.stroke();
      }
    }
  }

  private desenharGraos(dt: number) {
    const { c } = this;
    const y0 = this.H - ALTURA;
    this.graos = this.graos.filter((g) => (g.vida += dt) < g.max);
    for (const g of this.graos) {
      g.vy += g.g * dt;
      g.x += g.vx * dt;
      g.y += g.vy * dt;
      const k = g.vida / g.max;
      if (g.tipo === 'fumaca') {
        c.fillStyle = css(hex(g.cor), 0.5 * (1 - k));
        c.beginPath();
        c.arc(g.x, g.y + y0, g.tam * (1 + k * 1.6), 0, 7);
        c.fill();
      } else if (g.tipo === 'luz') {
        g.vx *= 1 - dt * 1.6;
        c.fillStyle = css(hex(g.cor), 1 - k * k);
        c.beginPath();
        c.arc(g.x, g.y + y0, g.tam * (1 - k * 0.6), 0, 7);
        c.fill();
      } else {
        g.vx *= 1 - dt * 1.4;
        c.save();
        c.translate(g.x, g.y + y0);
        c.rotate(g.rot + g.vida * 5);
        c.scale(1, Math.cos(g.vida * 9 + g.rot));
        c.fillStyle = css(hex(g.cor), 1 - k * k * k);
        c.fillRect(-g.tam, -g.tam * 0.7, g.tam * 2, g.tam * 1.4);
        c.restore();
      }
    }
  }
}

/** Uma foto parada do cenário, para o mapa e o álbum. zoom maior que 1 aproxima do chão. */
export function fotografar(tela: HTMLCanvasElement, cena: Cena, hora: number, w: number, h: number, zoom = 1) {
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  tela.width = Math.round(w * dpr);
  tela.height = Math.round(h * dpr);
  const c = tela.getContext('2d')!;
  const s = (h / 300) * zoom;
  const vis = w / s;
  const H = h / s;
  const luz = luzDaHora(hora, cena.mundo);
  const L = Math.max(cena.L ?? 760, vis + 160);
  const cam = cena.foco * (L - 390) + (390 - vis) / 2;
  const q: Quadro = { t: 3, dt: 0, hora, luz, vis, H, cam, L };
  const k = s * dpr;
  // o chão da frente fica fora do quadro: aproxima do que interessa
  const y0 = H - ALTURA + 34;
  c.setTransform(k, 0, 0, k, 0, 0);
  desenharCeu(c, luz, vis, H, 3);
  cena.camadas.forEach((cd, i) => {
    const tmp = novaTela(tela.width, tela.height);
    const tc = tmp.getContext('2d')!;
    tc.setTransform(k, 0, 0, k, -deslocamento(cd.z, cam) * k, y0 * k);
    const l = new Lapis(tc, luz, cd.fundo, 3);
    const novo = (): Estado => ({ tq: -99, n: 0, v: {} });
    const pecas = (tras: boolean) => {
      for (const a of cena.atores) {
        if (a.camada !== i || a.segredo || !!a.tras !== tras || !visivel(a, luz)) continue;
        a.des(l, novo(), q);
      }
    };
    pecas(true);
    cd.arte(l);
    pecas(false);
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.shadowColor = 'rgba(14,18,52,.4)';
    c.shadowBlur = 5 * dpr;
    c.shadowOffsetY = -2 * dpr;
    c.drawImage(tmp, 0, 0);
    c.shadowColor = 'transparent';
    c.setTransform(k, 0, 0, k, 0, 0);
  });
}

/** Retrato de uma peça só (os segredos, no álbum), centralizada. */
export function fotografarPeca(tela: HTMLCanvasElement, cena: Cena, idAtor: string, lado: number) {
  const a = cena.atores.find((x) => x.id === idAtor);
  if (!a) return;
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  tela.width = tela.height = Math.round(lado * dpr);
  const c = tela.getContext('2d')!;
  const luz = luzDaHora(11, cena.mundo);
  const q: Quadro = { t: 1.2, dt: 0, hora: a.quando === 'noite' ? 20 : 11, luz, vis: 390, H: ALTURA, cam: 0, L: 760 };
  const e: Estado = { tq: -99, n: 0, v: {} };
  const [x, y] = a.pos?.(e, q) ?? [a.x, a.y];
  const k = (lado * dpr) / (a.r * 2.5);
  c.setTransform(k, 0, 0, k, (lado * dpr) / 2 - x * k, (lado * dpr) / 2 - y * k);
  a.des(new Lapis(c, luz, 0, q.t), e, q);
}
