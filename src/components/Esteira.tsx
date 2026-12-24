// Gastronomia como uma esteira de sushi: cada dia é um prato. Deslize a esteira; o prato que para
// no meio mostra onde comer naquele dia. Funciona sem rede: tudo vem da cópia local.
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { Roteiro } from '../types';
import { pontosDoMapa } from '../lib/gastronomia';
import { koto } from '../lib/fx';
import { preCarregarFotos } from '../lib/fotos';
import { useStore } from '../lib/store';
import { useUi } from '../lib/ui';
import { Prato } from './Art';
import { ConteudoDoDia } from './GastroFolha';
import { Icone } from './Icone';
import { Musubi } from './Musubi';

const MES = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];
const PASSO = 128;

export function Esteira({ roteiro, hoje }: { roteiro: Roteiro; hoje: string | null }) {
  const { feitos, online, ajustes } = useStore();
  const ui = useUi();
  const pontos = useMemo(() => pontosDoMapa(roteiro, feitos), [roteiro, feitos]);
  const comeco = Math.max(0, hoje ? pontos.findIndex((p) => p.dia.data === hoje) : pontos.findIndex((p) => p.bolinhas.length > 0));
  const [i, setI] = useState(comeco);
  const ref = useRef<HTMLUListElement>(null);
  const atual = useRef(comeco);

  // Tamanho de cada prato conforme a distância do meio: muda direto no estilo, sem redesenhar a tela.
  const ajustar = useCallback(() => {
    const el = ref.current;
    if (!el) return;
    const meio = el.scrollLeft / PASSO;
    [...el.children].forEach((li, k) => {
      const d = Math.min(1, Math.abs(k - meio));
      (li as HTMLElement).style.setProperty('--perto', (1 - d).toFixed(3));
    });
    const novo = Math.max(0, Math.min(pontos.length - 1, Math.round(meio)));
    if (novo !== atual.current) {
      atual.current = novo;
      koto(ajustes.som);
      setI(novo);
    }
  }, [pontos.length, ajustes.som]);
  useEffect(() => {
    if (ref.current) ref.current.scrollLeft = comeco * PASSO;
    ajustar();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Com internet, deixa as fotos dos pratos no aparelho para ver depois sem sinal.
  useEffect(() => {
    if (!online || !roteiro.gastronomia?.length) return;
    const sinal = { cancelado: false };
    const t = setTimeout(() => {
      const pedidos = (roteiro.gastronomia ?? []).flatMap((g) => g.pratos.filter((p) => p.wiki).map((p) => ({ titulo: p.wiki!, cozinha: g.cozinha })));
      void preCarregarFotos(pedidos, sinal);
    }, 2000);
    return () => {
      sinal.cancelado = true;
      clearTimeout(t);
    };
  }, [online, roteiro.gastronomia]);

  const escolhido = pontos[i];
  return (
    <div className="comer">
      <header className="tela-topo comer-topo">
        <h1>Comer</h1>
        <button type="button" className="comer-musubi" onClick={() => ui.abrirJogo('torre')} aria-label="Esperando o pedido? Jogar Torre de comida">
          <span className="balao comer-balao"><b>Esperando o pedido?</b><span><Icone n="jogo" t={18} /> Torre de comida</span></span>
          <Musubi roupa="fome" size={100} />
        </button>
      </header>
      <div className="esteira">
        <ul ref={ref} onScroll={ajustar} style={{ '--passo': `${PASSO}px` } as React.CSSProperties} aria-label="Dias da viagem">
          {pontos.map((p, k) => (
            <li key={p.dia.data}>
              <button
                type="button"
                aria-current={k === i ? 'true' : undefined}
                aria-label={`${Number(p.dia.data.slice(8, 10))} de ${MES[Number(p.dia.data.slice(5, 7)) - 1]}, ${p.dia.titulo}`}
                onClick={() => ref.current?.scrollTo({ left: k * PASSO, behavior: ajustes.animReduzidas ? 'auto' : 'smooth' })}
              >
                <span className="pratinho">
                  {p.bolinhas.length ? <Prato i={k} size={88} /> : <Icone n={p.tipo === 'parque' ? 'parque' : 'voo'} t={34} />}
                </span>
                <span className="pratinho-data"><b>{Number(p.dia.data.slice(8, 10))}</b> {MES[Number(p.dia.data.slice(5, 7)) - 1]}{p.dia.data === hoje ? ', hoje' : ''}</span>
                <span className="mapa-bolinhas" aria-hidden="true">
                  {p.bolinhas.map((b) => <span key={b.refeicao} className={`bolinha ${b.estado === 'comido' ? 'cheia' : b.estado === 'reservado' ? 'meia' : ''}`} />)}
                </span>
              </button>
            </li>
          ))}
        </ul>
      </div>
      <p className="legenda esteira-legenda">
        <span className="bolinha cheia" aria-hidden="true" /> já comeram <span className="bolinha meia" aria-hidden="true" /> reservado <span className="bolinha" aria-hidden="true" /> em aberto
      </p>
      {escolhido && (
        <div key={escolhido.dia.data} className="comer-dia">
          <ConteudoDoDia roteiro={roteiro} data={escolhido.dia.data} onAbrir={ui.abrirRestaurante} />
        </div>
      )}
    </div>
  );
}
