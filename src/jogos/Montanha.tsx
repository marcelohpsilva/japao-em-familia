// Montanha-russa: segure na descida, solte na subida e voe até o sol se pôr.
import { useEffect, useRef, useState } from 'react';
import { Lapis, acaso, arvore, fuji, nuvem, pinheiro } from '../cena/papel';
import { css, hex, luzDaHora, mistura, pintar } from '../cena/tinta';
import { Musubi } from '../components/Musubi';
import { Icone } from '../components/Icone';
import type { Trilho } from '../lib/banda';
import { vibrar } from '../lib/fx';
import { JOGOS, numero } from '../lib/jogos';
import { abrirTrilho, som } from '../lib/som';
import { useStore } from '../lib/store';
import { prender, useLaco, type JogoProps } from './comum';
import { andar, carroNoInicio, DURACAO, Pista, type Carro } from './pista';

const DT = 1 / 120;
const CHAO = 700; // y da grama, em pontos da pista
const POSTE = 92;
const N = '#262B57';
/** O caminho da viagem, em metros de pista. */
const LUGARES: [number, string][] = [
  [350, 'Kobe'], [700, 'Osaka'], [1100, 'Nara'], [1500, 'Nagashima'], [1900, 'Monte Fuji'], [2300, 'Kawaguchiko'], [2700, 'Tóquio'], [3100, 'Shibuya'], [3500, 'Narita'], [4000, 'Vancouver'],
];

interface Faisca { x: number; y: number; vx: number; vy: number; t: number; cor: string; r: number }
interface Grito { texto: string; t: number; cor: string; dy: number }

