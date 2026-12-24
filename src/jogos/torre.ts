// Regras da torre de comida: o Musubi equilibra na cabeça os pratos que caem e foge da pimenta.
// Não depende da tela, então dá para simular partidas. Unidades: 1 = 1 px num celular de 360 de largura;
// "alt" é a altura acima da cabeça dele.
import { sorteio } from './sorteio';

export const LARGURA = 360;
export const CAMADA = 21; // altura de cada prato na pilha
export const CHAO = -78; // onde a comida perdida cai
export const PRATOS = 8;
const PEGA = 28;
const NA_MOSCA = 8;
const VEL_MAX = 1050;
const CORACOES = 3;
const MOLE = 0.003; // quanto a pilha sente os trancos
const LIMITE = 0.7;

export interface Coisa { id: number; tipo: number; que: 'prato' | 'pimenta' | 'cha'; x: number; alt: number; v: number; fase: number }
export interface Pilha { id: number; tipo: number; dx: number }
export type EventoTorre =
  | { tipo: 'pegou'; mosca: boolean; x: number; alt: number; pontos: number }
  | { tipo: 'pedido'; pontos: number; pilha: Pilha[]; vida: boolean }
  | { tipo: 'ardeu' | 'caiu'; pilha: Pilha[]; x: number }
  | { tipo: 'cha' }
  | { tipo: 'chao'; coisa: Coisa }
  | { tipo: 'fim' };

export class JogoTorre {
  x = LARGURA / 2;
  alvo = LARGURA / 2;
  v = 0;
  /** inclinação da pilha, em radianos */
  incl = 0;
  vIncl = 0;
  pilha: Pilha[] = [];
  coisas: Coisa[] = [];
  coracoes = CORACOES;
  pontos = 0;
  pedidos = 0;
  t = 0;
  /** segundos em que nada machuca, depois de um tropeço */
  folga = 0;
  acabou = false;
  /** altura de onde a comida cai */
  teto: number;
  private proximo = 0.7;
  private id = 1;
  private ultimoX = LARGURA / 2;
  private pimentas = 0;
  private rnd: () => number;

  constructor(semente: number, teto = 440) {
    this.rnd = sorteio(semente);
    this.teto = teto;
  }

  get tamanhoPedido() {
    return Math.min(7, 4 + this.pedidos);
  }
  /** x do prato i da pilha (0 = o de baixo) */
  xDoPrato(i: number) {
    let x = this.x;
    for (let k = 0; k <= i; k++) x += this.pilha[k].dx;
    return x + this.incl * CAMADA * (i + 1) * (1 + 0.1 * i);
  }
  get topo() {
    return this.pilha.length ? this.xDoPrato(this.pilha.length - 1) : this.x;
  }

  private soltar() {
    const nivel = Math.min(1.35, this.t / 60);
    this.proximo = 1.1 - 0.52 * nivel + this.rnd() * 0.2;
    // nunca longe demais do anterior: sempre dá tempo de chegar
    const alcance = 130 + 50 * nivel;
    let x = this.ultimoX + (this.rnd() * 2 - 1) * alcance;
    if (x < 34) x = 34 + (34 - x);
    if (x > LARGURA - 34) x = LARGURA - 34 - (x - (LARGURA - 34));
    const cha = this.coracoes < CORACOES && this.rnd() < 0.05;
    const pimenta = !cha && this.t > 5 && this.pimentas < 2 && this.rnd() < 0.2 + 0.22 * nivel;
    this.pimentas = pimenta ? this.pimentas + 1 : 0;
    if (!pimenta) this.ultimoX = x;
    // a pimenta mira perto de onde ele está
    if (pimenta && this.rnd() < 0.6) x = Math.max(30, Math.min(LARGURA - 30, this.x + (this.rnd() * 2 - 1) * 70));
    this.coisas.push({ id: this.id++, tipo: (this.rnd() * PRATOS) | 0, que: cha ? 'cha' : pimenta ? 'pimenta' : 'prato', x, alt: this.teto + 34, v: ((128 + 150 * nivel + this.rnd() * 26) * this.teto) / 440, fase: this.rnd() * 6.28 });
  }

