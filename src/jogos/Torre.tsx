// Torre de comida: o Musubi equilibra os pratos na cabeça e foge da pimenta.
import { useEffect, useReducer, useRef, useState } from 'react';
import { Prato } from '../components/Art';
import { Icone } from '../components/Icone';
import { Miniatura } from '../components/Miniatura';
import { Musubi } from '../components/Musubi';
import { koto, pling, vibrar } from '../lib/fx';
import { JOGOS, numero } from '../lib/jogos';
import { useStore } from '../lib/store';
import { prender, useLaco, type JogoProps } from './comum';
import { CAMADA, JogoTorre, LARGURA, type Coisa } from './torre';

const DT = 1 / 120;
const LADO = 64; // tamanho do prato, em unidades do jogo
/** onde fica a base de cada prato no desenho de 100 x 100 */
const BASE = [76, 78, 70, 71, 70, 74, 75, 67];
const MUSUBI = 132;
const BALCAO = 74; // altura do balcão, em px

interface Resto { id: number; tipo: number; x: number; y: number; jeito: 'voa' | 'engole' | 'quica'; dx: number; dy: number; giro: number; atraso: number }
interface Fala { id: number; texto: string; x: number; y: number; forte?: boolean }

function Pimenta() {
  return (
    <svg viewBox="0 0 48 60" width="100%" height="100%" aria-hidden="true">
      <g stroke="#262B57" strokeWidth="3" strokeLinejoin="round" strokeLinecap="round">
        <path d="M14 18 Q24 10 35 18 C40 34 32 50 14 57 C20 46 9 34 14 18 Z" fill="#E2452B" />
        <path d="M12 20 Q24 7 37 20 Q30 24 24.5 20 Q18 25 12 20 Z" fill="#3C9A5F" />
        <path d="M25 13 Q24 6 30 3" fill="none" />
      </g>
      <path d="M31 27 Q32 37 26 45" fill="none" stroke="#FFB9A8" strokeWidth="3.2" strokeLinecap="round" />
    </svg>
  );
}
function Cha() {
  return (
    <svg viewBox="0 0 60 60" width="100%" height="100%" aria-hidden="true">
      <g stroke="#262B57" strokeWidth="3" strokeLinejoin="round" strokeLinecap="round">
        <path d="M12 24 H48 L45 48 Q44 54 38 54 H22 Q16 54 15 48 Z" fill="#F4F1EA" />
        <ellipse cx="30" cy="24" rx="18" ry="5.5" fill="#7FBF6A" />
        <path d="M24 15 q-3-4 0-8M34 15 q-3-4 0-8" fill="none" stroke="#fff" />
      </g>
      <path d="M30 47 c-9-6-6-13 0-9 c6-4 9 3 0 9z" fill="#E2452B" />
    </svg>
  );
}
const Coracao = ({ cheio }: { cheio: boolean }) => (
  <svg viewBox="0 0 24 22" width="25" height="23" aria-hidden="true"><path d="M12 21C-4 11 2 0 9 2c1.5.4 2.5 1.5 3 2.5C12.5 3.5 13.5 2.4 15 2c7-2 13 9-3 19z" fill={cheio ? '#E2452B' : 'rgba(255,255,255,.28)'} stroke="#fff" strokeWidth="1.6" /></svg>
);

