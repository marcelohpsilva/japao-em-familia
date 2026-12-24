// O mapa da viagem: cada dia é uma janelinha com o cenário dele, ligada por uma trilha.
// O Musubi está no dia de hoje; ao tocar num dia, ele pula até lá e o dia se abre.
import { motion } from 'framer-motion';
import { useEffect, useMemo, useRef, useState } from 'react';
import type { Dia, Mundo, Roteiro } from '../types';
import { cenaDoDia, SEGREDOS } from '../cena/segredos';
import { faseConcluida } from '../lib/conquistas';
import { KANJI_MUNDO, NOME_MUNDO, NUMERO_MUNDO, resumoDoDia } from '../lib/game';
import { useSegredos } from '../lib/segredosAchados';
import { useStore } from '../lib/store';
import { roupaDoDia } from '../lib/musubi';
import { formatDia } from '../lib/time';
import { Estrelas } from './Art';
import { Musubi } from './Musubi';
import { Carimbo } from './Carimbo';
import { ComSeta, Icone } from './Icone';
import { Miniatura } from './Miniatura';

const ALT_DIA = 146;
const ALT_MUNDO = 92;
const W = 164;
const H = 116;
const X = [25, 75]; // centro da janela, em % da largura

interface Parada { dia: Dia; x: number; y: number }
interface Faixa { mundo: Mundo; y0: number; y1: number; chave: string }

function montar(dias: Dia[]) {
  const paradas: Parada[] = [];
  const faixas: Faixa[] = [];
  let y = 0;
  let mundo: Mundo | null = null;
  dias.forEach((dia, i) => {
    if (dia.mundo !== mundo) {
      if (faixas.length) faixas[faixas.length - 1].y1 = y;
      mundo = dia.mundo;
      faixas.push({ mundo, y0: y, y1: 0, chave: `${mundo}-${dia.data}` });
      y += ALT_MUNDO;
    }
    paradas.push({ dia, x: X[i % 2], y: y + H / 2 });
    y += ALT_DIA;
  });
  if (faixas.length) faixas[faixas.length - 1].y1 = y;
  return { paradas, faixas, total: y };
}

function trilha(p: Parada[]) {
  return p.map((a, i) => {
    if (!i) return `M ${a.x} ${a.y}`;
    const b = p[i - 1];
    const m = (a.y + b.y) / 2;
    return `C ${b.x} ${m}, ${a.x} ${m}, ${a.x} ${a.y}`;
  }).join(' ');
}