  passo(dt: number): EventoTorre[] {
    const ev: EventoTorre[] = [];
    if (this.acabou) return ev;
    this.t += dt;
    this.folga = Math.max(0, this.folga - dt);
    // ele vai até o dedo
    const quer = Math.max(-VEL_MAX, Math.min(VEL_MAX, (this.alvo - this.x) * 15));
    const antes = this.v;
    this.v += (quer - this.v) * Math.min(1, dt * 20);
    this.x = Math.max(24, Math.min(LARGURA - 24, this.x + this.v * dt));
    const a = (this.v - antes) / dt;
    // a pilha balança como um capim: mais alta, mais mole
    const n = this.pilha.length;
    const torto = n ? this.pilha.reduce((s, p) => s + p.dx, 0) / n : 0;
    this.vIncl += (-(78 / (1 + 0.16 * n)) * (this.incl - torto * 0.011) - 5.2 * this.vIncl - MOLE * (1 + 0.1 * n) * a) * dt;
    this.incl += this.vIncl * dt;
    if (!n) this.incl *= 0.8;
    if (n > 2 && Math.abs(this.incl) > LIMITE - 0.03 * n) {
      ev.push({ tipo: 'caiu', pilha: this.pilha, x: this.x });
      this.perder(ev);
    }

    this.proximo -= dt;
    if (this.proximo <= 0) this.soltar();

    const topoAlt = this.pilha.length * CAMADA;
    const topoX = this.topo;
    for (const c of [...this.coisas]) {
      const era = c.alt;
      c.alt -= c.v * dt;
      if (c.que === 'pimenta') {
        const i = Math.floor(c.alt / CAMADA);
        const colunaX = i >= 0 && i < this.pilha.length ? this.xDoPrato(i) : this.x;
        const bate = c.alt < topoAlt + 10 && c.alt > -44 && Math.abs(c.x - colunaX) < 20;
        if (bate && !this.folga) {
          this.tirar(c);
          ev.push({ tipo: 'ardeu', pilha: this.pilha, x: c.x });
          this.perder(ev);
          break;
        }
      } else if (era >= topoAlt && c.alt < topoAlt && Math.abs(c.x - topoX) <= PEGA) {
        this.tirar(c);
        if (c.que === 'cha') {
          this.coracoes = Math.min(CORACOES, this.coracoes + 1);
          ev.push({ tipo: 'cha' });
          continue;
        }
        const dif = c.x - topoX;
        const mosca = Math.abs(dif) <= NA_MOSCA;
        const pts = mosca ? 15 : 10;
        this.pontos += pts;
        this.pilha = [...this.pilha, { id: c.id, tipo: c.tipo, dx: mosca ? dif * 0.25 : dif * 0.6 }];
        this.vIncl += dif * 0.02;
        ev.push({ tipo: 'pegou', mosca, x: c.x, alt: topoAlt, pontos: pts });
        if (this.pilha.length >= this.tamanhoPedido) {
          const bonus = this.pilha.length * 10;
          this.pontos += bonus;
          this.pedidos++;
          const vida = this.pedidos % 3 === 0 && this.coracoes < CORACOES;
          if (vida) this.coracoes++;
          ev.push({ tipo: 'pedido', pontos: bonus, pilha: this.pilha, vida });
          this.pilha = [];
          this.incl = this.vIncl = 0;
        }
        break;
      }
      if (c.alt < CHAO) {
        this.tirar(c);
        ev.push({ tipo: 'chao', coisa: c });
      }
    }
    return ev;
  }

  private tirar(c: Coisa) {
    this.coisas = this.coisas.filter((o) => o !== c);
  }
  private perder(ev: EventoTorre[]) {
    this.pilha = [];
    this.incl = this.vIncl = 0;
    this.folga = 1.4;
    this.coracoes--;
    if (this.coracoes <= 0) {
      this.acabou = true;
      ev.push({ tipo: 'fim' });
    }
  }
}