export default function Torre({ pausado, recorde, onFim }: JogoProps) {
  const { ajustes } = useStore();
  const caixa = useRef<HTMLDivElement>(null);
  const cao = useRef<HTMLDivElement>(null);
  const [, redesenhar] = useReducer((n: number) => n + 1, 0);
  const [tam, setTam] = useState<{ w: number; h: number } | null>(null);
  const [restos, setRestos] = useState<Resto[]>([]);
  const [falas, setFalas] = useState<Fala[]>([]);
  const [susto, setSusto] = useState<'' | 'ardeu' | 'caiu'>('');
  const [mexeu, setMexeu] = useState(false);
  const els = useRef(new Map<number, HTMLElement>());
  const jogo = useRef<JogoTorre | null>(null);
  const sobra = useRef(0);
  const nFala = useRef(1);
  const fim = useRef(false);
  const relogios = useRef<ReturnType<typeof setTimeout>[]>([]);
  useEffect(() => () => relogios.current.forEach(clearTimeout), []);
  const depois = (ms: number, f: () => void) => relogios.current.push(setTimeout(f, ms));

  useEffect(() => {
    const medir = () => {
      const r = caixa.current!.getBoundingClientRect();
      setTam({ w: r.width, h: r.height });
    };
    medir();
    const ro = new ResizeObserver(medir);
    ro.observe(caixa.current!);
    return () => ro.disconnect();
  }, []);

  const k = tam ? Math.min(1.35, tam.w / LARGURA) : 1;
  const margem = tam ? (tam.w - LARGURA * k) / 2 : 0;
  /** y da tela onde a pilha começa: o alto do topete */
  const cabeca = tam ? tam.h - BALCAO - (MUSUBI - 15) * k : 0;
  if (!jogo.current && tam) jogo.current = new JogoTorre((Math.random() * 2 ** 31) | 0, cabeca / k + 10);

  if (import.meta.env.DEV) Object.assign(window, { __jogo: jogo.current });

  const X = (x: number) => margem + x * k;
  const Y = (alt: number) => cabeca - alt * k;

  const falar = (texto: string, x: number, y: number, forte = false) => {
    const id = nFala.current++;
    setFalas((f) => [...f.slice(-3), { id, texto, x, y, forte }]);
    depois(forte ? 1500 : 900, () => setFalas((f) => f.filter((o) => o.id !== id)));
  };
  const espalhar = (novos: Resto[], ms = 900) => {
    setRestos((r) => [...r, ...novos]);
    const ids = new Set(novos.map((n) => n.id));
    depois(ms, () => setRestos((r) => r.filter((o) => !ids.has(o.id))));
  };

  const mover = () => {
    const g = jogo.current;
    if (!g) return;
    if (cao.current) cao.current.style.transform = `translate3d(${(X(g.x) - (MUSUBI * k) / 2).toFixed(1)}px, 0, 0) rotate(${(g.v * 0.00012).toFixed(3)}rad)`;
    g.pilha.forEach((p, i) => {
      const el = els.current.get(p.id);
      if (el) el.style.transform = `translate3d(${(X(g.xDoPrato(i)) - (LADO * k) / 2).toFixed(1)}px, ${(Y(i * CAMADA) - (LADO * k * BASE[p.tipo]) / 100).toFixed(1)}px, 0) rotate(${(g.incl * (0.7 + 0.12 * i)).toFixed(3)}rad)`;
    });
    for (const c of g.coisas) {
      const el = els.current.get(c.id);
      if (el) el.style.transform = `translate3d(${(X(c.x) - (LADO * k) / 2).toFixed(1)}px, ${(Y(c.alt) - (LADO * k * (c.que === 'prato' ? BASE[c.tipo] : 88)) / 100).toFixed(1)}px, 0) rotate(${(Math.sin(g.t * 2.2 + c.fase) * (c.que === 'pimenta' ? 0.35 : 0.12)).toFixed(3)}rad)`;
    }
  };
  useEffect(mover);

  useLaco((dt) => {
    const g = jogo.current;
    if (!g || fim.current) return;
    sobra.current += dt;
    let mudou = false;
    while (sobra.current >= DT) {
      sobra.current -= DT;
      const n = g.coisas.length;
      const pilhaAntes = g.pilha.map((p, i) => ({ ...p, x: X(g.xDoPrato(i)), y: Y(i * CAMADA) }));
      const evs = g.passo(DT);
      if (g.coisas.length !== n) mudou = true;
      for (const e of evs) {
        mudou = true;
        if (e.tipo === 'pegou') {
          falar(e.mosca ? 'Na mosca! +15' : '+10', X(e.x), Y(e.alt) - 34 * k);
          if (e.mosca) pling(ajustes.som);
          else koto(ajustes.som, Math.min(8, g.pilha.length + 1));
          vibrar(e.mosca ? 14 : 8);
        } else if (e.tipo === 'pedido') {
          falar(`Itadakimasu! +${e.pontos}`, (tam!.w) / 2, Math.max(150, cabeca - 190 * k), true);
          espalhar(e.pilha.map((p, i) => ({ id: p.id + 0.5, tipo: p.tipo, x: X(g.x), y: Y(i * CAMADA), jeito: 'engole', dx: 0, dy: (i * CAMADA + 62) * k, giro: 0, atraso: i * 70 })), 1100);
          pling(ajustes.som);
          vibrar(40);
        } else if (e.tipo === 'ardeu' || e.tipo === 'caiu') {
          setSusto(e.tipo);
          depois(1300, () => setSusto(''));
          falar(e.tipo === 'ardeu' ? 'Ardeu!' : 'Caiu tudo!', X(g.x), cabeca - 60 * k, true);
          espalhar(pilhaAntes.map((p, i) => ({ id: p.id + 0.5, tipo: p.tipo, x: p.x, y: p.y, jeito: 'voa', dx: (i % 2 ? 1 : -1) * (50 + 26 * i) * k, dy: -(60 + 12 * i) * k, giro: (i % 2 ? 1 : -1) * (160 + 40 * i), atraso: 0 })));
          vibrar(120);
        } else if (e.tipo === 'cha') {
          falar('Chá verde! +1 coração', X(g.x), cabeca - 60 * k, true);
          pling(ajustes.som);
        } else if (e.tipo === 'chao' && e.coisa.que === 'prato') {
          espalhar([{ id: e.coisa.id + 0.5, tipo: e.coisa.tipo, x: X(e.coisa.x), y: tam!.h - BALCAO + 6, jeito: 'quica', dx: (Math.random() - 0.5) * 60, dy: 0, giro: 40, atraso: 0 }], 520);
        } else if (e.tipo === 'fim') {
          fim.current = true;
          const n2 = g.pedidos;
          depois(900, () => onFim(g.pontos, n2 ? `${n2} ${n2 === 1 ? 'pedido entregue' : 'pedidos entregues'}.` : 'Nenhum pedido completo desta vez.'));
        }
      }
      if (fim.current) break;
    }
    if (mudou) redesenhar();
    else mover();
  }, pausado || !tam);

  // o dedo empurra o Musubi: dá para jogar com o polegar em qualquer lugar da tela
  const dedo = useRef<number | null>(null);
  const empurrar = (dx: number) => {
    const g = jogo.current;
    if (g) g.alvo = Math.max(24, Math.min(LARGURA - 24, g.alvo + dx));
  };
  useEffect(() => {
    const h = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft') empurrar(-26);
      if (e.key === 'ArrowRight') empurrar(26);
    };
    window.addEventListener('keydown', h);
    return () => window.removeEventListener('keydown', h);
  }, []);

  const g = jogo.current;
  const guardar = (id: number) => (el: HTMLElement | null) => {
    if (el) els.current.set(id, el);
    else els.current.delete(id);
  };
  const lado = { width: LADO * k, height: LADO * k };
  const desenho = (c: Coisa) => (c.que === 'pimenta' ? <Pimenta /> : c.que === 'cha' ? <Cha /> : <Prato i={c.tipo} size={LADO * k} />);
  const pronto = g ? g.pilha.length : 0;
  const total = g ? g.tamanhoPedido : 4;

  return (
    <div
      ref={caixa}
      className={`torre ${susto ? `torre-${susto}` : ''}`}
      role="application"
      aria-label="Torre de comida: arraste para os lados. No teclado, use as setas."
      onPointerDown={(e) => {
        dedo.current = e.clientX;
        prender(e);
      }}
      onPointerMove={(e) => {
        if (dedo.current === null) return;
        if (!mexeu && Math.abs(e.clientX - dedo.current) > 3) setMexeu(true);
        empurrar(((e.clientX - dedo.current) / k) * 1.25);
        dedo.current = e.clientX;
      }}
      onPointerUp={() => (dedo.current = null)}
      onPointerCancel={() => (dedo.current = null)}
    >
      {tam && <Miniatura id={JOGOS.torre.cena} hora={JOGOS.torre.hora} w={Math.round(tam.w)} h={Math.round(tam.h - BALCAO + 8)} />}
      <div className="torre-veu" />
      <div className="torre-balcao" style={{ height: BALCAO }} />
      <div className="jogo-placar">
        <b><span>{numero(g?.pontos ?? 0)}</span></b>
        <span className="torre-vidas" role="img" aria-label={`${g?.coracoes ?? 3} de 3 corações`}>{[0, 1, 2].map((i) => <Coracao key={i} cheio={i < (g?.coracoes ?? 3)} />)}</span>
      </div>
      <p className="torre-pedido" aria-label={`Pedido ${(g?.pedidos ?? 0) + 1}: ${pronto} de ${total} pratos`}>
        <span>Pedido {(g?.pedidos ?? 0) + 1}</span>
        {Array.from({ length: total }, (_, i) => <i key={i} className={i < pronto ? 'ok' : ''} />)}
      </p>
      <div ref={cao} className="torre-cao" style={{ bottom: BALCAO - 5, width: MUSUBI * k, height: MUSUBI * k }}>
        <Musubi roupa="fome" livre pose="jump" expressao={susto ? 'alerta' : 'neutra'} size={MUSUBI * k} />
        {susto === 'ardeu' && <Icone n="fogos" t={30} className="torre-fogo" />}
      </div>
      {g?.pilha.map((p, i) => <div key={p.id} ref={guardar(p.id)} className="torre-prato" style={{ ...lado, zIndex: 3 + i }}><Prato i={p.tipo} size={LADO * k} /></div>)}
      {g?.coisas.map((c) => <div key={c.id} ref={guardar(c.id)} className={`torre-prato torre-${c.que}`} style={{ ...lado, zIndex: 14 }}>{desenho(c)}</div>)}
      {restos.map((r) => (
        <div key={r.id} className={`torre-resto torre-resto-${r.jeito}`} style={{ ...lado, left: r.x - (LADO * k) / 2, top: r.y - (LADO * k * BASE[r.tipo]) / 100, '--dx': `${r.dx}px`, '--dy': `${r.dy}px`, '--giro': `${r.giro}deg`, animationDelay: `${r.atraso}ms` } as React.CSSProperties}>
          <Prato i={r.tipo} size={LADO * k} />
        </div>
      ))}
      {falas.map((f) => <span key={f.id} className={`torre-fala ${f.forte ? 'torre-fala-forte' : ''}`} style={{ left: f.forte ? '50%' : Math.max(92, Math.min((tam?.w ?? 360) - 92, f.x)), top: f.y }}>{f.texto}</span>)}
      {!mexeu && recorde === 0 && <p className="torre-dica" aria-hidden="true"><Icone n="esquerda" t={22} /> arraste <Icone n="direita" t={22} /></p>}
    </div>
  );
}