export default function Montanha({ pausado, recorde, onFim, semente }: JogoProps & { semente: number }) {
  const { ajustes } = useStore();
  const caixa = useRef<HTMLDivElement>(null);
  const tela = useRef<HTMLCanvasElement>(null);
  const carroEl = useRef<HTMLDivElement>(null);
  const metrosEl = useRef<HTMLElement>(null);
  const tempoEl = useRef<HTMLElement>(null);
  const [voando, setVoando] = useState(false);
  const [dica, setDica] = useState<'' | 'segure' | 'solte'>('segure');
  const aprendiz = recorde < JOGOS.montanha.metas[0];

  const j = useRef<{ pista: Pista; carro: Carro; t: number; sobra: number; segura: boolean; ang: number; quica: number; z: number; w: number; h: number; faiscas: Faisca[]; gritos: Grito[]; lugar: number; bateu: boolean; fim: boolean; rastro: number; emenda: number } | null>(null);
  if (!j.current) {
    const pista = new Pista(semente);
    j.current = { pista, carro: carroNoInicio(pista), t: 0, sobra: 0, segura: false, ang: 0, quica: 0, z: 0, w: 0, h: 0, faiscas: [], gritos: [], lugar: 0, bateu: false, fim: false, rastro: 0, emenda: 0 };
  }

  useEffect(() => {
    const medir = () => {
      const g = j.current!;
      const r = caixa.current!.getBoundingClientRect();
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      g.w = r.width;
      g.h = r.height;
      tela.current!.width = Math.round(r.width * dpr);
      tela.current!.height = Math.round(r.height * dpr);
      desenhar(0);
    };
    medir();
    const ro = new ResizeObserver(medir);
    ro.observe(caixa.current!);
    const tecla = (e: KeyboardEvent) => {
      if (e.key !== ' ' && e.key !== 'ArrowDown') return;
      e.preventDefault();
      j.current!.segura = e.type === 'keydown';
    };
    window.addEventListener('keydown', tecla);
    window.addEventListener('keyup', tecla);
    return () => {
      ro.disconnect();
      window.removeEventListener('keydown', tecla);
      window.removeEventListener('keyup', tecla);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  if (import.meta.env.DEV) Object.assign(window, { __jogo: j.current });
  useEffect(() => {
    if (pausado) j.current!.segura = false;
  }, [pausado]);
  // o ronco do carrinho nos trilhos, que vira vento quando ele voa
  const trilho = useRef<Trilho | null>(null);
  useEffect(() => {
    if (pausado || !ajustes.som) return;
    const t = (trilho.current = abrirTrilho());
    return () => {
      trilho.current = null;
      t?.parar();
    };
  }, [pausado, ajustes.som]);

  const gritar = (texto: string, cor = '#fff') => {
    const g = j.current!;
    g.gritos = [...g.gritos.filter((x) => g.t - x.t < 0.5), { texto, t: g.t, cor, dy: 0 }].slice(-2);
  };
  const soltarFaiscas = (n: number, cores: string[], forca: number) => {
    const g = j.current!;
    for (let i = 0; i < n; i++) g.faiscas.push({ x: g.carro.x - 10, y: g.carro.y - 6, vx: g.carro.vx * 0.45 - Math.random() * forca, vy: -Math.random() * forca, t: 0.35 + Math.random() * 0.4, cor: cores[(Math.random() * cores.length) | 0], r: 5 + Math.random() * 6 });
    if (g.faiscas.length > 90) g.faiscas.splice(0, g.faiscas.length - 90);
  };

  useLaco((dt) => {
    const g = j.current!;
    const { carro, pista } = g;
    g.sobra += dt;
    while (g.sobra >= DT && !g.fim) {
      g.sobra -= DT;
      g.t += DT;
      const ev = andar(carro, pista, g.segura, DT);
      if (ev?.tipo === 'voou') setVoando(true);
      if (ev?.tipo === 'pousou') {
        setVoando(false);
        g.quica = Math.min(1, ev.forca / 420);
        if (ev.perfeito || ev.tAr > 0.15) som((b) => b.pouso(ev.perfeito, carro.combo, g.quica));
        if (ev.perfeito) {
          gritar(carro.combo > 1 ? `Perfeito ×${carro.combo}` : 'Perfeito!', '#FFE37A');
          soltarFaiscas(16, ['#FFC42E', '#FFFFFF', '#FF8A5A'], 330);
          vibrar(14);
        } else {
          if (ev.tAr > 1.3) gritar(`Voou ${ev.tAr.toFixed(1).replace('.', ',')} s!`);
          soltarFaiscas(6, ['#FFFFFF', '#D9DEEE'], 160);
        }
      }
      if (g.t >= DURACAO) g.fim = true;
    }
    const metros = carro.x / 10;
    if (g.lugar < LUGARES.length && metros >= LUGARES[g.lugar][0]) {
      gritar(`${LUGARES[g.lugar][1]}!`);
      som((b) => b.lugar());
      g.lugar++;
    }
    if (recorde > 0 && !g.bateu && metros > recorde) {
      g.bateu = true;
      gritar('Recorde!', '#FFE37A');
      som((b) => b.recorde());
      soltarFaiscas(30, ['#FFC42E', '#E2452B', '#FFFFFF', '#6FD0F0'], 460);
      vibrar(50);
    }
    // faíscas das rodas quando freia no amarelo (bom) e fumaça quando segura no vermelho (ruim)
    if (!carro.noAr) g.emenda += carro.vx * dt;
    if (g.emenda > 150) {
      g.emenda = 0;
      som((b) => b.emenda(carro.vx));
    }
    g.rastro -= dt;
    if (g.rastro <= 0) {
      g.rastro = 0.045;
      trilho.current?.andar(carro.vx, carro.noAr);
      if (carro.noAr) g.faiscas.push({ x: carro.x - 46, y: carro.y - 34, vx: 30, vy: 12, t: 0.5, cor: '#FFFFFF', r: 6 });
      else if (g.segura) soltarFaiscas(1, pista.em(carro.x).m > 0.05 ? ['#FFC42E', '#FFE79A'] : ['#8C93B4', '#B6BCD6'], 170);
    }
    for (const f of g.faiscas) {
      f.t -= dt;
      f.x += f.vx * dt;
      f.y += f.vy * dt;
      f.vy += 620 * dt;
    }
    g.faiscas = g.faiscas.filter((f) => f.t > 0);
    g.quica = Math.max(0, g.quica - dt * 4.5);
    if (aprendiz && g.t < 14) {
      const m = pista.em(carro.x + carro.vx * 0.12).m;
      const nova = m > 0.08 ? 'segure' : 'solte';
      if (nova !== dica) setDica(nova);
    } else if (dica) setDica('');
    desenhar(dt);
    if (metrosEl.current) metrosEl.current.textContent = numero(metros);
    if (tempoEl.current) {
      const falta = Math.ceil(DURACAO - g.t);
      if (tempoEl.current.textContent !== String(falta)) {
        tempoEl.current.textContent = String(falta);
        tempoEl.current.parentElement!.toggleAttribute('data-acabando', falta <= 10);
        if (falta <= 10 && falta > 0) som((b) => b.tique(falta <= 3));
      }
    }
    if (g.fim) {
      const lugar = [...LUGARES].reverse().find(([m]) => metros >= m)?.[1];
      onFim(Math.round(metros), lugar ? `O sol se pôs em ${lugar}.` : 'O sol se pôs logo na saída.');
    }
  }, pausado);

  function desenhar(dt: number) {
    const g = j.current!;
    const cv = tela.current;
    if (!cv || !g.w) return;
    const { carro, pista, w, h } = g;
    const c = cv.getContext('2d')!;
    const dpr = cv.width / w;
    c.setTransform(dpr, 0, 0, dpr, 0, 0);
    const prog = Math.min(1, g.t / DURACAO);
    const luz = luzDaHora(9.5 + 7.9 * prog ** 1.25, 'fuji');
    const l = new Lapis(c, luz, 0, g.t);

    // céu e sol
    const ceu = c.createLinearGradient(0, 0, 0, h * 0.85);
    ceu.addColorStop(0, css(luz.topo));
    ceu.addColorStop(1, css(luz.base));
    c.fillStyle = ceu;
    c.fillRect(0, 0, w, h);
    const sx = w * (0.18 + 0.64 * prog);
    const sy = h * (0.2 + 0.52 * prog ** 1.9);
    const brilho = c.createRadialGradient(sx, sy, 10, sx, sy, 130);
    brilho.addColorStop(0, 'rgba(255,225,140,.75)');
    brilho.addColorStop(1, 'rgba(255,200,110,0)');
    c.fillStyle = brilho;
    c.fillRect(sx - 130, sy - 130, 260, 260);
    c.fillStyle = css(mistura([255, 214, 92], [255, 120, 70], prog ** 3));
    c.beginPath();
    c.arc(sx, sy, 30, 0, 7);
    c.fill();

    // longe: nuvens, Fuji e morros
    const cam = carro.x;
    l.fundo = 0.15;
    for (let i = 0; i < 4; i++) {
      const larg = w + 160;
      nuvem(l, ((((i * 173 + 60 - cam * 0.018 * (1 + (i % 2) * 0.5)) % larg) + larg) % larg) - 80, h * (0.2 + 0.075 * ((i * 2) % 3)), 0.6 + 0.2 * (i % 3));
    }
    l.fundo = 0.3;
    fuji(l, w * 0.7 - cam * 0.0035, h * 0.72, Math.max(1.15, w / 300));
    for (const [par, base, alt, larg, cor, fundo, semente2] of [[0.05, 0.7, 0.045, 210, '#8CC6B4', 0.38, 3], [0.11, 0.78, 0.05, 150, '#5BAA87', 0.2, 11]] as const) {
      c.beginPath();
      c.moveTo(-5, h);
      const desl = cam * par;
      for (let x = -5; x <= w + 12; x += 12) {
        const u = (x + desl) / larg;
        const i = Math.floor(u);
        const f = u - i;
        const s2 = f * f * (3 - 2 * f);
        const v = acaso(i + semente2) * (1 - s2) + acaso(i + 1 + semente2) * s2;
        c.lineTo(x, h * base - v * h * alt * 2);
      }
      c.lineTo(w + 12, h);
      c.closePath();
      c.fillStyle = css(pintar(cor, luz, fundo));
      c.fill();
    }

    // a câmera abre quando ele corre ou sobe
    const v = Math.hypot(carro.vx, carro.vy);
    const quer = (w / 800) * (1.12 - 0.34 * Math.min(1, Math.max(0, (v - 350) / 800)));
    g.z = g.z && dt ? g.z + (quer - g.z) * Math.min(1, dt * 2.2) : quer;
    const z = g.z;
    const cx = w * 0.27;
    const cy = h * 0.67;
    const X = (x: number) => cx + (x - cam) * z;
    const Y = (y: number) => cy + (y - 400) * z;
    const x0 = cam - cx / z - 20;
    const x1 = cam + (w - cx) / z + 20;

    // grama
    const yg = Y(CHAO);
    c.fillStyle = css(pintar('#4C9A63', luz));
    c.fillRect(0, yg, w, h - yg);
    c.fillStyle = css(pintar('#69B679', luz));
    c.fillRect(0, yg, w, 5);

    // bosque atrás da armação
    l.fundo = 0.12;
    for (let i = Math.floor(x0 / 190) - 1; i * 190 < x1 + 200; i++) {
      const a = acaso(i * 3 + 5);
      const ax = X(i * 190 + a * 130);
      if (a > 0.45) pinheiro(l, ax, yg + 4, 0.75 + a * 0.55);
      else arvore(l, ax, yg + 4, 0.85 + a * 0.7, a > 0.2 ? '#3C9A5F' : '#D98A9C', a > 0.2 ? '#56B574' : '#F2B3C0');
    }
    l.fundo = 0;

    // armação de madeira
    const k0 = Math.floor(x0 / POSTE);
    const k1 = Math.ceil(x1 / POSTE);
    c.beginPath();
    let antes = 0;
    for (let k = k0; k <= k1; k++) {
      const px = X(k * POSTE);
      const y = pista.em(k * POSTE).y;
      c.moveTo(px, Y(y + 8));
      c.lineTo(px, yg);
      if (k > k0) {
        const pa = X((k - 1) * POSTE);
        for (let n = 0, yy = CHAO; yy > 100; yy -= POSTE, n++) {
          const topo = Math.max(y, antes);
          if (yy - POSTE < topo) break;
          c.moveTo(pa, Y(yy - POSTE));
          c.lineTo(px, Y(yy - POSTE));
          if ((k + n) % 2) {
            c.moveTo(pa, Y(yy));
            c.lineTo(px, Y(yy - POSTE));
          } else {
            c.moveTo(pa, Y(yy - POSTE));
            c.lineTo(px, Y(yy));
          }
        }
      }
      antes = y;
    }
    c.strokeStyle = css(pintar('#C08A55', luz, 0.06));
    c.lineWidth = Math.max(1.6, 5 * z);
    c.lineCap = 'round';
    c.stroke();

    // trilho: amarelo desce (segure), vermelho sobe (solte)
    const passo = 11 / z / 1.6;
    const base = new Path2D();
    const cores: Record<string, Path2D> = { '#FFC42E': new Path2D(), '#E2452B': new Path2D(), '#FFFFFF': new Path2D() };
    let corAntes = '';
    for (let x = x0; x <= x1; x += passo) {
      const t = pista.em(x);
      const px = X(x);
      const py = Y(t.y);
      if (x === x0) base.moveTo(px, py + 3);
      else base.lineTo(px, py + 3);
      const cor = t.m > 0.09 ? '#FFC42E' : t.m < -0.09 ? '#E2452B' : '#FFFFFF';
      if (cor !== corAntes) {
        if (corAntes) cores[corAntes].lineTo(px, py);
        cores[cor].moveTo(px, py);
        corAntes = cor;
      } else cores[cor].lineTo(px, py);
    }
    c.lineJoin = 'round';
    c.strokeStyle = css(pintar(N, luz));
    c.lineWidth = Math.max(12, 27 * z);
    c.stroke(base);
    c.lineWidth = Math.max(6.5, 15 * z);
    for (const [cor, p] of Object.entries(cores)) {
      c.strokeStyle = l.aceso(cor);
      c.stroke(p);
    }
    // luzinhas acendem quando escurece
    if (luz.noite > 0.1) {
      for (let k = k0; k <= k1; k++) {
        const px = X(k * POSTE);
        const py = Y(pista.em(k * POSTE).y) + 11;
        l.clarao(px, py, 17, '#FFE08A');
        c.fillStyle = css(hex('#FFF1C4'), Math.min(1, luz.noite * 1.4));
        c.beginPath();
        c.arc(px, py, 2.6, 0, 7);
        c.fill();
      }
    }

    // arbustos bem perto, que passam voando
    for (let i = Math.floor((cam * 1.5 - 300) / 330); i * 330 < cam * 1.5 + w / z + 500; i++) {
      const a = acaso(i * 7 + 2);
      const bx = cx + (i * 330 + a * 170 - cam * 1.5) * z;
      const by = h + 14 - a * 22;
      c.fillStyle = css(pintar(a > 0.5 ? '#2F7D54' : '#3A8F60', luz));
      c.beginPath();
      for (const [dx, r] of [[-44, 27], [-13, 40], [25, 34], [54, 22]]) {
        c.moveTo(bx + dx + r, by);
        c.arc(bx + dx, by, r, 0, 7);
      }
      c.fill();
      c.fillStyle = css(pintar(a > 0.5 ? '#FFFFFF' : '#FFC42E', luz));
      for (let k = 0; k < 4; k++) {
        c.beginPath();
        c.arc(bx - 34 + k * 24, by - 18 - acaso(i + k * 5) * 14, 2.8, 0, 7);
        c.fill();
      }
    }

    // placas do caminho e a bandeira do recorde
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    const marcos: [number, string][] = recorde > 150 ? [...LUGARES, [recorde, 'Recorde']] : LUGARES;
    for (const [m, nome] of marcos) {
      const x = m * 10;
      if (x < x0 - 200 || x > x1 + 200) continue;
      const px = X(x);
      const py = Y(pista.em(x).y);
      const rec = nome === 'Recorde';
      c.strokeStyle = css(pintar(N, luz));
      c.lineWidth = 3;
      c.beginPath();
      c.moveTo(px, py - 4);
      c.lineTo(px, py - (rec ? 104 : 72));
      c.stroke();
      c.font = "800 14px 'M PLUS', system-ui, sans-serif";
      const lar = c.measureText(nome).width + 20;
      c.beginPath();
      c.roundRect(px - lar / 2, py - (rec ? 122 : 90), lar, 26, 7);
      c.fillStyle = l.aceso(rec ? '#FFC42E' : '#FFFFFF');
      c.fill();
      c.lineWidth = 2;
      c.stroke();
      c.fillStyle = N;
      c.fillText(nome, px, py - (rec ? 109 : 77));
    }

    for (const f of g.faiscas) {
      c.globalAlpha = Math.min(1, f.t * 3.5);
      c.fillStyle = f.cor;
      c.beginPath();
      c.arc(X(f.x), Y(f.y), f.r * z, 0, 7);
      c.fill();
    }
    c.globalAlpha = 1;

    // o carrinho com o Musubi é um elemento por cima do desenho
    const alvo = carro.noAr ? Math.atan2(carro.vy, carro.vx) * 0.7 : Math.atan(pista.em(carro.x).m);
    g.ang += (alvo - g.ang) * (dt ? Math.min(1, dt * 15) : 1);
    const k = Math.min(1.15, 0.62 + (z / (w / 800)) * 0.4);
    const px = X(carro.x);
    const py = Y(carro.y);
    if (carroEl.current) carroEl.current.style.transform = `translate3d(${px.toFixed(1)}px, ${(py + 1).toFixed(1)}px, 0) rotate(${g.ang.toFixed(3)}rad) scale(${(k * (1 + 0.13 * g.quica)).toFixed(3)}, ${(k * (1 - 0.2 * g.quica)).toFixed(3)})`;

    c.font = "400 25px Dela, 'M PLUS', system-ui, sans-serif";
    c.lineJoin = 'round';
    g.gritos.forEach((gr, i) => {
      const vida = (g.t - gr.t) / 1.15;
      if (vida > 1) return;
      const sobe = 1 - (1 - vida) ** 3;
      const tx = Math.min(w - 20 - c.measureText(gr.texto).width / 2, px + 92);
      const ty = Math.max(150, py - 104 * k - 34 * sobe) - (g.gritos.length - 1 - i) * 34;
      c.globalAlpha = vida > 0.7 ? (1 - vida) / 0.3 : 1;
      c.save();
      c.translate(tx, ty);
      const e = vida < 0.12 ? 0.6 + (vida / 0.12) * 0.5 : 1;
      c.scale(e, e);
      c.strokeStyle = N;
      c.lineWidth = 7;
      c.strokeText(gr.texto, 0, 0);
      c.fillStyle = gr.cor;
      c.fillText(gr.texto, 0, 0);
      c.restore();
    });
    c.globalAlpha = 1;
  }

  const apertar = (v: boolean) => (e: React.PointerEvent) => {
    j.current!.segura = v;
    if (v) prender(e);
  };

  return (
    <div ref={caixa} className="montanha" role="application" aria-label="Montanha-russa: segure para mergulhar e solte para voar. No teclado, use a barra de espaço." onPointerDown={apertar(true)} onPointerUp={apertar(false)} onPointerCancel={apertar(false)}>
      <canvas ref={tela} />
      <div ref={carroEl} className="carro">
        <Musubi roupa="parque" livre expressao={voando ? 'feliz' : 'neutra'} size={82} />
        <svg viewBox="0 0 110 62" width="104" height="59" aria-hidden="true">
          <g stroke={N} strokeWidth="3.4" strokeLinejoin="round" strokeLinecap="round">
            <path d="M5 13 Q4 8 9 8 H80 Q101 9 105 36 Q106 47 95 47 H13 Q4 47 4 38 Z" fill="#E2452B" />
            <path d="M6 24 H100 L103.5 33 H4.5 Z" fill="#FFC42E" strokeWidth="2.4" />
            <path d="M84 9.5 Q98 14 101 26" fill="none" stroke="#FFB9A8" strokeWidth="2.6" />
            <circle cx="25" cy="49" r="8.5" fill="#2B3069" />
            <circle cx="83" cy="49" r="8.5" fill="#2B3069" />
          </g>
          <circle cx="25" cy="49" r="3" fill="#D9DEEE" />
          <circle cx="83" cy="49" r="3" fill="#D9DEEE" />
        </svg>
      </div>
      <div className="jogo-placar">
        <b><span ref={metrosEl}>0</span> m</b>
        <span className="jogo-tempo"><Icone n="sol" t={18} /> <span ref={tempoEl}>{DURACAO}</span></span>
      </div>
      {dica && (
        <p className={`montanha-dica montanha-${dica}`} aria-hidden="true">
          {dica === 'segure' ? 'Trilho amarelo: segure' : 'Trilho vermelho: solte'}
        </p>
      )}
    </div>
  );
}