export function MapaViagem({ roteiro, hoje, antes, horaAgora, abrirDia, abrirAlbum }: {
  roteiro: Roteiro;
  hoje: string | null;
  /** ainda não embarcaram */
  antes: boolean;
  horaAgora: number;
  abrirDia(d: string): void;
  abrirAlbum(): void;
}) {
  const { feitos, ajustes } = useStore();
  const achados = useSegredos();
  const { paradas, faixas, total } = useMemo(() => montar(roteiro.dias), [roteiro.dias]);
  const inicial = hoje ? Math.max(0, paradas.findIndex((p) => p.dia.data === hoje)) : antes ? 0 : paradas.length - 1;
  const [onde, setOnde] = useState(inicial);
  const [pulando, setPulando] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const carimbos = roteiro.dias.filter((d) => faseConcluida(roteiro, d, feitos)).length;

  // Durante a viagem, abre rolado no dia de hoje.
  useEffect(() => {
    if (hoje) ref.current?.querySelector('.parada-hoje')?.scrollIntoView({ block: 'center' });
  }, [hoje]);

  const ir = (i: number) => {
    if (pulando) return;
    if (i === onde || ajustes.animReduzidas) {
      abrirDia(paradas[i].dia.data);
      return;
    }
    setOnde(i);
    setPulando(true);
    setTimeout(() => abrirDia(paradas[i].dia.data), 560);
  };
  const m = paradas[onde];

  return (
    <div className="mapa-viagem">
      <header className="tela-topo">
        <h1>Viagem</h1>
        <button type="button" className="btn-mini" onClick={abrirAlbum}>
          <Icone n="album" t={20} /> Álbum: {carimbos + Object.keys(achados).length} de {roteiro.dias.length + SEGREDOS.length}
        </button>
      </header>
      <div className="mapa-papel" ref={ref} style={{ height: total }}>
        {faixas.map((f, i) => (
          <section key={f.chave} className={`mapa-regiao mundo-${f.mundo}`} style={{ top: f.y0, height: f.y1 - f.y0 + 26, zIndex: i }} aria-label={NOME_MUNDO[f.mundo]}>
            <svg viewBox="0 0 400 24" preserveAspectRatio="none" aria-hidden="true"><path d="M0 24V13q25-13 50-2t50 0 50 0 50-3 50 4 50-2 50 1 50 2v13z" fill="currentColor" /></svg>
          </section>
        ))}
        {faixas.map((f, i) => (
          <h2 key={f.chave} className={`mapa-placa mundo-${f.mundo}`} style={{ top: f.y0 + 24 }}>
            <span lang="ja">{KANJI_MUNDO[f.mundo]}</span> {NUMERO_MUNDO[f.mundo] ? `Mundo ${NUMERO_MUNDO[f.mundo]}: ${NOME_MUNDO[f.mundo]}` : i ? 'De volta para casa' : 'A caminho'}
          </h2>
        ))}
        <svg className="mapa-trilho" viewBox={`0 0 100 ${total}`} preserveAspectRatio="none" aria-hidden="true">
          <path d={trilha(paradas)} vectorEffect="non-scaling-stroke" className="trilho-base" />
          <path d={trilha(paradas)} vectorEffect="non-scaling-stroke" className="trilho-pontos" />
        </svg>
        {paradas.map(({ dia, x, y }, i) => {
          const passou = hoje ? dia.data < hoje : !antes;
          const ehHoje = dia.data === hoje;
          const feito = faseConcluida(roteiro, dia, feitos);
          const r = resumoDoDia(roteiro, dia, feitos);
          return (
            <button
              key={dia.data}
              type="button"
              className={`parada mundo-${dia.mundo} ${i % 2 ? 'parada-dir' : 'parada-esq'} ${ehHoje ? 'parada-hoje' : ''}`}
              style={{ top: y - H / 2 }}
              onClick={() => ir(i)}
              aria-label={`${formatDia(dia.data)}: ${dia.titulo}${ehHoje ? ', hoje' : ''}${feito ? ', concluído' : ''}`}
            >
              <span className="janela" style={{ left: `calc(${x}% - ${W / 2}px)` }}>
                {/* o que já passou está de noite; hoje segue o relógio */}
                <Miniatura id={cenaDoDia(roteiro, dia)} hora={ehHoje ? Math.round(horaAgora) : passou ? 20 : 11} w={W} h={H} zoom={1.05} />
                {feito && <span className="janela-carimbo"><Carimbo cena={cenaDoDia(roteiro, dia)} mundo={dia.mundo} data={dia.data} nome={dia.titulo} size={70} /></span>}
              </span>
              <span className="parada-texto">
                <b>{formatDia(dia.data)}</b>
                <span><ComSeta t={dia.titulo} /></span>
                {(passou || ehHoje) && <Estrelas n={r.estrelas} size={15} />}
              </span>
            </button>
          );
        })}
        {m && (
          <motion.div
            className="mapa-musubi"
            initial={false}
            animate={{ left: `${m.x}%`, top: m.y - H / 2 }}
            transition={{ duration: 0.5, ease: [0.45, 0, 0.3, 1] }}
            aria-hidden="true"
          >
            <motion.span animate={pulando ? { y: [0, -58, 0], scaleY: [1, 1.1, 0.85] } : { y: 0 }} transition={{ duration: 0.5, ease: 'easeOut' }}>
              <Musubi roupa={antes ? 'viagem' : roupaDoDia(m.dia, 12, m.dia.tipo_dia === 'parque')} size={58} />
            </motion.span>
          </motion.div>
        )}
      </div>
    </div>
  );
}
