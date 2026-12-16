// Mapa de mundos (G3): um caminho sinuoso com um ponto por dia, agrupado por mundo.
// Cada ponto mostra até 3 bolinhas de refeição. Funciona sem rede: tudo vem da cópia local.
import { useEffect, useMemo, useRef } from 'react';
import type { Mundo, Roteiro } from '../types';
import { useStore } from '../lib/store';
import { useUi } from '../lib/ui';
import { ICONE_REFEICAO, pontosDoMapa, ROTULO_REFEICAO, type PontoDoMapa } from '../lib/gastronomia';
import { KANJI_MUNDO, NOME_MUNDO, NUMERO_MUNDO } from '../lib/game';
import { preCarregarFotos } from '../lib/fotos';
import { formatDia } from '../lib/time';
import { Musubi } from './Art';

const MES = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];
const ALTURA_DIA = 112;
const ALTURA_MUNDO = 56;

type Linha =
  | { k: 'mundo'; mundo: Mundo; y: number; chave: string }
  | { k: 'dia'; ponto: PontoDoMapa; y: number; x: number };

const ICONE_TIPO: Record<PontoDoMapa['tipo'], string> = { livre: '★', parque: '🎢', deslocamento: '🚆', transito: '✈️' };
const NOME_TIPO: Record<PontoDoMapa['tipo'], string> = {
  livre: 'dia livre',
  parque: 'dia de parque',
  deslocamento: 'dia de deslocamento',
  transito: 'dia de trânsito',
};

/** Posição em % na largura: uma onda suave de um lado ao outro. */
const xDoPonto = (n: number) => 50 + 26 * Math.sin(n * 1.15);

function montarLinhas(pontos: PontoDoMapa[]): { linhas: Linha[]; total: number } {
  const linhas: Linha[] = [];
  let y = 0;
  let mundoAtual: Mundo | null = null;
  pontos.forEach((p, n) => {
    if (p.dia.mundo !== mundoAtual) {
      mundoAtual = p.dia.mundo;
      linhas.push({ k: 'mundo', mundo: mundoAtual, y, chave: `${mundoAtual}-${p.dia.data}` });
      y += ALTURA_MUNDO;
    }
    linhas.push({ k: 'dia', ponto: p, y, x: xDoPonto(n) });
    y += ALTURA_DIA;
  });
  return { linhas, total: y };
}

function caminho(linhas: Linha[]): string {
  const dias = linhas.filter((l): l is Extract<Linha, { k: 'dia' }> => l.k === 'dia');
  if (dias.length < 2) return '';
  const c = (l: (typeof dias)[number]) => [l.x, l.y + 50] as const;
  let d = `M ${c(dias[0])[0]} ${c(dias[0])[1]}`;
  for (let i = 1; i < dias.length; i++) {
    const [x0, y0] = c(dias[i - 1]);
    const [x1, y1] = c(dias[i]);
    const m = (y0 + y1) / 2;
    d += ` C ${x0} ${m}, ${x1} ${m}, ${x1} ${y1}`;
  }
  return d;
}

export function GastroMapa({ roteiro, hoje }: { roteiro: Roteiro; hoje: string | null }) {
  const { feitos, online, ajustes } = useStore();
  const ui = useUi();
  const ref = useRef<HTMLDivElement>(null);
  const pontos = useMemo(() => pontosDoMapa(roteiro, feitos), [roteiro, feitos]);
  const { linhas, total } = useMemo(() => montarLinhas(pontos), [pontos]);

  // Abre rolado até o dia de hoje (ou o começo, antes da viagem).
  useEffect(() => {
    ref.current?.querySelector('.mapa-hoje')?.scrollIntoView({ block: 'center' });
  }, []);

  // Com internet, deixa as fotos dos pratos no aparelho para ver depois sem sinal.
  useEffect(() => {
    if (!online || !roteiro.gastronomia?.length) return;
    const sinal = { cancelado: false };
    const t = setTimeout(() => {
      const pedidos = (roteiro.gastronomia ?? []).flatMap((g) =>
        g.pratos.filter((p) => p.wiki).map((p) => ({ titulo: p.wiki!, cozinha: g.cozinha })),
      );
      void preCarregarFotos(pedidos, sinal);
    }, 2000);
    return () => {
      sinal.cancelado = true;
      clearTimeout(t);
    };
  }, [online, roteiro.gastronomia]);

  return (
    <div className="gastro-mapa" ref={ref}>
      <h1 className="tela-titulo">Gastronomia</h1>
      <p className="legenda gastro-legenda">
        Toque num dia para ver onde comer. <span className="bolinha cheia" aria-hidden="true" /> já comeram ·{' '}
        <span className="bolinha meia" aria-hidden="true" /> reservado · <span className="bolinha" aria-hidden="true" /> em aberto
      </p>
      <div className="mapa-trilha" style={{ height: total }}>
        <svg className="mapa-caminho" viewBox={`0 0 100 ${total}`} preserveAspectRatio="none" aria-hidden="true">
          <path d={caminho(linhas)} vectorEffect="non-scaling-stroke" />
        </svg>
        {linhas.map((l) => {
          if (l.k === 'mundo') {
            return (
              <div key={l.chave} className={`mapa-mundo mundo-${l.mundo}`} style={{ top: l.y }}>
                <span lang="ja" className="kanji">{KANJI_MUNDO[l.mundo]}</span>{' '}
                {NUMERO_MUNDO[l.mundo] ? `Mundo ${NUMERO_MUNDO[l.mundo]} · ` : ''}
                {NOME_MUNDO[l.mundo]}
              </div>
            );
          }
          const { dia, tipo, bolinhas } = l.ponto;
          const ehHoje = dia.data === hoje;
          const semNada = tipo === 'transito' && bolinhas.length === 0;
          const lado = l.x < 50 ? 'dir' : 'esq';
          return (
            <button
              key={dia.data}
              type="button"
              className={`mapa-no mundo-${dia.mundo} mapa-${tipo} lado-${lado} ${ehHoje ? 'mapa-hoje' : ''}`}
              style={{ top: l.y, left: `${l.x}%` }}
              disabled={semNada}
              aria-label={`${formatDia(dia.data)}, ${NOME_TIPO[tipo]}${ehHoje ? ', hoje' : ''}. ${
                bolinhas.length ? bolinhas.map((b) => `${ROTULO_REFEICAO[b.refeicao]}: ${b.estado === 'comido' ? 'já comeram' : b.estado === 'reservado' ? 'reservado' : 'em aberto'}`).join('; ') : 'Sem sugestões de comida'
              }`}
              onClick={() => ui.abrirComer(dia.data)}
            >
              <span className={`mapa-circulo ${ehHoje && !ajustes.animReduzidas ? 'pulsa' : ''}`} aria-hidden="true">
                <span className="mapa-dia">{Number(dia.data.slice(8, 10))}</span>
                <span className="mapa-mes">{MES[Number(dia.data.slice(5, 7)) - 1]}</span>
                <span className="mapa-icone">{ICONE_TIPO[tipo]}</span>
              </span>
              {ehHoje && (
                <span className="mapa-musubi" aria-hidden="true">
                  <Musubi size={46} />
                </span>
              )}
              <span className="mapa-bolinhas" aria-hidden="true">
                {bolinhas.map((b) => (
                  <span
                    key={b.refeicao}
                    className={`bolinha ${b.estado === 'comido' ? 'cheia' : b.estado === 'reservado' ? 'meia' : ''}`}
                    title={ICONE_REFEICAO[b.refeicao]}
                  />
                ))}
              </span>
              <span className="mapa-rotulo" aria-hidden="true">{dia.titulo}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
