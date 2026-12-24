// Os instrumentos do app, todos feitos por código na hora: nenhum arquivo de áudio, então tocam sem internet.
// Corda de koto, sininho de vento, taiko, taco de madeira, campainha, louça, trilho e a voz do Musubi.
// O alto-falante do celular quase não toca graves: tudo aqui tem corpo acima de 400 Hz.

/** Escala miyako-bushi (a do koto) em ré: qualquer sequência de notas soa japonesa. */
const ESCALA = [293.66, 311.13, 392, 440, 466.16, 587.33, 622.25, 783.99, 880, 932.33, 1174.66];

type Curva = [tempo: number, valor: number][];

export interface Trilho {
  /** velocidade em pontos por segundo; no ar sobra só o vento */
  andar(v: number, noAr: boolean): void;
  parar(): void;
}

export class Banda {
  private ctx: BaseAudioContext;
  private seco: GainNode;
  private sala: GainNode;
  private ruido: AudioBuffer;
  private cordas = new Map<number, AudioBuffer>();
  private s = 7;

  constructor(ctx: BaseAudioContext) {
    this.ctx = ctx;
    // segura os picos quando vários sons caem juntos
    const limite = ctx.createDynamicsCompressor();
    limite.threshold.value = -12;
    limite.knee.value = 6;
    limite.ratio.value = 14;
    limite.attack.value = 0.002;
    limite.release.value = 0.14;
    limite.connect(ctx.destination);
    this.seco = ctx.createGain();
    this.seco.gain.value = 0.85;
    this.seco.connect(limite);
    // eco curto, como numa sala de tatame
    const n = Math.round(ctx.sampleRate * 0.55);
    const eco = ctx.createBuffer(1, n, ctx.sampleRate);
    const e = eco.getChannelData(0);
    for (let i = 0; i < n; i++) e[i] = (this.acaso() * 2 - 1) * Math.exp((-6.9 * i) / n);
    const conv = ctx.createConvolver();
    conv.buffer = eco;
    const molhado = ctx.createGain();
    molhado.gain.value = 0.2;
    this.sala = ctx.createGain();
    this.sala.connect(this.seco);
    this.sala.connect(conv).connect(molhado).connect(this.seco);

    this.ruido = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
    const r = this.ruido.getChannelData(0);
    for (let i = 0; i < r.length; i++) r[i] = this.acaso() * 2 - 1;
  }

  private acaso() {
    this.s = (this.s * 1103515245 + 12345) & 0x7fffffff;
    return this.s / 0x7fffffff;
  }
  private get ja() {
    return this.ctx.currentTime + 0.004;
  }

  // ---------- peças ----------
  private tom(tipo: OscillatorType, f: number, vol: number, t: number, ataque: number, some: number, para: AudioNode = this.seco) {
    const o = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    o.type = tipo;
    o.frequency.setValueAtTime(f, t);
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(vol, t + ataque);
    g.gain.exponentialRampToValueAtTime(vol * 0.001, t + ataque + some);
    o.connect(g).connect(para);
    o.start(t);
    o.stop(t + ataque + some + 0.02);
    return o;
  }
  private sopro(vol: number, t: number, ataque: number, some: number, filtro: BiquadFilterType, f0: number, f1: number, q: number, para: AudioNode = this.seco) {
    const b = this.ctx.createBufferSource();
    const f = this.ctx.createBiquadFilter();
    const g = this.ctx.createGain();
    b.buffer = this.ruido;
    b.loop = true;
    f.type = filtro;
    f.Q.value = q;
    f.frequency.setValueAtTime(f0, t);
    f.frequency.exponentialRampToValueAtTime(f1, t + ataque + some);
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(vol, t + ataque);
    g.gain.exponentialRampToValueAtTime(vol * 0.001, t + ataque + some);
    b.connect(f).connect(g).connect(para);
    b.start(t, this.acaso() * 1.8);
    b.stop(t + ataque + some + 0.02);
  }

  /** Corda beliscada (Karplus-Strong): um estalo que fica dando voltas e perde brilho a cada volta. */
  private corda(f: number, vol: number, t: number) {
    const s = this.ctx.createBufferSource();
    const g = this.ctx.createGain();
    s.buffer = this.feitio(f);
    g.gain.value = vol * 1.45;
    s.connect(g).connect(this.sala);
    s.start(t);
  }
  /** Deixa pronta mais uma corda; falso quando já estão todas. Evita engasgo na primeira nota da partida. */
  aquecer(): boolean {
    const falta = ESCALA.find((f) => !this.cordas.has(f));
    if (falta) this.feitio(falta);
    return !!falta;
  }
  private feitio(f: number): AudioBuffer {
    let b = this.cordas.get(f);
    if (!b) {
      const sr = this.ctx.sampleRate;
      const volta = sr / f;
      const brilho = 0.32;
      const N = Math.floor(volta - brilho);
      const fr = volta - brilho - N;
      const n = Math.round(sr * 1.5);
      const dura = Math.min(1.7, 520 / f + 0.55);
      const perde = 10 ** ((-3 * volta) / (sr * dura));
      const c0 = perde * (1 - brilho) * (1 - fr);
      const c1 = perde * ((1 - brilho) * fr + brilho * (1 - fr));
      const c2 = perde * brilho * fr;
      // o estalo: ruído macio, com a corda puxada perto da ponta
      const estalo = new Float32Array(N);
      let m = 0;
      for (let i = 0; i < N; i++) estalo[i] = m = m * 0.3 + (this.acaso() * 2 - 1) * 0.7;
      const ponta = Math.max(1, Math.round(N / 7));
      b = this.ctx.createBuffer(1, n, sr);
      const y = b.getChannelData(0);
      let pico = 0;
      for (let i = 0; i < n; i++) {
        let v = i < N ? estalo[i] - (i >= ponta ? estalo[i - ponta] : 0) * 0.8 : 0;
        if (i >= N) v += c0 * y[i - N];
        if (i >= N + 1) v += c1 * y[i - N - 1];
        if (i >= N + 2) v += c2 * y[i - N - 2];
        y[i] = v;
        pico = Math.max(pico, Math.abs(v));
      }
      const fim = Math.round(sr * 0.08);
      for (let i = 0; i < n; i++) y[i] *= (1 / pico) * Math.min(1, (n - i) / fim);
      this.cordas.set(f, b);
    }
    return b;
  }
  private sino(f: number, vol: number, t: number, some = 1) {
    this.tom('sine', f, vol, t, 0.002, 1.1 * some, this.sala);
    this.tom('sine', f * 2.756, vol * 0.32, t, 0.001, 0.5 * some, this.sala);
    this.tom('sine', Math.min(9000, f * 5.404), vol * 0.1, t, 0.001, 0.2 * some, this.sala);
  }
  private tambor(vol: number, t: number, agudo = 1) {
    const pele = this.tom('triangle', 330 * agudo, vol, t, 0.002, 0.3, this.sala);
    pele.frequency.exponentialRampToValueAtTime(130 * agudo, t + 0.12);
    const aro = this.tom('triangle', 640 * agudo, vol * 0.7, t, 0.001, 0.13, this.sala);
    aro.frequency.exponentialRampToValueAtTime(330 * agudo, t + 0.08);
    this.sopro(vol * 0.9, t, 0.001, 0.06, 'bandpass', 1700, 800, 0.8);
  }
  private taco(vol: number, t: number, f = 1250) {
    this.tom('sine', f, vol, t, 0.0008, 0.07, this.sala);
    this.tom('sine', f * 1.53, vol * 0.5, t, 0.0008, 0.045, this.sala);
    this.sopro(vol * 0.35, t, 0.0005, 0.012, 'highpass', 2500, 2500, 0.7);
  }

  /** A voz do Musubi: garganta (dente de serra) mais sopro, passando por uma boca que abre e fecha. */
  private voz(t: number, dura: number, vol: number, altura: Curva, boca1: Curva, boca2: Curva, rouco = 0.3) {
    const { ctx } = this;
    const curva = (p: AudioParam, c: Curva) => c.forEach(([q, v], i) => (i ? p.exponentialRampToValueAtTime(v, t + q) : p.setValueAtTime(v, t + q)));
    const saida = ctx.createGain();
    saida.gain.setValueAtTime(0, t);
    saida.gain.linearRampToValueAtTime(vol, t + 0.012);
    saida.gain.setValueAtTime(vol, t + dura * 0.5);
    saida.gain.exponentialRampToValueAtTime(vol * 0.001, t + dura);
    saida.connect(this.sala);
    const garganta = ctx.createOscillator();
    garganta.type = 'sawtooth';
    curva(garganta.frequency, altura);
    const sopro = ctx.createBufferSource();
    sopro.buffer = this.ruido;
    sopro.loop = true;
    const forca = ctx.createGain();
    forca.gain.value = rouco;
    sopro.connect(forca);
    // o tremido da garganta, que separa um latido de um assobio
    const rosna = ctx.createOscillator();
    const fundo = ctx.createGain();
    const treme = ctx.createGain();
    rosna.type = 'triangle';
    rosna.frequency.value = 88;
    fundo.gain.value = rouco * 0.7;
    treme.gain.value = 1 - rouco * 0.35;
    rosna.connect(fundo).connect(treme.gain);
    garganta.connect(treme);
    for (const [c, q, v] of [[boca1, 1.7, 1], [boca2, 3, 0.8], [[[0, 4300]] as Curva, 5, 0.22]] as const) {
      const f = ctx.createBiquadFilter();
      const g = ctx.createGain();
      f.type = 'bandpass';
      f.Q.value = q;
      curva(f.frequency, c as Curva);
      g.gain.value = v;
      treme.connect(f);
      forca.connect(f);
      f.connect(g).connect(saida);
    }
    garganta.start(t);
    sopro.start(t, this.acaso());
    garganta.stop(t + dura + 0.02);
    rosna.start(t);
    rosna.stop(t + dura + 0.02);
    sopro.stop(t + dura + 0.02);
  }
  private au(t: number, tom = 1, vol = 0.36) {
    const p = (c: Curva): Curva => c.map(([q, v]) => [q, v * tom]);
    this.voz(t, 0.17, vol, p([[0, 440], [0.04, 770], [0.08, 720], [0.17, 400]]), p([[0, 500], [0.045, 1250], [0.09, 1150], [0.17, 540]]), p([[0, 1050], [0.05, 2150], [0.1, 1950], [0.17, 1300]]), 0.6);
  }

  // ---------- sons do app ----------
  koto(n: number, vol = 0.5) {
    this.corda(ESCALA[Math.max(0, Math.min(ESCALA.length - 1, n))], vol, this.ja);
  }
  /** feito! dois sininhos de vento */
  moeda() {
    const t = this.ja;
    this.sino(1568, 0.16, t, 0.5);
    this.sino(2349, 0.15, t + 0.08, 0.8);
  }
  segredo() {
    const t = this.ja;
    [5, 6, 8, 10].forEach((n, i) => this.corda(ESCALA[n], 0.42, t + i * 0.075));
    this.sino(2349, 0.12, t + 0.32);
  }
  carimbo() {
    const t = this.ja;
    this.tambor(0.6, t, 1.2);
    this.taco(0.2, t, 900);
    this.sino(1760, 0.08, t + 0.12, 0.7);
  }
  voo() {
    this.sopro(0.75, this.ja, 0.16, 0.5, 'bandpass', 500, 2200, 1.1);
  }
  latido() {
    const t = this.ja;
    const tom = 0.96 + this.acaso() * 0.12;
    this.au(t, tom);
    this.au(t + 0.23, tom * 1.07);
  }
  ganido() {
    const t = this.ja;
    [0, 0.2].forEach((d, i) => {
      const k = 1 - i * 0.1;
      this.voz(t + d, 0.17, 0.23, [[0, 900 * k], [0.04, 1650 * k], [0.17, 780 * k]], [[0, 900], [0.05, 1700], [0.17, 800]], [[0, 1900], [0.06, 3100], [0.17, 2300]], 0.15);
    });
  }

  // ---------- jogos ----------
  largada(jogo: 'montanha' | 'torre' | 'placas') {
    const t = this.ja;
    if (jogo === 'montanha') {
      this.tambor(0.55, t);
      this.tambor(0.7, t + 0.16, 1.12);
      [0, 2, 3, 5, 7, 8].forEach((n, i) => this.corda(ESCALA[n], 0.36, t + 0.2 + i * 0.045));
    } else if (jogo === 'torre') {
      // as claves que abrem o teatro kabuki
      [0, 0.2, 0.36, 0.48, 0.57].forEach((d, i) => this.taco(0.5 + i * 0.05, t + d, 1500));
      this.tambor(0.6, t + 0.7);
    } else {
      // o apito do chefe da estação
      const g = this.ctx.createGain();
      const treme = this.ctx.createOscillator();
      const fundo = this.ctx.createGain();
      g.gain.value = 0.62;
      treme.frequency.value = 36;
      fundo.gain.value = 0.38;
      treme.connect(fundo).connect(g.gain);
      g.connect(this.sala);
      treme.start(t);
      treme.stop(t + 0.6);
      for (const f of [2620, 2790]) {
        const o = this.ctx.createOscillator();
        const v = this.ctx.createGain();
        o.frequency.setValueAtTime(f * 0.94, t);
        o.frequency.exponentialRampToValueAtTime(f, t + 0.05);
        v.gain.setValueAtTime(0, t);
        v.gain.linearRampToValueAtTime(0.09, t + 0.02);
        v.gain.setValueAtTime(0.09, t + 0.34);
        v.gain.linearRampToValueAtTime(0, t + 0.44);
        o.connect(v).connect(g);
        o.start(t);
        o.stop(t + 0.46);
      }
      this.sopro(0.05, t, 0.02, 0.4, 'bandpass', 2700, 2700, 2, g);
    }
  }
  /** os últimos segundos */
  tique(quase: boolean) {
    this.taco(quase ? 0.7 : 0.42, this.ja, quase ? 1750 : 1250);
  }
  /** 0 = sem medalha, 3 = ouro */
  resultado(nivel: 0 | 1 | 2 | 3, recorde: boolean) {
    const t = this.ja;
    const notas = [[5, 3, 2], [3, 5, 6], [2, 3, 5, 6, 8], [0, 2, 3, 5, 6, 8, 10]][nivel];
    const passo = nivel ? 0.095 : 0.17;
    notas.forEach((n, i) => this.corda(ESCALA[n], 0.46, t + i * passo));
    const fim = t + notas.length * passo;
    if (nivel) {
      this.tambor(0.6, fim);
      for (const n of [5, 8]) this.corda(ESCALA[n], 0.4, fim);
      this.sino(1760, 0.1, fim);
    }
    if (nivel === 3 || recorde) [2349, 2794, 3520].forEach((f, i) => this.sino(f, 0.08, fim + 0.1 + i * 0.09, 0.9));
  }

  // montanha-russa
  pouso(perfeito: boolean, combo: number, forca: number) {
    const t = this.ja;
    if (perfeito) {
      this.corda(ESCALA[Math.min(ESCALA.length - 1, 2 + combo)], 0.55, t);
      this.tambor(0.28, t, 1.5);
      if (combo > 2) this.sino(2349, 0.07, t + 0.03, 0.6);
    } else {
      this.tambor(0.2 + 0.35 * forca, t, 0.9);
      this.sopro(0.25 + 0.4 * forca, t, 0.002, 0.09, 'bandpass', 1100, 600, 0.9);
    }
  }
  lugar() {
    const t = this.ja;
    this.sino(1174.66, 0.13, t, 0.7);
    this.sino(1568, 0.13, t + 0.14, 0.9);
  }
  recorde() {
    const t = this.ja;
    [5, 6, 8, 9, 10].forEach((n, i) => this.corda(ESCALA[n], 0.4, t + i * 0.07));
    this.latido();
  }
  /** a emenda do trilho: ta-tan */
  emenda(v: number) {
    const t = this.ja;
    const vol = 0.8 + 0.8 * Math.min(1, v / 1300);
    this.sopro(vol, t, 0.001, 0.022, 'bandpass', 1300, 900, 1.6);
    this.sopro(vol * 0.8, t + Math.max(0.03, 34 / v), 0.001, 0.026, 'bandpass', 950, 700, 1.6);
  }
  trilho(): Trilho {
    const { ctx } = this;
    const b = ctx.createBufferSource();
    const f = ctx.createBiquadFilter();
    const g = ctx.createGain();
    b.buffer = this.ruido;
    b.loop = true;
    f.type = 'bandpass';
    f.Q.value = 0.8;
    f.frequency.value = 500;
    g.gain.value = 0;
    // tira o chiado: trilho é ronco, não chuveiro
    const teto = ctx.createBiquadFilter();
    teto.type = 'lowpass';
    teto.frequency.value = 1500;
    b.connect(f).connect(teto).connect(g).connect(this.seco);
    b.start();
    return {
      andar(v, noAr) {
        const k = Math.min(1, v / 1400);
        f.frequency.setTargetAtTime(noAr ? 900 + 900 * k : 420 + 850 * k, ctx.currentTime, 0.06);
        f.Q.setTargetAtTime(noAr ? 1.6 : 0.8, ctx.currentTime, 0.06);
        teto.frequency.setTargetAtTime(noAr ? 3200 : 1300 + 500 * k, ctx.currentTime, 0.06);
        g.gain.setTargetAtTime(noAr ? 0.05 + 0.1 * k : 0.08 + 0.14 * k, ctx.currentTime, 0.05);
      },
      parar() {
        g.gain.setTargetAtTime(0, ctx.currentTime, 0.05);
        b.stop(ctx.currentTime + 0.4);
      },
    };
  }

  // torre de comida
  pegou(altura: number, mosca: boolean) {
    const t = this.ja;
    const pop = this.tom('sine', 420, 0.32, t, 0.003, 0.09);
    pop.frequency.exponentialRampToValueAtTime(980, t + 0.06);
    this.corda(ESCALA[Math.min(ESCALA.length - 1, 1 + altura)], 0.42, t + 0.02);
    if (mosca) this.sino(2349, 0.09, t + 0.05, 0.6);
  }
  /** Itadakimasu! ele come a pilha toda */
  pedido() {
    const t = this.ja;
    [3, 5, 6, 8, 10].forEach((n, i) => this.corda(ESCALA[n], 0.42, t + i * 0.08));
    this.sino(2349, 0.1, t + 0.42);
    for (let i = 0; i < 4; i++) {
      this.sopro(0.26, t + 0.12 + i * 0.13, 0.006, 0.06, 'bandpass', 1900, 700, 1.2);
      this.tom('triangle', 300 - i * 14, 0.13, t + 0.12 + i * 0.13, 0.004, 0.05);
    }
  }
  chao() {
    this.taco(0.4, this.ja, 780);
  }
  ardeu() {
    const t = this.ja;
    this.sopro(0.2, t, 0.02, 0.6, 'highpass', 3200, 5200, 0.7);
    this.ganido();
  }
  caiu() {
    const t = this.ja;
    const cai = this.tom('sine', 980, 0.1, t, 0.01, 0.42);
    cai.frequency.exponentialRampToValueAtTime(260, t + 0.4);
    let q = 0.1;
    for (let i = 0; i < 9; i++) {
      const f = 1500 + this.acaso() * 2300;
      const v = 0.2 * (1 - i * 0.075);
      this.tom('sine', f, v, t + q, 0.001, 0.07, this.sala);
      this.tom('sine', f * 1.71, v * 0.5, t + q, 0.001, 0.05, this.sala);
      this.sopro(v * 0.5, t + q, 0.001, 0.02, 'highpass', 2600, 2600, 0.7);
      q += 0.028 + this.acaso() * 0.07;
    }
  }

  // placas: ピンポン para o certo e ブブー para o errado, como nos programas de perguntas do Japão
  certo(seguidas: number) {
    const t = this.ja;
    for (let i = 0; i < (seguidas > 2 ? 2 : 1); i++) {
      this.sino(1318.5, 0.15, t + i * 0.3, 0.6);
      this.sino(1046.5, 0.15, t + 0.14 + i * 0.3, 0.7);
    }
  }
  errado() {
    const t = this.ja;
    for (const [d, dura] of [[0, 0.1], [0.15, 0.32]]) {
      for (const f of [146, 152]) {
        const o = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        const c = this.ctx.createBiquadFilter();
        o.type = 'square';
        o.frequency.value = f;
        c.type = 'lowpass';
        c.frequency.value = 1900;
        g.gain.setValueAtTime(0, t + d);
        g.gain.linearRampToValueAtTime(0.1, t + d + 0.008);
        g.gain.setValueAtTime(0.1, t + d + dura - 0.03);
        g.gain.linearRampToValueAtTime(0, t + d + dura);
        o.connect(c).connect(g).connect(this.seco);
        o.start(t + d);
        o.stop(t + d + dura + 0.01);
      }
    }
  }
}
